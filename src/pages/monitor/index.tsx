import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Button, ScrollView } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import classnames from 'classnames';
import styles from './index.module.scss';

import TempCurveChart from '@/components/TempCurveChart';
import { useTemperingStore } from '@/store/temperingStore';
import { useRecipeStore } from '@/store/recipeStore';
import { calculateTemperingTargets, generateTargetCurvePoints, checkCrystallizationWindow } from '@/utils/temperingCalc';
import type { TemperingPhase, TempPoint } from '@/types/tempering';
import { CHOCOLATE_TYPES } from '@/types/recipe';

type DisplayMode = 'current' | 'examples';

const PHASE_NAMES: Record<TemperingPhase, string> = {
  melting: '熔化阶段',
  cooling: '降温阶段',
  reheating: '回温阶段',
  holding: '保温阶段',
  completed: '已完成',
  aborted: '已中止'
};

function toMinutes(ts: number, startTs: number): number {
  return Math.max(0, (ts - startTs) / 60000);
}

export default function MonitorPage() {
  const { activeSession, sessions } = useTemperingStore();
  const { currentRecipe, recipes, loadRecipes } = useRecipeStore();

  const [mode, setMode] = useState<DisplayMode>('current');
  const [exampleIdx, setExampleIdx] = useState(0);

  useDidShow(() => {
    if (recipes.length === 0) loadRecipes();
  });

  const targets = useMemo(() => {
    const t = activeSession?.targets
      || (currentRecipe ? calculateTemperingTargets(currentRecipe.chocolateType, currentRecipe.cocoaButterContent, currentRecipe.environment || { temperature: 20, humidity: 55 }) : null);
    return t || calculateTemperingTargets('dark', 32, { temperature: 20, humidity: 55 });
  }, [activeSession, currentRecipe]);

  const mockSessionPoints = useMemo<Record<number, TempPoint[]>>(() => {
    const baseStart = Date.now() - 25 * 60000;
    const examples: Record<number, { time: number; temp: number; phase: TemperingPhase }[]> = {
      0: [
        { time: 0, temp: 23, phase: 'melting' },
        { time: 2, temp: 32, phase: 'melting' },
        { time: 5, temp: 44, phase: 'melting' },
        { time: 8, temp: 51.2, phase: 'melting' },
        { time: 10, temp: 51.5, phase: 'cooling' },
        { time: 11, temp: 49, phase: 'cooling' },
        { time: 13, temp: 42, phase: 'cooling' },
        { time: 15, temp: 35.1, phase: 'cooling' },
        { time: 17, temp: 27.8, phase: 'cooling' },
        { time: 18, temp: 26.4, phase: 'cooling' },
        { time: 19, temp: 28.3, phase: 'reheating' },
        { time: 20, temp: 30.1, phase: 'reheating' },
        { time: 22, temp: 32, phase: 'reheating' },
        { time: 24, temp: 32.2, phase: 'holding' },
      ],
      1: [
        { time: 0, temp: 24, phase: 'melting' },
        { time: 6, temp: 52, phase: 'melting' },
        { time: 8, temp: 55.8, phase: 'cooling' },
        { time: 11, temp: 46, phase: 'cooling' },
        { time: 13, temp: 26, phase: 'cooling' },
        { time: 14, temp: 29, phase: 'reheating' },
        { time: 17, temp: 33, phase: 'reheating' },
        { time: 20, temp: 33.5, phase: 'holding' },
      ],
      2: [
        { time: 0, temp: 25, phase: 'melting' },
        { time: 9, temp: 53.5, phase: 'cooling' },
        { time: 12, temp: 45, phase: 'cooling' },
        { time: 14, temp: 37, phase: 'cooling' },
        { time: 16, temp: 30, phase: 'cooling' },
        { time: 18, temp: 31.5, phase: 'reheating' },
        { time: 20, temp: 32.6, phase: 'reheating' },
        { time: 23, temp: 32.3, phase: 'holding' },
      ]
    };
    const result: Record<number, TempPoint[]> = {};
    Object.keys(examples).forEach(k => {
      result[+k] = examples[+k].map(e => ({
        timestamp: baseStart + e.time * 60000,
        temperature: e.temp,
        phase: e.phase
      }));
    });
    return result;
  }, []);

  const currentPoints = useMemo<TempPoint[]>(() => {
    if (activeSession && activeSession.tempPoints && activeSession.tempPoints.length > 0) {
      return activeSession.tempPoints;
    }
    return mockSessionPoints[exampleIdx] || [];
  }, [activeSession, mockSessionPoints, exampleIdx]);

  const pointsStartTime = useMemo(() => {
    if (currentPoints.length > 0) return currentPoints[0].timestamp;
    return Date.now();
  }, [currentPoints]);

  const targetCurve = useMemo(() => generateTargetCurvePoints(targets), [targets]);

  const analysis = useMemo(() => {
    const total = currentPoints.length;
    if (total < 2) return { inWindow: 0, outWindow: 0, avg: '--', rate: 0, max: '--', min: '--' };
    let inCount = 0;
    let outCount = 0;
    let sum = 0;
    let mx = -Infinity;
    let mn = Infinity;

    currentPoints.forEach(p => {
      sum += p.temperature;
      mx = Math.max(mx, p.temperature);
      mn = Math.min(mn, p.temperature);
      const check = checkCrystallizationWindow(p, targets);
      if (check.inWindow) inCount++; else outCount++;
    });

    const firstMin = toMinutes(currentPoints[0].timestamp, pointsStartTime);
    const lastMin = toMinutes(currentPoints[total - 1].timestamp, pointsStartTime);
    const dur = Math.max(0.5, lastMin - firstMin);
    const delta = currentPoints[total - 1].temperature - currentPoints[0].temperature;
    return {
      inWindow: inCount,
      outWindow: outCount,
      avg: (sum / total).toFixed(1),
      rate: (delta / dur),
      max: mx.toFixed(1),
      min: mn.toFixed(1)
    };
  }, [currentPoints, targets, pointsStartTime]);

  const currentPhase: TemperingPhase = activeSession?.phase
    || (currentPoints[currentPoints.length - 1]?.phase || 'holding');

  const lastTemp = currentPoints.length ? currentPoints[currentPoints.length - 1].temperature : targets.reheatTemp;
  const inWindow = analysis.inWindow >= analysis.outWindow;

  const getWindowPercent = () => {
    const tempRange = 60;
    return Math.min(100, Math.max(0, ((lastTemp - 20) / tempRange) * 100));
  };

  const getGoodRangeStart = () => {
    const tempRange = 60;
    return ((targets.crystalWindowStart - 20) / tempRange) * 100;
  };

  const getGoodRangeWidth = () => {
    const tempRange = 60;
    return ((targets.crystalWindowEnd - targets.crystalWindowStart) / tempRange) * 100;
  };

  return (
    <ScrollView className={styles.page} scrollY enhanced>
      <View className={styles.pageInner}>

        <View className={styles.switcher}>
          <View
            className={classnames(styles.switcherItem, mode === 'current' && styles.switcherItemActive)}
            onClick={() => setMode('current')}
          >实时监控</View>
          <View
            className={classnames(styles.switcherItem, mode === 'examples' && styles.switcherItemActive)}
            onClick={() => setMode('examples')}
          >案例曲线</View>
        </View>

        {mode === 'examples' && (
          <View className={styles.presets}>
            {['标准示范批次', '降温过快失败', '回温偏高预警'].map((n, i) => (
              <View key={n} className={styles.presetChip} onClick={() => setExampleIdx(i)}>
                📋 {n}
              </View>
            ))}
          </View>
        )}

        <View className={styles.quickRow}>
          <View className={styles.quickMini}>
            <Text className={styles.quickMiniTop}>当前阶段</Text>
            <Text className={styles.quickMiniVal}>{PHASE_NAMES[currentPhase]}</Text>
          </View>
          <View className={styles.quickMini}>
            <Text className={styles.quickMiniTop}>结晶窗口</Text>
            <Text className={classnames(styles.quickMiniVal, inWindow ? styles.quickMiniGood : styles.quickMiniWarn)}>
              {inWindow ? '✓ 正常' : '⚠ 偏离'}
            </Text>
          </View>
          <View className={styles.quickMini}>
            <Text className={styles.quickMiniTop}>当前温度</Text>
            <Text className={styles.quickMiniVal}>{lastTemp.toFixed(1)}°C</Text>
          </View>
        </View>

        {!activeSession && mode === 'current' && (
          <View className={styles.noSession}>
            <Text className={styles.noSessionIcon}>🌡️</Text>
            <Text className={styles.noSessionTitle}>暂无进行中的调温会话</Text>
            <Button className={styles.noSessionBtn} onClick={() => Taro.switchTab({ url: '/pages/tempering/index' })}>
              前往调温引导页
            </Button>
          </View>
        )}

        <View className={styles.sectionTitle}>温度曲线</View>

        <TempCurveChart
          targets={targets}
          measuredPoints={currentPoints}
          currentPhase={currentPhase}
        />

        <View className={styles.phaseLegend}>
          <View className={styles.legendItem}>
            <View className={styles.legendSwatch} style={{ background: 'rgba(255,167,38,0.25)' }} />
            <Text className={styles.legendLabel}>熔化</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={styles.legendSwatch} style={{ background: 'rgba(100,181,246,0.25)' }} />
            <Text className={styles.legendLabel}>降温</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={styles.legendSwatch} style={{ background: 'rgba(255,138,128,0.25)' }} />
            <Text className={styles.legendLabel}>回温</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={styles.legendSwatch} style={{ background: 'rgba(76,175,80,0.25)' }} />
            <Text className={styles.legendLabel}>保温</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={styles.legendSwatch} style={{ background: '#4CAF50' }} />
            <Text className={styles.legendLabel}>目标窗口</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={styles.legendSwatch} style={{ background: '#6B3E26' }} />
            <Text className={styles.legendLabel}>实测曲线</Text>
          </View>
        </View>

        <View className={styles.sectionTitle}>统计指标</View>

        <View className={styles.statCards}>
          <View className={styles.statCard}>
            <View className={styles.statCardHeader}>
              <Text className={styles.statCardIcon}>📊</Text>
              <Text className={styles.statCardLabel}>测点总数</Text>
            </View>
            <Text className={styles.statCardValue}>{currentPoints.length}</Text>
            <Text className={styles.statCardTrend}>
              窗口内 {analysis.inWindow} · 偏离 {analysis.outWindow}
            </Text>
          </View>

          <View className={styles.statCard}>
            <View className={styles.statCardHeader}>
              <Text className={styles.statCardIcon}>🌡️</Text>
              <Text className={styles.statCardLabel}>平均温度</Text>
            </View>
            <Text className={styles.statCardValue}>{analysis.avg}°C</Text>
            <Text className={styles.statCardTrend}>最高 {analysis.max}° / 最低 {analysis.min}°</Text>
          </View>

          <View className={styles.statCard}>
            <View className={styles.statCardHeader}>
              <Text className={styles.statCardIcon}>📈</Text>
              <Text className={styles.statCardLabel}>平均速率</Text>
            </View>
            <Text className={styles.statCardValue}>{Math.abs(analysis.rate).toFixed(2)}°/min</Text>
            <Text className={styles.statCardTrend}>
              {analysis.rate > 0 ? '升温中' : '降温/保温中'}
            </Text>
          </View>

          <View className={styles.statCard}>
            <View className={styles.statCardHeader}>
              <Text className={styles.statCardIcon}>🎯</Text>
              <Text className={styles.statCardLabel}>窗口命中率</Text>
            </View>
            <Text className={classnames(styles.statCardValue,
              analysis.inWindow + analysis.outWindow > 0 &&
                analysis.inWindow / (analysis.inWindow + analysis.outWindow) >= 0.8 ? styles.quickMiniGood
                : (analysis.inWindow / (analysis.inWindow + analysis.outWindow) >= 0.5 ? styles.quickMiniWarn : styles.quickMiniBad)
            )}>
              {analysis.inWindow + analysis.outWindow === 0 ? '--' : ((analysis.inWindow / (analysis.inWindow + analysis.outWindow)) * 100).toFixed(0) + '%'}
            </Text>
            <Text className={styles.statCardTrend}>
              ≥80% 成品稳定
            </Text>
          </View>
        </View>

        <View className={styles.windowChart}>
          <Text className={styles.windowTitle}>🎯 当前温度在结晶窗口中的位置</Text>
          <View className={styles.windowBar}>
            <View className={styles.windowGood} style={{ left: getGoodRangeStart() + '%', width: getGoodRangeWidth() + '%' }} />
            <View className={styles.windowMarker} style={{ left: getWindowPercent() + '%' }} />
          </View>
          <View className={styles.windowLabels}>
            <Text className={styles.windowLabel}>20°C</Text>
            <Text className={styles.windowLabel}>{targets.crystalWindowStart.toFixed(1)}°</Text>
            <Text className={styles.windowLabel}>{targets.reheatTemp.toFixed(1)}°C</Text>
            <Text className={styles.windowLabel}>{targets.crystalWindowEnd.toFixed(1)}°</Text>
            <Text className={styles.windowLabel}>60°C</Text>
          </View>
        </View>

        <View className={styles.sectionTitle}>测温历史</View>

        {currentPoints.length === 0 ? (
          <View className={styles.emptyState}>暂无测温记录</View>
        ) : (
          <View className={styles.historyList}>
            {[...currentPoints].reverse().map((p, i) => {
              const idx = currentPoints.length - 1 - i;
              const check = checkCrystallizationWindow(p, targets);
              const delta = p.temperature - targets.reheatTemp;
              const cls = !check.inWindow
                ? (p.temperature > targets.crystalWindowEnd ? 'high' : 'low')
                : 'ok';
              return (
                <View key={`${idx}-${i}`} className={styles.historyItem}>
                  <View className={classnames(
                    styles.historyDot,
                    cls === 'high' && styles.historyDotHigh,
                    cls === 'low' && styles.historyDotLow,
                    cls === 'ok' && styles.historyDotOK
                  )} />
                  <View className={styles.historyMain}>
                    <Text className={styles.historyPhase}>{PHASE_NAMES[p.phase]}</Text>
                    <Text className={styles.historyTime}>
                      T+{toMinutes(p.timestamp, pointsStartTime).toFixed(0)}分 · #{idx + 1}
                      {!check.inWindow && check.issue && ` · ${check.issue}`}
                    </Text>
                  </View>
                  <View>
                    <Text className={styles.historyTemp}>{p.temperature.toFixed(1)}°</Text>
                    <Text className={classnames(
                      styles.historyDelta,
                      cls === 'high' && styles.historyDeltaHigh,
                      cls === 'low' && styles.historyDeltaLow
                    )}>
                      {delta >= 0 ? '+' : ''}{delta.toFixed(1)}°
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

      </View>
    </ScrollView>
  );
}
