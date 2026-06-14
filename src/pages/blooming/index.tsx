import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, Slider } from '@tarojs/components';
import classnames from 'classnames';
import styles from './index.module.scss';

import { useRecipeStore } from '@/store/recipeStore';
import { useTemperingStore } from '@/store/temperingStore';
import { predictBloomRisk, getBloomRiskMeta, simulateStorageCurve } from '@/utils/bloomingCalc';
import { CHOCOLATE_TYPES } from '@/types/recipe';
import type { ChocolateType } from '@/types/recipe';

type StorageTemp = 12 | 16 | 20 | 24 | 28;

const STORAGE_PRESETS: { t: StorageTemp; label: string; icon: string }[] = [
  { t: 12, label: '冷藏存储', icon: '🧊' },
  { t: 16, label: '阴凉库', icon: '🌿' },
  { t: 20, label: '标准车间', icon: '🏭' },
  { t: 24, label: '展示柜', icon: '🪟' },
  { t: 28, label: '高温环境', icon: '🔥' }
];

const CHOCOLATE_PRESETS: { t: ChocolateType; label: string }[] = [
  { t: 'dark', label: '黑巧' },
  { t: 'milk', label: '牛奶' },
  { t: 'white', label: '白巧' }
];

export default function BloomingPage() {
  const { currentRecipe, recipes, loadRecipes } = useRecipeStore();
  const { sessions } = useTemperingStore();

  const [storageTemp, setStorageTemp] = useState<StorageTemp>(20);
  const [humidity, setHumidity] = useState<number>(55);
  const [crystalPercent, setCrystalPercent] = useState<number>(62);
  const [cocoaButter, setCocoaButter] = useState<number>(32);
  const [chocType, setChocType] = useState<ChocolateType>('dark');

  useEffect(() => {
    if (recipes.length === 0) loadRecipes();
    if (currentRecipe) {
      setCocoaButter(currentRecipe.cocoaButterContent);
      setChocType(currentRecipe.chocolateType);
    }
    if (sessions.length > 0) {
      const completed = sessions.filter(s => s.crystalAnalysis);
      if (completed.length > 0) {
        const last = completed[completed.length - 1];
        if (last.crystalAnalysis) setCrystalPercent(last.crystalAnalysis.vTypeRatio);
      }
    }
  }, [recipes, loadRecipes, currentRecipe, sessions]);

  const bloomResult = useMemo(() => predictBloomRisk({
    storageTemp,
    humidity,
    vTypeCrystalRatio: crystalPercent,
    cocoaButter,
    chocolateType: chocType
  }), [storageTemp, humidity, crystalPercent, cocoaButter, chocType]);

  const riskMeta = useMemo(() => getBloomRiskMeta(bloomResult.level), [bloomResult.level]);

  const curve = useMemo(() => simulateStorageCurve(
    storageTemp, humidity, crystalPercent, cocoaButter, chocType
  ), [storageTemp, humidity, crystalPercent, cocoaButter, chocType]);

  const allStorageSims = useMemo(() => STORAGE_PRESETS.map(p => ({
    ...p,
    sim: predictBloomRisk({
      storageTemp: p.t,
      humidity,
      vTypeCrystalRatio: crystalPercent,
      cocoaButter,
      chocolateType: chocType
    })
  })), [humidity, crystalPercent, cocoaButter, chocType]);

  const advices = useMemo(() => {
    const list: { icon: string; title: string; text: string }[] = [];

    if (storageTemp > 24) {
      list.push({
        icon: '🚫',
        title: '避免高温存储',
        text: `当前存储温度 ${storageTemp}°C 已超过可可脂稳定温度范围，晶型会向VI型缓慢转化导致起霜。建议转运至15-20°C环境。`
      });
    }

    if (humidity > 70) {
      list.push({
        icon: '💧',
        title: '湿度过高防糖霜',
        text: `湿度 ${humidity}% 会导致糖颗粒吸水迁移至表面。使用密封包装加干燥剂，并避免温度骤变产生凝露。`
      });
    }

    if (crystalPercent < 55) {
      list.push({
        icon: '📉',
        title: 'V型结晶比例偏低',
        text: `当前结晶率仅${crystalPercent}%，意味着已有较多IV/III型晶型共存。重新调温可显著延缓起霜。`
      });
    } else if (crystalPercent >= 75) {
      list.push({
        icon: '✅',
        title: '结晶品质优秀',
        text: `${crystalPercent}% V型结晶度确保了起霜延迟窗口期，按建议条件保存可达4-6个月稳定期。`
      });
    }

    if (cocoaButter > 38) {
      list.push({
        icon: '🌡️',
        title: '高可可脂更敏感',
        text: `可可脂含量${cocoaButter}%，温度波动影响更明显，包装建议加用保温袋隔温。`
      });
    }

    if (chocType === 'white' || chocType === 'milk') {
      list.push({
        icon: '🥛',
        title: '乳脂配方提示',
        text: '乳脂肪会与可可脂共晶干扰晶型稳定，建议额外添加0.2-0.3%无水黄油晶体延缓起霜。'
      });
    }

    if (list.length === 0) {
      list.push({
        icon: '🌱',
        title: '存储条件良好',
        text: '当前参数组合处于稳定区间，维持现有存储策略即可。'
      });
    }

    return list;
  }, [storageTemp, humidity, crystalPercent, cocoaButter, chocType]);

  const buildCurvePath = () => {
    if (!curve.points || curve.points.length < 2) return '';
    const W = 600, H = 200;
    const padL = 10, padR = 10, padT = 10, padB = 10;
    const maxX = curve.points[curve.points.length - 1].day;
    const maxY = 100;
    const scaleX = (v) => padL + (W - padL - padR) * (v / maxX);
    const scaleY = (v) => (H - padT - padB) * (1 - v / maxY) + padT;
    let d = '';
    curve.points.forEach((p, i) => {
      const x = scaleX(p.day);
      const y = scaleY(p.probability * 100);
      d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
    });
    return d;
  };

  return (
    <ScrollView className={styles.page} scrollY enhanced>
      <View className={styles.pageInner}>

        <View className={styles.bannerCard}>
          <View className={styles.bannerBadge}>Bloom Predictor v2</View>
          <Text className={styles.bannerTitle}>🍫 起霜风险模拟分析</Text>
          <Text className={styles.bannerSub}>
            基于可可脂共晶曲线与Arrhenius模型，预测脱模后60天起霜概率
          </Text>
        </View>

        <View className={styles.sectionTitle}>环境条件</View>

        <View className={styles.controlCard}>
          <View className={styles.controlHeader}>
            <Text className={styles.controlName}>💨 存储相对湿度</Text>
            <Text className={styles.controlValue}>{humidity}%</Text>
          </View>
          <View className={styles.sliderWrap}>
            <Slider
              min={30}
              max={90}
              step={1}
              value={humidity}
              activeColor='#6B3E26'
              backgroundColor='#E8DDD4'
              blockColor='#A0522D'
              blockSize={24}
              onChange={e => setHumidity(e.detail.value)}
            />
            <View className={styles.sliderRow}>
              <Text>干 (30%)</Text>
              <Text>标准 55%</Text>
              <Text>潮湿 (90%)</Text>
            </View>
          </View>
        </View>

        <View className={styles.controlCard}>
          <View className={styles.controlHeader}>
            <Text className={styles.controlName}>💎 V型结晶度</Text>
            <Text className={styles.controlValue}>{crystalPercent}%</Text>
          </View>
          <View className={styles.sliderWrap}>
            <Slider
              min={20}
              max={90}
              step={1}
              value={crystalPercent}
              activeColor='#6B3E26'
              backgroundColor='#E8DDD4'
              blockColor='#A0522D'
              blockSize={24}
              onChange={e => setCrystalPercent(e.detail.value)}
            />
            <View className={styles.sliderRow}>
              <Text>差 20%</Text>
              <Text>良好 60%</Text>
              <Text>极佳 90%</Text>
            </View>
          </View>
        </View>

        <View className={styles.controlCard}>
          <View className={styles.controlHeader}>
            <Text className={styles.controlName}>🧈 可可脂含量</Text>
            <Text className={styles.controlValue}>{cocoaButter}%</Text>
          </View>
          <View className={styles.sliderWrap}>
            <Slider
              min={22}
              max={50}
              step={1}
              value={cocoaButter}
              activeColor='#6B3E26'
              backgroundColor='#E8DDD4'
              blockColor='#A0522D'
              blockSize={24}
              onChange={e => setCocoaButter(e.detail.value)}
            />
            <View className={styles.sliderRow}>
              <Text>22%</Text>
              <Text>36%</Text>
              <Text>50%</Text>
            </View>
          </View>
        </View>

        <View className={styles.vformRow}>
          {CHOCOLATE_PRESETS.map(c => (
            <View
              key={c.t}
              className={classnames(
                styles.vformField,
                c.t === chocType ? styles.compareItem : ''
              )}
              style={{
                padding: '16rpx',
                borderRadius: '16rpx',
                background: c.t === chocType ? 'rgba(107,62,38,0.08)' : '#FFF',
                border: '2rpx solid ' + (c.t === chocType ? '#6B3E26' : '#E8DDD4'),
                textAlign: 'center'
              }}
              onClick={() => setChocType(c.t)}
            >
              <Text className={styles.vformValue}>{c.label}</Text>
            </View>
          ))}
        </View>

        <View className={styles.sectionTitle}>存储温度选择</View>

        <View className={styles.compareRow}>
          {STORAGE_PRESETS.map(p => (
            <View
              key={p.t}
              className={classnames(
                styles.compareItem,
                storageTemp === p.t && styles.compareItemActive
              )}
              onClick={() => setStorageTemp(p.t)}
            >
              <View style={{ fontSize: '40rpx', marginBottom: '4rpx' }}>{p.icon}</View>
              <Text className={styles.compareTemp}>{p.t}°C</Text>
              <Text className={styles.compareLabel}>{p.label}</Text>
              <View className={styles.daysBadge}>
                ⏱ {p.t === 12 ? (allStorageSims.find(s => s.t === p.t)!.sim.estimatedDays + 'd') :
                    p.t === 16 ? (allStorageSims.find(s => s.t === p.t)!.sim.estimatedDays + 'd') :
                    p.t === 20 ? (allStorageSims.find(s => s.t === p.t)!.sim.estimatedDays + 'd') :
                    p.t === 24 ? (allStorageSims.find(s => s.t === p.t)!.sim.estimatedDays + 'd') :
                    (allStorageSims.find(s => s.t === p.t)!.sim.estimatedDays + 'd')}
              </View>
            </View>
          ))}
        </View>

        <View className={styles.sectionTitle}>起霜风险评估</View>

        <View className={classnames(
          styles.riskCard,
          bloomResult.level === 'low' && styles.riskLow,
          bloomResult.level === 'medium' && styles.riskMedium,
          bloomResult.level === 'high' && styles.riskHigh,
          bloomResult.level === 'critical' && styles.riskCritical
        )}>
          <Text className={styles.riskLabel}>当前存储 {storageTemp}°C / {humidity}%RH</Text>
          <Text className={classnames(
            styles.riskLevel,
            bloomResult.level === 'low' && styles.riskColorLow,
            bloomResult.level === 'medium' && styles.riskColorMedium,
            bloomResult.level === 'high' && styles.riskColorHigh,
            bloomResult.level === 'critical' && styles.riskColorCritical
          )}>
            {riskMeta.label}
          </Text>
          <Text className={styles.riskProb} style={{ color: riskMeta.color }}>
            起霜概率 {(bloomResult.probability * 100).toFixed(0)}%
          </Text>
          <Text className={styles.riskTime}>
            预计首次出现起霜：{bloomResult.estimatedDays}天后
          </Text>
        </View>

        {bloomResult.level === 'high' || bloomResult.level === 'critical' ? (
          <View className={styles.warningBox}>
            <Text className={styles.warningTitle}>⚠️ 建议立即调整存储条件</Text>
            <Text className={styles.warningText}>
              该参数组合会在{bloomResult.estimatedDays}天内出现明显起霜。
              建议：①将温度降至15-18°C；②使用密封铝箔袋+干燥剂；③将成品尽快转运客户。
            </Text>
          </View>
        ) : null}

        <View className={styles.chartCard}>
          <Text className={styles.chartTitle}>📈 60天起霜概率曲线</Text>
          <Text className={styles.chartDesc}>
            横轴为存储天数，纵轴为起霜累积概率。曲线越陡表示风险越快出现。
          </Text>
          <View className={styles.curveBox}>
            <View className={classnames(styles.axis, styles.yAxis)} />
            <View className={classnames(styles.axis, styles.xAxis)} />

            <View className={styles.curveGrid}>
              {[0, 1, 2, 3, 4].map(i => (
                <View key={i} className={styles.gridLine} style={{ top: `${i * 25}%` }} />
              ))}
              {[0, 20, 40, 60, 80, 100].map((v, i) => (
                <Text
                  key={v + 'yl'}
                  className={styles.yLabel}
                  style={{ top: `calc(${100 - v}% + 16rpx)` }}
                >{v}</Text>
              ))}
              {[0, 15, 30, 45, 60].map(d => (
                <Text
                  key={d + 'xl'}
                  className={styles.xLabel}
                  style={{ left: `calc(${(d / 60) * 100}% + 60rpx)` }}
                >{d}d</Text>
              ))}
            </View>

            <svg className={styles.curvePath} viewBox="0 0 600 200" preserveAspectRatio="none">
              <defs>
                <linearGradient id="curveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={riskMeta.color} stopOpacity="0.35" />
                  <stop offset="100%" stopColor={riskMeta.color} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={buildCurvePath() + (curve.points && curve.points.length > 2 ? `L${10 + (600 - 20) * (curve.points[curve.points.length - 1].day / 60)},180 L10,180 Z` : '')}
                fill="url(#curveGrad)"
              />
              <path
                d={buildCurvePath()}
                stroke={riskMeta.color}
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </View>
        </View>

        <View className={styles.sectionTitle}>建议与措施</View>

        <View className={styles.adviceList}>
          {advices.map((a, i) => (
            <View key={i} className={styles.adviceItem}>
              <View className={styles.adviceIcon}>{a.icon}</View>
              <View className={styles.adviceMain}>
                <Text className={styles.adviceTitle}>{a.title}</Text>
                <Text className={styles.adviceText}>{a.text}</Text>
              </View>
            </View>
          ))}
        </View>

        <View className={styles.chartCard} style={{ marginTop: '24rpx' }}>
          <Text className={styles.chartTitle}>🧪 各温度下对比</Text>
          <Text className={styles.chartDesc}>同配方、同湿度下改变存储温度的风险差异</Text>
          <View style={{ marginTop: '16rpx' }}>
            {allStorageSims.map(s => {
              const meta = getBloomRiskMeta(s.sim.level);
              return (
                <View key={s.t} style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12rpx 0',
                  borderBottom: s.t !== 28 ? '1rpx dashed rgba(107,62,38,0.1)' : 'none',
                  gap: '16rpx'
                }}>
                  <View style={{ fontSize: '32rpx', width: '48rpx' }}>{s.icon}</View>
                  <Text style={{
                    width: '140rpx',
                    fontSize: '26rpx',
                    fontWeight: 500,
                    color: '#333'
                  }}>{s.t}°C · {s.label}</Text>
                  <View style={{
                    flex: 1,
                    height: '16rpx',
                    background: '#F3EDE7',
                    borderRadius: '8rpx',
                    overflow: 'hidden',
                    position: 'relative'
                  }}>
                    <View style={{
                      width: `${(s.sim.probability * 100).toFixed(0)}%`,
                      height: '100%',
                      background: meta.color,
                      borderRadius: '8rpx',
                      transition: 'width 0.3s'
                    }} />
                  </View>
                  <Text style={{
                    width: '120rpx',
                    textAlign: 'right',
                    fontSize: '24rpx',
                    fontWeight: 600,
                    color: meta.color
                  }}>
                    {(s.sim.probability * 100).toFixed(0)}% · {s.sim.estimatedDays}d
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

      </View>
    </ScrollView>
  );
}
