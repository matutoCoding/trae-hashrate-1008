import React, { useMemo } from 'react';
import { View, Text } from '@tarojs/components';
import classnames from 'classnames';
import styles from './index.module.scss';

interface TempGaugeProps {
  current: number;
  target?: number;
  min?: number;
  max?: number;
  critical?: number;
  label?: string;
  showProgress?: boolean;
}

const TempGauge: React.FC<TempGaugeProps> = ({
  current,
  target,
  min = 20,
  max = 55,
  critical,
  label = '当前温度',
  showProgress = true
}) => {
  const percent = useMemo(() => {
    return Math.max(0, Math.min(100, ((current - min) / (max - min)) * 100));
  }, [current, min, max]);

  const tempColor = useMemo(() => {
    if (critical && current >= critical) return '#C62828';
    if (target) {
      const diff = Math.abs(current - target);
      if (diff <= 0.5) return '#2E7D32';
      if (diff <= 1.5) return '#F57C00';
    }
    if (current < 27) return '#4FC3F7';
    if (current > 48) return '#EF5350';
    return '#A0522D';
  }, [current, target, critical]);

  const isCritical = critical && current >= critical;

  return (
    <View className={classnames(styles.container, isCritical && styles.critical)}>
      <View className={styles.header}>
        <Text className={styles.label}>{label}</Text>
        {target && (
          <View className={styles.targetBadge}>
            <Text className={styles.targetLabel}>目标</Text>
            <Text className={styles.targetValue}>{target}°C</Text>
          </View>
        )}
      </View>

      <View className={styles.gaugeBody}>
        <View className={styles.tempDisplay}>
          <Text className={styles.tempValue} style={{ color: tempColor }}>
            {current.toFixed(1)}
          </Text>
          <Text className={styles.tempUnit}>°C</Text>
        </View>

        {showProgress && (
          <View className={styles.progressWrap}>
            <View className={styles.progressBg}>
              <View
                className={styles.progressFill}
                style={{
                  width: `${percent}%`,
                  background: `linear-gradient(90deg, ${tempColor}88 0%, ${tempColor} 100%)`
                }}
              />
              {target && (
                <View
                  className={styles.targetMarker}
                  style={{ left: `${((target - min) / (max - min)) * 100}%` }}
                />
              )}
              {critical && (
                <View
                  className={styles.criticalMarker}
                  style={{ left: `${((critical - min) / (max - min)) * 100}%` }}
                />
              )}
            </View>
            <View className={styles.scaleRow}>
              <Text className={styles.scaleText}>{min}°</Text>
              <Text className={styles.scaleText}>{((min + max) / 2).toFixed(0)}°</Text>
              <Text className={styles.scaleText}>{max}°</Text>
            </View>
          </View>
        )}

        {target && (
          <View className={styles.diffRow}>
            <Text className={styles.diffLabel}>偏差</Text>
            <Text
              className={classnames(
                styles.diffValue,
                Math.abs(current - target) <= 0.5 && styles.diffGood,
                Math.abs(current - target) > 1.5 && styles.diffBad
              )}
            >
              {current > target ? '+' : ''}{(current - target).toFixed(1)}°C
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

export default TempGauge;
