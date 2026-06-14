import React from 'react';
import { View, Text } from '@tarojs/components';
import classnames from 'classnames';
import styles from './index.module.scss';
import type { TemperingPhase } from '@/types/tempering';

interface StepIndicatorProps {
  currentPhase: TemperingPhase;
}

const STEPS: { phase: TemperingPhase; label: string; short: string }[] = [
  { phase: 'melting', label: '熔化', short: '①' },
  { phase: 'cooling', label: '降温', short: '②' },
  { phase: 'reheating', label: '回温', short: '③' },
  { phase: 'holding', label: '保温', short: '④' },
  { phase: 'completed', label: '完成', short: '✓' }
];

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentPhase }) => {
  const currentIdx = STEPS.findIndex(s => s.phase === currentPhase);

  return (
    <View className={styles.container}>
      {STEPS.map((step, idx) => {
        const isActive = idx === currentIdx;
        const isDone = idx < currentIdx;
        return (
          <View key={step.phase} className={styles.stepWrapper}>
            <View className={styles.stepLineWrap}>
              {idx > 0 && (
                <View className={classnames(
                  styles.line,
                  isDone && styles.lineDone
                )} />
              )}
            </View>
            <View className={classnames(
              styles.stepDot,
              isActive && styles.active,
              isDone && styles.done
            )}>
              <Text className={classnames(
                styles.stepText,
                (isActive || isDone) && styles.stepTextActive
              )}>
                {isDone ? '✓' : step.short}
              </Text>
            </View>
            <Text className={classnames(
              styles.stepLabel,
              isActive && styles.labelActive,
              isDone && styles.labelDone
            )}>
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

export default StepIndicator;
