import React from 'react';
import { View, Text } from '@tarojs/components';
import classnames from 'classnames';
import styles from './index.module.scss';
import type { FailureCase, CaseQuality } from '@/types/cases';
import { CHOCOLATE_TYPES } from '@/types/recipe';
import dayjs from 'dayjs';

interface CaseCardProps {
  caseData?: FailureCase;
  caseItem?: FailureCase;
  onClick?: (c: FailureCase) => void;
}

const ISSUE_MAP: Record<string, string> = {
  fast_cooling: '降温过快',
  insufficient_seeding: '种晶不足',
  overheating: '过热',
  contamination: '污染',
  humidity: '高湿',
  unknown: '其他'
};

const BLOOM_LABEL: Record<string, string> = {
  low: '稳定',
  medium: '注意',
  high: '风险高',
  critical: '极高'
};

const QUALITY_META: Record<CaseQuality, { label: string; color: string; bg: string }> = {
  excellent: { label: '优秀', color: '#1B5E20', bg: '#C8E6C9' },
  good: { label: '良好', color: '#2E7D32', bg: '#C8E6C9' },
  fair: { label: '一般', color: '#F57C00', bg: '#FFE0B2' },
  poor: { label: '较差', color: '#C62828', bg: '#FFCDD2' },
  failed: { label: '失败', color: '#B71C1C', bg: '#FFCDD2' }
};

const CaseCard: React.FC<CaseCardProps> = (props) => {
  const caseData = props.caseData ?? props.caseItem!;
  const onClick = props.onClick;
  const quality = QUALITY_META[caseData.quality];
  const typeInfo = CHOCOLATE_TYPES[caseData.chocolateType];

  return (
    <View className={styles.card} onClick={() => onClick?.(caseData)}>
      <View className={styles.header}>
        <View className={styles.leftMeta}>
          <View className={styles.qualityBadge} style={{ background: quality.bg, color: quality.color }}>
            {quality.label}
          </View>
          <View className={styles.typeTag}>{typeInfo.label}</View>
        </View>
        <View className={styles.rightMeta}>
          <Text className={styles.dateText}>{dayjs(caseData.createdAt).format('MM-DD HH:mm')}</Text>
        </View>
      </View>

      <Text className={styles.recipeName}>{caseData.recipeName}</Text>

      {caseData.crystalAnalysis && (
        <View className={styles.scoreRow}>
          <View className={styles.scoreItem}>
            <View className={styles.scoreBarWrap}>
              <View
                className={classnames(styles.scoreBar, styles.barGloss)}
                style={{ width: `${caseData.crystalAnalysis.glossScore}%` }}
              />
            </View>
            <Text className={styles.scoreLabel}>光泽 {caseData.crystalAnalysis.glossScore}</Text>
          </View>
          <View className={styles.scoreItem}>
            <View className={styles.scoreBarWrap}>
              <View
                className={classnames(styles.scoreBar, styles.barSnap)}
                style={{ width: `${caseData.crystalAnalysis.snapScore}%` }}
              />
            </View>
            <Text className={styles.scoreLabel}>脆度 {caseData.crystalAnalysis.snapScore}</Text>
          </View>
          <View className={styles.scoreVType}>
            <Text className={styles.vTypeLabel}>V型</Text>
            <Text className={styles.vTypeValue}>{caseData.crystalAnalysis.vTypeRatio}%</Text>
          </View>
        </View>
      )}

      {caseData.issueTypes.length > 0 && (
        <View className={styles.issueRow}>
          <Text className={styles.issueLabel}>问题：</Text>
          <View className={styles.issueTags}>
            {caseData.issueTypes.slice(0, 3).map(t => (
              <View key={t} className={styles.issueTag}>
                {ISSUE_MAP[t] || t}
              </View>
            ))}
          </View>
        </View>
      )}

      {caseData.bloomPrediction && (
        <View className={styles.bloomRow}>
          <Text className={styles.bloomLabel}>起霜：</Text>
          <Text className={classnames(
            styles.bloomText,
            caseData.bloomPrediction.riskLevel === 'low' && styles.bloomLow,
            caseData.bloomPrediction.riskLevel === 'medium' && styles.bloomMid,
            (caseData.bloomPrediction.riskLevel === 'high' || caseData.bloomPrediction.riskLevel === 'critical') && styles.bloomHigh
          )}>
            {caseData.bloomPrediction.estimatedDays}天{BLOOM_LABEL[caseData.bloomPrediction.riskLevel]}
          </Text>
        </View>
      )}

      {caseData.operatorName && (
        <View className={styles.footer}>
          <Text className={styles.operator}>操作：{caseData.operatorName}</Text>
          {caseData.batchSize && <Text className={styles.batchSize}>{caseData.batchSize}kg</Text>}
        </View>
      )}
    </View>
  );
};

export default CaseCard;
