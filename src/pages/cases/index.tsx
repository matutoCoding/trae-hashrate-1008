import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import classnames from 'classnames';
import styles from './index.module.scss';

import CaseCard from '@/components/CaseCard';
import { FAILURE_CASES, SUCCESS_PARAMS, type FailureCase } from '@/data/cases';
import type { ChocolateType } from '@/types/recipe';
import { CHOCOLATE_TYPES } from '@/types/recipe';
import { getBloomRiskMeta } from '@/utils/bloomingCalc';

type FilterTab = 'all' | 'excellent' | 'good' | 'failed' | ChocolateType;

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'excellent', label: '⭐ 优秀' },
  { key: 'good', label: '👍 良好' },
  { key: 'failed', label: '❌ 失败' },
  { key: 'dark', label: '黑巧' },
  { key: 'milk', label: '牛奶' },
  { key: 'white', label: '白巧' }
];

const QUALITY_META: Record<string, { label: string; color: string; bg: string }> = {
  excellent: { label: '优秀', color: '#2E7D32', bg: 'rgba(46,125,50,0.2)' },
  good: { label: '良好', color: '#F57C00', bg: 'rgba(245,124,0,0.2)' },
  fair: { label: '一般', color: '#7B1FA2', bg: 'rgba(123,31,162,0.2)' },
  poor: { label: '较差', color: '#C62828', bg: 'rgba(198,40,40,0.2)' },
  failed: { label: '失败', color: '#B71C1C', bg: 'rgba(183,28,28,0.25)' }
};

const ISSUE_LABEL: Record<string, string> = {
  fast_cooling: '降温过快',
  insufficient_seeding: '种晶不足',
  overheating: '回温过热',
  humidity: '环境高湿',
  contamination: '原料污染',
  unknown: '原因待查'
};

function starsOf(score: number): { filled: number; outof: number } {
  const outof = 5;
  const filled = Math.max(0, Math.min(outof, Math.round(score / 20)));
  return { filled, outof };
}

export default function CasesPage() {
  const [tab, setTab] = useState<FilterTab>('all');
  const [selected, setSelected] = useState<FailureCase | null>(null);
  const [caseType, setCaseType] = useState<ChocolateType>('dark');

  const filtered = useMemo(() => {
    let list = [...FAILURE_CASES];
    if (tab === 'all') return list;
    if (['excellent', 'good'].includes(tab)) {
      return list.filter(c => c.quality === tab);
    }
    if (tab === 'failed') {
      return list.filter(c => c.quality === 'poor' || c.quality === 'failed');
    }
    return list.filter(c => c.chocolateType === tab);
  }, [tab]);

  const stats = useMemo(() => ({
    total: FAILURE_CASES.length,
    excellent: FAILURE_CASES.filter(c => c.quality === 'excellent' || c.quality === 'good').length,
    failed: FAILURE_CASES.filter(c => c.quality === 'poor' || c.quality === 'failed').length,
    avgV: (FAILURE_CASES.reduce((s, c) => s + (c.crystalAnalysis?.vTypeRatio ?? 50), 0) / FAILURE_CASES.length).toFixed(0)
  }), []);

  const successParam = SUCCESS_PARAMS.find(p => p.chocolateType === caseType);

  const formatDate = (ts: number) => {
    try {
      const dt = new Date(ts);
      return `${dt.getMonth() + 1}月${dt.getDate()}日 ${dt.getHours()}:${String(dt.getMinutes()).padStart(2, '0')}`;
    } catch { return '--'; }
  };

  const totalMinutes = (c: FailureCase) => {
    if (!c.tempTrajectory || c.tempTrajectory.length < 2) return 22;
    const ms = c.tempTrajectory[c.tempTrajectory.length - 1].timestamp - c.tempTrajectory[0].timestamp;
    return Math.round(ms / 60000);
  };

  return (
    <ScrollView className={styles.page} scrollY enhanced>
      <View className={styles.pageInner}>

        <View className={styles.headerStats}>
          <View className={styles.hstat}>
            <Text className={styles.hstatNum}>{stats.total}</Text>
            <Text className={styles.hstatLabel}>案例总数</Text>
          </View>
          <View className={styles.hstat}>
            <Text className={styles.hstatNum}>{stats.excellent}</Text>
            <Text className={styles.hstatLabel}>优秀批次</Text>
          </View>
          <View className={styles.hstat}>
            <Text className={styles.hstatNum}>{stats.failed}</Text>
            <Text className={styles.hstatLabel}>失败案例</Text>
          </View>
          <View className={styles.hstat}>
            <Text className={styles.hstatNum}>{stats.avgV}%</Text>
            <Text className={styles.hstatLabel}>平均V型</Text>
          </View>
        </View>

        <ScrollView scrollX enhanced className={styles.tabs}
          style={{ whiteSpace: 'nowrap', width: '100%', display: 'inline-flex' }}
        >
          {TABS.map(t => (
            <View
              key={t.key}
              className={classnames(
                styles.tabItem,
                tab === t.key && styles.tabItemActive
              )}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </View>
          ))}
        </ScrollView>

        <View className={styles.qualityLegend}>
          {Object.entries(QUALITY_META).map(([k, m]) => (
            <View key={k} className={styles.qualityLegendItem}>
              <View className={styles.qualityDot} style={{ background: m.color }} />
              <Text className={styles.qualityLegendLabel}>{m.label}</Text>
            </View>
          ))}
        </View>

        {filtered.length === 0 ? (
          <View className={styles.emptyState}>
            <View className={styles.emptyIcon}>📚</View>
            <Text className={styles.emptyText}>暂无匹配案例</Text>
            <Text className={styles.emptySub}>尝试切换其他筛选标签</Text>
          </View>
        ) : (
          filtered.map(c => (
            <CaseCard
              key={c.id}
              caseData={c}
              onClick={(item) => setSelected(item)}
            />
          ))
        )}

        <View className={styles.sectionTitle}>📖 稳定调温参数沉淀</View>

        <View className={styles.tabs} style={{ whiteSpace: 'nowrap', width: '100%', display: 'inline-flex' }}>
          {(['dark', 'milk', 'white'] as ChocolateType[]).map(t => (
            <View
              key={t}
              className={classnames(
                styles.tabItem,
                caseType === t && styles.tabItemActive
              )}
              onClick={() => setCaseType(t)}
              style={{ minWidth: 140 }}
            >
              {CHOCOLATE_TYPES[t].label}
            </View>
          ))}
        </View>

        {successParam && (
          <View className={styles.paramsCard}>
            <Text className={styles.paramsTitle}>
              {CHOCOLATE_TYPES[successParam.chocolateType].label}
              <Text style={{ fontSize: '24rpx', color: '#888', fontWeight: 400, marginLeft: 8 }}>
                · 样本 {successParam.sampleCount} 批次
              </Text>
            </Text>
            <Text className={styles.paramsSubtitle}>
              基于历史 {successParam.sampleCount} 个{CHOCOLATE_TYPES[successParam.chocolateType].label}成功样本的参数沉淀
            </Text>

            <View className={styles.paramGroup}>
              <Text className={styles.paramGroupLabel}>🌡️ 温度区间（成功率 ≥90%）</Text>

              {[
                { name: '熔化温度', min: successParam.meltRange.min, max: successParam.meltRange.max, range: [30, 60] },
                { name: '降温目标', min: successParam.coolRange.min, max: successParam.coolRange.max, range: [20, 40] },
                { name: '回温工作温', min: successParam.reheatRange.min, max: successParam.reheatRange.max, range: [25, 40] },
                { name: '推荐种晶比例', min: successParam.recommendedSeedRatio - 1, max: successParam.recommendedSeedRatio + 2, range: [0, 15] }
              ].map(p => {
                const total = p.range[1] - p.range[0];
                const left = ((p.min - p.range[0]) / total) * 100;
                const width = ((p.max - p.min) / total) * 100;
                const isSeed = p.name === '推荐种晶比例';
                return (
                  <View key={p.name} className={styles.paramRangeRow}>
                    <Text className={styles.paramRangeName}>{p.name}</Text>
                    <View className={styles.paramRangeBar}>
                      <View
                        className={styles.paramRangeFill}
                        style={{ left: `${left}%`, width: `${width}%` }}
                      />
                    </View>
                    <Text className={styles.paramRangeValue}>
                      {isSeed ? `${p.min}-${p.max}%` : `${p.min}-${p.max}°C`}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View className={styles.paramGroup}>
              <Text className={styles.paramGroupLabel}>⏱ 节奏控制</Text>
              <View className={styles.kvRow}>
                <Text className={styles.kvKey}>熔化阶段时长</Text>
                <Text className={styles.kvVal}>8-12 min</Text>
              </View>
              <View className={styles.kvRow}>
                <Text className={styles.kvKey}>降温阶段速率</Text>
                <Text className={styles.kvVal}>-{successParam.avgCoolRate.toFixed(1)} °C/min 推荐</Text>
              </View>
              <View className={styles.kvRow}>
                <Text className={styles.kvKey}>回温阶段速率</Text>
                <Text className={styles.kvVal}>+{successParam.avgReheatRate.toFixed(1)} °C/min 推荐</Text>
              </View>
              <View className={styles.kvRow}>
                <Text className={styles.kvKey}>推荐种晶比例</Text>
                <Text className={styles.kvVal}>{successParam.recommendedSeedRatio}%</Text>
              </View>
              <View className={styles.kvRow}>
                <Text className={styles.kvKey}>平均V型比例</Text>
                <Text className={styles.kvVal}>{successParam.avgVTypeRatio}%</Text>
              </View>
              <View className={styles.kvRow}>
                <Text className={styles.kvKey}>成功率</Text>
                <Text className={styles.kvVal} style={{ color: '#2E7D32', fontWeight: 700 }}>{successParam.successRate}%</Text>
              </View>
              <View className={styles.kvRow}>
                <Text className={styles.kvKey}>环境建议</Text>
                <Text className={styles.kvVal}>
                  {successParam.envTempRange[0]}-{successParam.envTempRange[1]}°C · {successParam.envHumidityRange[0]}-{successParam.envHumidityRange[1]}%RH
                </Text>
              </View>
            </View>

            <View className={styles.presetTips}>
              <Text className={styles.presetTipsTitle}>💡 实操要点（老匠人经验）</Text>
              <View className={styles.presetTipsList}>
                {successParam.practicalTips.map((t, i) => (
                  <Text key={i} className={styles.presetTipItem}>{t}</Text>
                ))}
              </View>
            </View>
          </View>
        )}

      </View>

      {selected && (
        <View className={styles.detailMask} onClick={() => setSelected(null)}>
          <ScrollView
            className={styles.detailSheet}
            scrollY
            enhanced
            onClick={e => e.stopPropagation?.()}
          >
            <View className={styles.detailHeader}>
              <View
                className={styles.detailTag}
                style={{
                  background: QUALITY_META[selected.quality].bg,
                  color: QUALITY_META[selected.quality].color
                }}
              >
                {QUALITY_META[selected.quality].label}
              </View>
              <Text className={styles.detailTitle}>{selected.recipeName}</Text>
              <View className={styles.detailClose} onClick={() => setSelected(null)}>✕</View>
            </View>

            <View className={styles.detailBody}>

              <View className={styles.detailBlock}>
                <Text className={styles.detailBlockTitle}>📌 基本信息</Text>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>批次编号</Text>
                  <Text className={styles.kvVal}>#B{selected.id.slice(-5)}</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>调温时间</Text>
                  <Text className={styles.kvVal}>{formatDate(selected.createdAt)}</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>操作人员</Text>
                  <Text className={styles.kvVal}>{selected.operatorName || '未登记'}</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>巧克力类型</Text>
                  <Text className={styles.kvVal}>
                    {CHOCOLATE_TYPES[selected.chocolateType].label}
                    · {selected.cocoaButterContent}%可可脂
                  </Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>环境条件</Text>
                  <Text className={styles.kvVal}>
                    {selected.environment.temperature}°C / {selected.environment.humidity}%RH
                  </Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>总耗时</Text>
                  <Text className={styles.kvVal}>{totalMinutes(selected)} 分钟</Text>
                </View>
              </View>

              {selected.symptoms && selected.symptoms.length > 0 && (
                <View className={styles.detailBlock}>
                  <Text className={styles.detailBlockTitle}>🔍 观察到的症状</Text>
                  <View className={styles.detailBlockBody}>
                    {selected.symptoms.map((s, i) => (
                      <View key={i} style={{ padding: '4rpx 0' }}>• {s}</View>
                    ))}
                  </View>
                  {selected.issueTypes.length > 0 && (
                    <View className={styles.issueTags}>
                      {selected.issueTypes.map((it, i) => (
                        <View
                          key={i}
                          className={classnames(
                            styles.issueTag,
                            (it === 'overheating' || it === 'insufficient_seeding') && styles.issueTagWarn
                          )}
                        >
                          {ISSUE_LABEL[it] || it}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}

              <View className={styles.detailBlock}>
                <Text className={styles.detailBlockTitle}>🧪 结晶分析</Text>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>V型（理想）占比</Text>
                  <Text className={styles.kvVal} style={{
                    color: selected.crystalAnalysis.vTypeRatio >= 60 ? '#2E7D32' : '#C62828',
                    fontWeight: 700
                  }}>{selected.crystalAnalysis.vTypeRatio}%</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>IV型（过渡）占比</Text>
                  <Text className={styles.kvVal}>{selected.crystalAnalysis.ivTypeRatio}%</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>III型（不稳定）占比</Text>
                  <Text className={styles.kvVal}>{selected.crystalAnalysis.iiiTypeRatio}%</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>其它晶型</Text>
                  <Text className={styles.kvVal}>{selected.crystalAnalysis.otherRatio}%</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>预测光泽得分</Text>
                  <Text className={styles.kvVal}>{selected.crystalAnalysis.glossScore}/100</Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>预测脆度得分</Text>
                  <Text className={styles.kvVal}>{selected.crystalAnalysis.snapScore}/100</Text>
                </View>
                {selected.crystalAnalysis.issues.length > 0 && (
                  <View className={styles.kvRow}>
                    <Text className={styles.kvKey}>诊断问题</Text>
                    <Text className={styles.kvVal}>
                      {selected.crystalAnalysis.issues.map(i => ISSUE_LABEL[i] || i).join('、')}
                    </Text>
                  </View>
                )}
                {selected.crystalAnalysis.suggestions.length > 0 && (
                  <View className={styles.kvRow} style={{ alignItems: 'flex-start' }}>
                    <Text className={styles.kvKey}>专家建议</Text>
                    <Text className={styles.kvVal} style={{ flex: 1 }}>
                      {selected.crystalAnalysis.suggestions.join('\n')}
                    </Text>
                  </View>
                )}
              </View>

              {(selected.rootCause && selected.rootCause !== '-') && (
                <View className={styles.detailBlock}>
                  <Text className={styles.detailBlockTitle}>🎯 根因分析（置信度 {selected.rootCauseConfidence}%）</Text>
                  <View className={styles.detailBlockBody}>
                    {selected.rootCause}
                  </View>
                </View>
              )}

              {selected.bloomPrediction && (
                <View className={styles.detailBlock}>
                  <Text className={styles.detailBlockTitle}>⚠️ 起霜风险</Text>
                  <View className={styles.kvRow}>
                    <Text className={styles.kvKey}>风险等级</Text>
                    <Text className={styles.kvVal} style={{
                      color: getBloomRiskMeta(selected.bloomPrediction.riskLevel).color,
                      fontWeight: 700
                    }}>
                      {getBloomRiskMeta(selected.bloomPrediction.riskLevel).label}
                    </Text>
                  </View>
                  <View className={styles.kvRow}>
                    <Text className={styles.kvKey}>标准存储下概率</Text>
                    <Text className={styles.kvVal}>
                      {selected.bloomPrediction.probability}%
                    </Text>
                  </View>
                  <View className={styles.kvRow}>
                    <Text className={styles.kvKey}>预计起霜天数</Text>
                    <Text className={styles.kvVal}>
                      {selected.bloomPrediction.estimatedDays} 天
                    </Text>
                  </View>
                  {selected.bloomPrediction.factors.length > 0 && (
                    <View className={styles.kvRow}>
                      <Text className={styles.kvKey}>影响因子</Text>
                      <Text className={styles.kvVal}>{selected.bloomPrediction.factors.join('、')}</Text>
                    </View>
                  )}
                </View>
              )}

              {selected.correctiveActions.length > 0 && (
                <View className={styles.detailBlock}>
                  <Text className={styles.detailBlockTitle}>🛠 改进措施</Text>
                  <View className={styles.tipList}>
                    {selected.correctiveActions.map((a, i) => (
                      <View key={i} className={styles.tipItem}>
                        <View className={styles.stepNumber}>{i + 1}</View>
                        <Text className={styles.tipText}>{a}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {selected.preventativeMeasures.length > 0 && (
                <View className={styles.detailBlock}>
                  <Text className={styles.detailBlockTitle}>📝 预防建议（下次参考）</Text>
                  <View className={styles.tipList}>
                    {selected.preventativeMeasures.map((t, i) => (
                      <View key={i} className={styles.tipItem}>
                        <View className={styles.stepNumber}
                          style={{ background: '#2E7D32' }}>✓</View>
                        <Text className={styles.tipText}>{t}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <View className={styles.detailBlock}>
                <Text className={styles.detailBlockTitle}>🧾 成品品相评估</Text>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>外观光泽</Text>
                  <Text className={styles.kvVal}>
                    {(() => {
                      const s = starsOf(selected.qualityScores.gloss);
                      return (
                        <>
                          <Text style={{ color: '#FFB300' }}>{'★'.repeat(s.filled)}</Text>
                          <Text style={{ color: '#ddd' }}>{'★'.repeat(s.outof - s.filled)}</Text>
                          <Text style={{ color: '#666', fontSize: '22rpx', marginLeft: 8 }}>{selected.qualityScores.gloss}/100</Text>
                        </>
                      );
                    })()}
                  </Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>断裂脆感</Text>
                  <Text className={styles.kvVal}>
                    {(() => {
                      const s = starsOf(selected.qualityScores.snap);
                      return (
                        <>
                          <Text style={{ color: '#FFB300' }}>{'★'.repeat(s.filled)}</Text>
                          <Text style={{ color: '#ddd' }}>{'★'.repeat(s.outof - s.filled)}</Text>
                          <Text style={{ color: '#666', fontSize: '22rpx', marginLeft: 8 }}>{selected.qualityScores.snap}/100</Text>
                        </>
                      );
                    })()}
                  </Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>脱模完整性</Text>
                  <Text className={styles.kvVal}>
                    {(() => {
                      const s = starsOf(selected.qualityScores.moldRelease);
                      return (
                        <>
                          <Text style={{ color: '#FFB300' }}>{'★'.repeat(s.filled)}</Text>
                          <Text style={{ color: '#ddd' }}>{'★'.repeat(s.outof - s.filled)}</Text>
                          <Text style={{ color: '#666', fontSize: '22rpx', marginLeft: 8 }}>{selected.qualityScores.moldRelease}/100</Text>
                        </>
                      );
                    })()}
                  </Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>口感一致度</Text>
                  <Text className={styles.kvVal}>
                    {(() => {
                      const s = starsOf(selected.qualityScores.texture);
                      return (
                        <>
                          <Text style={{ color: '#FFB300' }}>{'★'.repeat(s.filled)}</Text>
                          <Text style={{ color: '#ddd' }}>{'★'.repeat(s.outof - s.filled)}</Text>
                          <Text style={{ color: '#666', fontSize: '22rpx', marginLeft: 8 }}>{selected.qualityScores.texture}/100</Text>
                        </>
                      );
                    })()}
                  </Text>
                </View>
                <View className={styles.kvRow}>
                  <Text className={styles.kvKey}>色泽均匀</Text>
                  <Text className={styles.kvVal}>
                    {(() => {
                      const s = starsOf(selected.qualityScores.color);
                      return (
                        <>
                          <Text style={{ color: '#FFB300' }}>{'★'.repeat(s.filled)}</Text>
                          <Text style={{ color: '#ddd' }}>{'★'.repeat(s.outof - s.filled)}</Text>
                          <Text style={{ color: '#666', fontSize: '22rpx', marginLeft: 8 }}>{selected.qualityScores.color}/100</Text>
                        </>
                      );
                    })()}
                  </Text>
                </View>
              </View>

              <View className={styles.detailBlock}>
                <Text className={styles.detailBlockTitle}>💬 操作备注</Text>
                <View className={styles.detailBlockBody}>
                  {selected.notes || '—— 无备注 ——'}
                </View>
              </View>

            </View>
          </ScrollView>
        </View>
      )}

    </ScrollView>
  );
}
