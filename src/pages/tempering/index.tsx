import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Input, Button, ScrollView, Picker } from '@tarojs/components';
import Taro from '@tarojs/taro';
import classnames from 'classnames';
import styles from './index.module.scss';

import StepIndicator from '@/components/StepIndicator';
import TempGauge from '@/components/TempGauge';
import RecipeCard from '@/components/RecipeCard';

import { useRecipeStore } from '@/store/recipeStore';
import { useTemperingStore } from '@/store/temperingStore';
import { CHOCOLATE_TYPES, type Recipe } from '@/types/recipe';
import {
  getPhaseGuide,
  analyzePhaseWarnings,
  checkCrystallizationWindow
} from '@/utils/temperingCalc';
import type { TemperingPhase, PhaseWarning, CrystalAnalysis } from '@/types/tempering';

export default function TemperingPage() {
  const { recipes, loadRecipes, setCurrentRecipe, getCurrentRecipe } = useRecipeStore();
  const {
    sessions,
    currentSessionId,
    startSession,
    getCurrentSession,
    recordTemp,
    advancePhase,
    addSeed,
    completeSession,
    abortSession,
    getElapsedMinutes
  } = useTemperingStore();

  const [tempInput, setTempInput] = useState('25');
  const [seedAmount, setSeedAmount] = useState('5');
  const [recipePickerOpen, setRecipePickerOpen] = useState(false);
  const [finalAnalysis, setFinalAnalysis] = useState<CrystalAnalysis | null>(null);
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    loadRecipes();
    const timer = setInterval(() => forceUpdate(v => v + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentRecipe = getCurrentRecipe();
  const session = getCurrentSession();

  const phaseGuide = useMemo(() => {
    if (!session || !session.targets) return null;
    return getPhaseGuide(session.phase, session.targets, session.chocolateType);
  }, [session?.phase, session?.targets, session?.chocolateType]);

  const phaseWarnings = useMemo<PhaseWarning[]>(() => {
    if (!session || !session.targets || !session.currentTemp) return [];
    return analyzePhaseWarnings(
      session.phase,
      session.currentTemp,
      session.tempPoints,
      session.targets,
      session.seedAdded
    );
  }, [session?.phase, session?.currentTemp, session?.tempPoints, session?.targets, session?.seedAdded]);

  const windowCheck = useMemo(() => {
    if (!session || !session.targets || !session.currentTemp) return null;
    return checkCrystallizationWindow(
      session.currentTemp,
      getElapsedMinutes(),
      session.targets,
      session.phase
    );
  }, [session?.currentTemp, session?.targets, session?.phase]);

  const handleSelectRecipe = (recipe: Recipe) => {
    setCurrentRecipe(recipe.id);
    setRecipePickerOpen(false);
    Taro.showToast({ title: `已选择：${recipe.name}`, icon: 'success' });
  };

  const handleStartTempering = () => {
    if (!currentRecipe) {
      Taro.showToast({ title: '请先选择配方', icon: 'none' });
      return;
    }
    if (!currentRecipe.targets) {
      Taro.showToast({ title: '配方目标温度缺失', icon: 'none' });
      return;
    }
    startSession(currentRecipe);
    setFinalAnalysis(null);
    Taro.showToast({ title: '调温开始！', icon: 'success' });
    console.log('[Tempering] Start session with recipe:', currentRecipe.name);
  };

  const handleRecordTemp = () => {
    const temp = parseFloat(tempInput);
    if (isNaN(temp) || temp < 15 || temp > 70) {
      Taro.showToast({ title: '温度值异常', icon: 'none' });
      return;
    }
    recordTemp(temp);
    Taro.vibrateShort({ type: 'light' });
    console.log('[Tempering] Record temp:', temp, '°C at phase:', session?.phase);

    if (session && session.currentTemp !== undefined) {
      const prevTemp = session.currentTemp;
      if (session.phase === 'melting' && prevTemp < session.targets.meltTemp && temp >= session.targets.meltTemp) {
        Taro.showModal({
          title: '达到熔化温度',
          content: '是否进入降温阶段？建议先保持1-2分钟确保完全熔化。',
          confirmText: '进入降温',
          cancelText: '保持熔化'
        }).then(r => { if (r.confirm) advancePhase(); });
      }
      if (session.phase === 'cooling' && prevTemp > session.targets.coolTemp && temp <= session.targets.coolTemp) {
        Taro.showModal({
          title: '达到降温目标',
          content: '是否进入回温阶段？',
          confirmText: '进入回温',
          cancelText: '稍等'
        }).then(r => { if (r.confirm) advancePhase(); });
      }
      if (session.phase === 'reheating' && prevTemp < session.targets.reheatTemp && temp >= session.targets.reheatTemp) {
        Taro.showModal({
          title: '达到回温目标',
          content: '是否进入保温阶段？请立即停止加热！',
          confirmText: '进入保温',
          cancelText: '保持回温'
        }).then(r => { if (r.confirm) advancePhase(); });
      }
    }
  };

  const handleAddSeed = () => {
    const amt = parseFloat(seedAmount);
    if (isNaN(amt) || amt < 0 || amt > 20) {
      Taro.showToast({ title: '种晶比例异常', icon: 'none' });
      return;
    }
    addSeed(amt);
    Taro.showToast({ title: `已添加${amt}%种晶`, icon: 'success' });
  };

  const handleComplete = (success: boolean) => {
    const analysis = completeSession(success ? 'success' : 'failed');
    if (analysis) setFinalAnalysis(analysis);
    Taro.showToast({ title: success ? '调温完成！' : '已标记失败', icon: success ? 'success' : 'none' });
  };

  const handleAbort = () => {
    Taro.showModal({
      title: '确认中止？',
      content: '当前批次数据将作为失败案例保留',
      confirmText: '确认中止',
      confirmColor: '#C62828'
    }).then(r => {
      if (r.confirm) {
        abortSession('手动中止');
        Taro.showToast({ title: '已中止', icon: 'none' });
      }
    });
  };

  const showSelectRecipe = !session || session.phase === 'completed' || session.phase === 'aborted';

  return (
    <ScrollView className={styles.page} scrollY enhanced>
      <View className={styles.pageInner}>

        <View className={styles.headerCard}>
          <Text className={styles.headerTitle}>
            {session ? session.recipeName : 'CocoaTune · 手工调温系统'}
          </Text>
          <Text className={styles.headerSubtitle}>
            {session
              ? `${CHOCOLATE_TYPES[session.chocolateType].label} · 可可脂${session.cocoaButterContent}% · ${getElapsedMinutes().toFixed(1)}分钟`
              : '精品可可脂结晶控制与诊断专家'
            }
          </Text>
          <View className={styles.headerEnvRow}>
            <View className={styles.envItem}>
              <Text className={styles.envLabel}>室温</Text>
              <Text className={styles.envValue}>
                {session?.environment?.temperature || currentRecipe?.environment?.temperature || '20'}°C
              </Text>
            </View>
            <View className={styles.envItem}>
              <Text className={styles.envLabel}>湿度</Text>
              <Text className={styles.envValue}>
                {session?.environment?.humidity || currentRecipe?.environment?.humidity || '55'}%
              </Text>
            </View>
            {session && (
              <View className={styles.envItem}>
                <Text className={styles.envLabel}>测温点</Text>
                <Text className={styles.envValue}>{session.tempPoints.length}</Text>
              </View>
            )}
          </View>
        </View>

        {showSelectRecipe && (
          <View className={styles.selectSection}>
            <Text className={styles.sectionTitle}>
              <Text>选择配方</Text>
              <Text className={styles.sectionTip}>点击卡片选择或开始调温</Text>
            </Text>
            <View>
              {recipes.slice(0, 3).map(r => (
                <RecipeCard
                  key={r.id}
                  recipe={r}
                  showActions
                  onSelect={handleSelectRecipe}
                  onEdit={() => Taro.switchTab({ url: '/pages/recipes/index' })}
                  onStart={(recipe) => {
                    setCurrentRecipe(recipe.id);
                    setTimeout(() => handleStartTempering(), 50);
                  }}
                />
              ))}
            </View>
            {!currentRecipe && (
              <View className={styles.recipeSelectWrap}>
                <Picker
                  mode='selector'
                  range={recipes.map(r => r.name)}
                  onChange={(e) => handleSelectRecipe(recipes[parseInt(e.detail.value)])}
                >
                  <View className={styles.selectRecipe}>
                    <View className={styles.selectRecipeLeft}>
                      <Text className={styles.selectRecipeHint}>
                        {currentRecipe ? currentRecipe.name : '从完整列表中选择配方'}
                      </Text>
                      <Text className={styles.selectRecipeSub}>共 {recipes.length} 个已保存配方</Text>
                    </View>
                    <View className={styles.arrowRight} />
                  </View>
                </Picker>
              </View>
            )}
            {currentRecipe && !session && (
              <View className={styles.bottomBar}>
                <Button
                  className={classnames(styles.btn, styles.btnPrimary)}
                  onClick={handleStartTempering}
                >
                  🔥 开始调温
                </Button>
              </View>
            )}
          </View>
        )}

        {session && session.phase !== 'completed' && session.phase !== 'aborted' && (
          <View className={styles.section}>
            <StepIndicator currentPhase={session.phase as TemperingPhase} />
          </View>
        )}

        {session && session.phase !== 'completed' && session.phase !== 'aborted' && (
          <View className={styles.section}>
            <View className={styles.gaugeSection}>
              <TempGauge
                current={session.currentTemp || 25}
                target={
                  session.phase === 'melting' ? session.targets.meltTemp :
                  session.phase === 'cooling' ? session.targets.coolTemp :
                  session.phase === 'reheating' ? session.targets.reheatTemp :
                  session.phase === 'holding' ? session.targets.reheatTemp : undefined
                }
                critical={session.phase === 'reheating' || session.phase === 'holding' ? session.targets.criticalTemp : undefined}
                label={
                  session.phase === 'melting' ? '熔化阶段温度' :
                  session.phase === 'cooling' ? '降温阶段温度' :
                  session.phase === 'reheating' ? '回温阶段温度' : '保温阶段温度'
                }
              />
            </View>

            <View className={styles.inputTempWrap}>
              <Input
                className={styles.tempInput}
                type='digit'
                value={tempInput}
                onInput={(e) => setTempInput(e.detail.value)}
                placeholder='输入探针温度'
              />
              <Button
                className={styles.recordBtn}
                onClick={handleRecordTemp}
              >记录测温</Button>
            </View>

            {windowCheck && (
              <View className={classnames(
                styles.warningCard,
                windowCheck.inWindow ? 'info' : Math.abs(windowCheck.deviation) > 2 ? 'error' : ''
              )}>
                <Text className={styles.warnTitle}>
                  结晶窗口校验 · {windowCheck.inWindow ? '✓ 在范围内' : '! 偏离节奏'}
                </Text>
                <Text className={styles.warnMsg}>{windowCheck.message}</Text>
                {!windowCheck.inWindow && (
                  <Text className={styles.warnAction}>
                    偏差 {windowCheck.deviation > 0 ? '+' : ''}{windowCheck.deviation.toFixed(1)}°C
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {phaseWarnings.map((w, idx) => (
          <View key={idx} className={classnames(
            styles.warningCard,
            w.type === 'critical' && 'critical',
            w.type === 'error' && 'error',
            w.type === 'info' && 'info'
          )}>
            <Text className={styles.warnTitle}>{w.title}</Text>
            <Text className={styles.warnMsg}>{w.message}</Text>
            {w.action && <Text className={styles.warnAction}>{w.action}</Text>}
          </View>
        ))}

        {session && phaseGuide && session.phase !== 'completed' && session.phase !== 'aborted' && (
          <View className={styles.guideCard}>
            <Text className={styles.guideTitle}>{phaseGuide.title}</Text>
            <View className={styles.guideMeta}>
              <View className={styles.guideMetaItem}>
                <Text className={styles.guideMetaLabel}>目标温度</Text>
                <Text className={styles.guideMetaValue}>{phaseGuide.targetTemp}</Text>
              </View>
              <View className={styles.guideMetaItem}>
                <Text className={styles.guideMetaLabel}>建议时长</Text>
                <Text className={styles.guideMetaValue}>{phaseGuide.duration}</Text>
              </View>
              <View className={styles.guideMetaItem}>
                <Text className={styles.guideMetaLabel}>种晶状态</Text>
                <Text className={classnames(styles.guideMetaValue, !session.seedAdded && { color: '#C62828' })}>
                  {session.seedAdded ? `已加${session.seedAmount}%` : '待添加'}
                </Text>
              </View>
            </View>
            <View className={styles.guideDesc}>{phaseGuide.description}</View>

            <Text className={styles.sectionTitle}>
              <Text>操作步骤</Text>
              <Text className={styles.sectionTip}>按顺序逐一完成</Text>
            </Text>
            <View className={styles.actionsList}>
              {phaseGuide.actions.map((a, i) => (
                <View key={i} className={styles.listItem}>
                  <View className={styles.actionNum}>{i + 1}</View>
                  <Text className={styles.actionText}>{a}</Text>
                </View>
              ))}
            </View>

            <Text className={styles.sectionTitle}>
              <Text>注意事项</Text>
            </Text>
            <View className={styles.warningBox}>
              {phaseGuide.warnings.map((w, i) => (
                <Text key={i} className={styles.warningItem}>{w}</Text>
              ))}
            </View>
          </View>
        )}

        {session && session.phase === 'cooling' && !session.seedAdded && (
          <View className={styles.bottomBar}>
            <Input
              className={styles.tempInput}
              type='digit'
              value={seedAmount}
              onInput={(e) => setSeedAmount(e.detail.value)}
              style={{ flex: 0, width: '180rpx' }}
            />
            <Button
              className={classnames(styles.btn, styles.btnSeed)}
              onClick={handleAddSeed}
            >
              ✨ 添加{seedAmount}%种晶
            </Button>
          </View>
        )}

        {session && session.phase !== 'completed' && session.phase !== 'aborted' && (
          <View className={styles.bottomBar}>
            <Button
              className={classnames(styles.btn, styles.btnDanger)}
              onClick={handleAbort}
            >中止</Button>
            <Button
              className={classnames(styles.btn, styles.btnSecondary)}
              onClick={advancePhase}
            >跳过阶段</Button>
            <Button
              className={classnames(styles.btn, styles.btnPrimary)}
              onClick={() => handleComplete(true)}
            >完成调温</Button>
          </View>
        )}

        {finalAnalysis && (
          <View className={styles.analysisCard}>
            <Text className={styles.analysisTitle}>📊 结晶分析报告</Text>
            <View className={styles.analysisTop}>
              <View className={styles.scoreCircle} style={{
                background: `conic-gradient(
                  ${finalAnalysis.overallScore >= 80 ? '#66BB6A' : finalAnalysis.overallScore >= 60 ? '#FFB74D' : '#EF5350'} 0% ${finalAnalysis.overallScore}%,
                  #F5F5F5 ${finalAnalysis.overallScore}% 100%
                )`
              }}>
                <View className={styles.scoreCircleInner}>
                  <Text className={styles.scoreValue}>{finalAnalysis.overallScore}</Text>
                  <Text className={styles.scoreLabel}>综合得分</Text>
                </View>
              </View>
              <View className={styles.crystalBars}>
                <View className={styles.crystalBarRow}>
                  <Text className={styles.crystalBarLabel}>V型✓</Text>
                  <View className={styles.crystalBarWrap}>
                    <View className={styles.crystalBarFill} style={{
                      width: `${finalAnalysis.vTypeRatio}%`,
                      background: 'linear-gradient(90deg, #2E7D32, #66BB6A)'
                    }} />
                  </View>
                  <Text className={styles.crystalBarVal}>{finalAnalysis.vTypeRatio}%</Text>
                </View>
                <View className={styles.crystalBarRow}>
                  <Text className={styles.crystalBarLabel}>IV型</Text>
                  <View className={styles.crystalBarWrap}>
                    <View className={styles.crystalBarFill} style={{
                      width: `${finalAnalysis.ivTypeRatio}%`,
                      background: 'linear-gradient(90deg, #F57C00, #FFB74D)'
                    }} />
                  </View>
                  <Text className={styles.crystalBarVal}>{finalAnalysis.ivTypeRatio}%</Text>
                </View>
                <View className={styles.crystalBarRow}>
                  <Text className={styles.crystalBarLabel}>III型</Text>
                  <View className={styles.crystalBarWrap}>
                    <View className={styles.crystalBarFill} style={{
                      width: `${finalAnalysis.iiiTypeRatio}%`,
                      background: 'linear-gradient(90deg, #1976D2, #64B5F6)'
                    }} />
                  </View>
                  <Text className={styles.crystalBarVal}>{finalAnalysis.iiiTypeRatio}%</Text>
                </View>
                <View className={styles.crystalBarRow}>
                  <Text className={styles.crystalBarLabel}>其他</Text>
                  <View className={styles.crystalBarWrap}>
                    <View className={styles.crystalBarFill} style={{
                      width: `${finalAnalysis.otherRatio}%`,
                      background: 'linear-gradient(90deg, #757575, #BDBDBD)'
                    }} />
                  </View>
                  <Text className={styles.crystalBarVal}>{finalAnalysis.otherRatio}%</Text>
                </View>
              </View>
            </View>

            <View className={styles.scoresRow}>
              <View className={styles.scoreCard}>
                <Text className={styles.scoreNum}>{finalAnalysis.glossScore}</Text>
                <Text className={styles.scoreName}>光泽预测</Text>
              </View>
              <View className={styles.scoreCard}>
                <Text className={styles.scoreNum}>{finalAnalysis.snapScore}</Text>
                <Text className={styles.scoreName}>脆度预测</Text>
              </View>
              <View className={styles.scoreCard}>
                <Text className={styles.scoreNum}>{session.tempPoints.length}</Text>
                <Text className={styles.scoreName}>测温点</Text>
              </View>
            </View>

            {finalAnalysis.suggestions.length > 0 && (
              <View className={styles.suggestionList}>
                {finalAnalysis.suggestions.map((s, i) => (
                  <Text key={i} className={styles.suggestionItem}>{s}</Text>
                ))}
              </View>
            )}
          </View>
        )}

      </View>
    </ScrollView>
  );
}
