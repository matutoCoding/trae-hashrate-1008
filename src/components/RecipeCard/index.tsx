import React from 'react';
import { View, Text, Button } from '@tarojs/components';
import classnames from 'classnames';
import styles from './index.module.scss';
import type { Recipe } from '@/types/recipe';
import { CHOCOLATE_TYPES } from '@/types/recipe';

interface RecipeCardProps {
  recipe: Recipe;
  onSelect?: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onStart?: (recipe: Recipe) => void;
  showActions?: boolean;
}

const TYPE_COLORS: Record<string, { bg: string; text: string; border: string } = {
  dark: { bg: '#3E2723', text: '#FFFFFF', border: '#4E342E' },
  milk: { bg: '#6D4C41', text: '#FFFFFF', border: '#5D4037' },
  white: { bg: '#D7CCC8', text: '#3E2723', border: '#BCAAA4' }
};

const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  onSelect,
  onEdit,
  onStart,
  showActions = true
}) => {
  const typeInfo = CHOCOLATE_TYPES[recipe.chocolateType];
  const typeColors = TYPE_COLORS[recipe.chocolateType];

  return (
    <View
      className={styles.card}
      onClick={() => onSelect?.(recipe)}
    >
      <View className={styles.cardHeader}>
        <View className={styles.typeBadge} style={{ background: typeColors.bg, color: typeColors.text }}>
          {typeInfo.label}
        </View>
        {recipe.successRate !== undefined && (
          <View className={classnames(
            styles.rateBadge,
            recipe.successRate >= 90 && styles.rateHigh,
            recipe.successRate >= 75 && recipe.successRate < 90 && styles.rateMid,
            recipe.successRate < 75 && styles.rateLow
          )}>
            <Text className={styles.rateText}>{recipe.successRate}%成功率</Text>
          </View>
        )}
      </View>

      <Text className={styles.recipeName}>{recipe.name}</Text>

      <View className={styles.infoGrid}>
        <View className={styles.infoItem}>
          <Text className={styles.infoLabel}>可可脂</Text>
          <Text className={styles.infoValue}>{recipe.cocoaButterContent}%</Text>
        </View>
        {recipe.cocoaSolid !== undefined && (
          <View className={styles.infoItem}>
            <Text className={styles.infoLabel}>可可固形</Text>
            <Text className={styles.infoValue}>{recipe.cocoaSolid}%</Text>
          </View>
        )}
        <View className={styles.infoItem}>
          <Text className={styles.infoLabel}>批次</Text>
          <Text className={styles.infoValue}>{recipe.batchCount || 0}</Text>
        </View>
        <View className={styles.infoItem}>
          <Text className={styles.infoLabel}>环境</Text>
          <Text className={styles.infoValue}>
            {recipe.environment?.temperature}°/{recipe.environment?.humidity}%
          </Text>
        </View>
      </View>

      {recipe.targets && (
        <View className={styles.targetsStrip}>
          <Text className={styles.stripTemp}>
            <Text className={styles.stripLabel}>熔</Text>
            {recipe.targets.meltTemp}°
          </Text>
          <View className={styles.stripArrow} />
          <Text className={styles.stripTemp}>
            <Text className={styles.stripLabel}>降</Text>
            {recipe.targets.coolTemp}°
          </Text>
          <View className={styles.stripArrow} />
          <Text className={styles.stripTemp}>
            <Text className={styles.stripLabel}>回</Text>
            {recipe.targets.reheatTemp}°
          </Text>
        </View>
      )}

      {showActions && (
        <View className={styles.actions}>
          <Button
            className={classnames(styles.btn, styles.btnEdit)}
            onClick={(e) => { e.stopPropagation?.(); onEdit?.(recipe); }}
          >编辑</Button>
          <Button
            className={classnames(styles.btn, styles.btnStart)}
            onClick={(e) => { e.stopPropagation?.(); onStart?.(recipe); }}
          >开始调温</Button>
        </View>
      )}
    </View>
  );
};

export default RecipeCard;
