import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Button, Input, ScrollView, Textarea } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import classnames from 'classnames';
import styles from './index.module.scss';

import RecipeCard from '@/components/RecipeCard';
import { useRecipeStore } from '@/store/recipeStore';
import { CHOCOLATE_TYPES, type ChocolateType, type Recipe, type RecipeFormData } from '@/types/recipe';
import { calculateTemperingTargets } from '@/utils/temperingCalc';

type FilterType = 'all' | ChocolateType;

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'dark', label: '黑巧' },
  { key: 'milk', label: '牛奶' },
  { key: 'white', label: '白巧' }
];

const DEFAULT_FORM: RecipeFormData = {
  name: '',
  chocolateType: 'dark',
  cocoaButterContent: 32,
  cocoaSolid: undefined,
  milkFat: undefined,
  sugarContent: undefined,
  lecithin: 0.3,
  notes: '',
  environment: { temperature: 20, humidity: 55 }
};

export default function RecipesPage() {
  const { recipes, loadRecipes, addRecipe, updateRecipe, deleteRecipe, setCurrentRecipe } = useRecipeStore();

  const [filter, setFilter] = useState<FilterType>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RecipeFormData>({ ...DEFAULT_FORM });

  useDidShow(() => {
    if (recipes.length === 0) loadRecipes();
  });

  const filteredRecipes = useMemo(() => {
    if (filter === 'all') return recipes;
    return recipes.filter(r => r.chocolateType === filter);
  }, [recipes, filter]);

  const stats = useMemo(() => ({
    total: recipes.length,
    dark: recipes.filter(r => r.chocolateType === 'dark').length,
    milk: recipes.filter(r => r.chocolateType === 'milk').length,
    white: recipes.filter(r => r.chocolateType === 'white').length
  }), [recipes]);

  const targetsPreview = useMemo(() => {
    try {
      return calculateTemperingTargets(
        form.chocolateType,
        form.cocoaButterContent || 32,
        form.environment
      );
    } catch {
      return null;
    }
  }, [form.chocolateType, form.cocoaButterContent, form.environment]);

  const openNew = () => {
    setForm({ ...DEFAULT_FORM });
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (recipe: Recipe) => {
    setForm({
      name: recipe.name,
      chocolateType: recipe.chocolateType,
      cocoaButterContent: recipe.cocoaButterContent,
      cocoaSolid: recipe.cocoaSolid,
      milkFat: recipe.milkFat,
      sugarContent: recipe.sugarContent,
      lecithin: recipe.lecithin,
      notes: recipe.notes || '',
      environment: recipe.environment || { temperature: 20, humidity: 55 }
    });
    setEditingId(recipe.id);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      Taro.showToast({ title: '请输入配方名称', icon: 'none' });
      return;
    }
    if (!form.cocoaButterContent || form.cocoaButterContent < 10 || form.cocoaButterContent > 60) {
      Taro.showToast({ title: '可可脂含量异常', icon: 'none' });
      return;
    }

    if (editingId) {
      updateRecipe(editingId, form);
      Taro.showToast({ title: '已更新', icon: 'success' });
    } else {
      const id = addRecipe(form);
      setCurrentRecipe(id);
      Taro.showToast({ title: '配方已创建', icon: 'success' });
    }
    setShowModal(false);
  };

  const handleDelete = (id: string) => {
    Taro.showModal({
      title: '确认删除？',
      content: '删除后无法恢复，该配方的历史数据仍保留',
      confirmColor: '#C62828'
    }).then(r => {
      if (r.confirm) {
        deleteRecipe(id);
        Taro.showToast({ title: '已删除', icon: 'none' });
      }
    });
  };

  const updateField = <K extends keyof RecipeFormData>(key: K, value: RecipeFormData[K]) => {
    setForm(f => ({ ...f, [key]: value }));
  };

  const updateEnv = (key: keyof RecipeFormData['environment'], value: number) => {
    setForm(f => ({ ...f, environment: { ...f.environment, [key]: value } }));
  };

  return (
    <ScrollView className={styles.page} scrollY enhanced>
      <View className={styles.pageInner}>

        <View className={styles.statsRow}>
          <View className={styles.statCard}>
            <Text className={styles.statNum}>{stats.total}</Text>
            <Text className={styles.statLabel}>配方总数</Text>
          </View>
          <View className={styles.statCard}>
            <Text className={styles.statNum}>{stats.dark}</Text>
            <Text className={styles.statLabel}>黑巧配方</Text>
          </View>
          <View className={styles.statCard}>
            <Text className={styles.statNum}>{stats.milk}</Text>
            <Text className={styles.statLabel}>牛奶配方</Text>
          </View>
          <View className={styles.statCard}>
            <Text className={styles.statNum}>{stats.white}</Text>
            <Text className={styles.statLabel}>白巧配方</Text>
          </View>
        </View>

        <Button className={styles.addBtn} onClick={openNew}>
          ＋ 新建配方
        </Button>

        <View className={styles.filterBar}>
          {FILTERS.map(f => (
            <View
              key={f.key}
              className={classnames(
                styles.filterChip,
                filter === f.key && styles.filterChipActive
              )}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </View>
          ))}
        </View>

        {filteredRecipes.length === 0 ? (
          <View className={styles.emptyState}>
            <View className={styles.emptyIcon}>🍫</View>
            <Text className={styles.emptyText}>暂无配方数据</Text>
            <Text className={styles.emptySub}>点击上方按钮创建第一个配方</Text>
          </View>
        ) : (
          filteredRecipes.map(r => (
            <RecipeCard
              key={r.id}
              recipe={r}
              onSelect={(recipe) => {
                setCurrentRecipe(recipe.id);
                Taro.switchTab({ url: '/pages/tempering/index' });
              }}
              onEdit={openEdit}
              onStart={(recipe) => {
                setCurrentRecipe(recipe.id);
                Taro.switchTab({ url: '/pages/tempering/index' });
              }}
            />
          ))
        )}

        {showModal && (
          <View className={styles.modalMask} onClick={() => setShowModal(false)}>
            <ScrollView className={styles.modalSheet} scrollY onClick={e => e.stopPropagation?.()}>

              <View className={styles.modalHeader}>
                <Text className={styles.modalTitle}>
                  {editingId ? '编辑配方' : '新建配方'}
                </Text>
                <View className={styles.closeBtn} onClick={() => setShowModal(false)}>
                  ✕
                </View>
              </View>

              <View className={styles.formSection}>
                <Text className={styles.formSectionTitle}>基础信息</Text>

                <View className={styles.formGroup}>
                  <Text className={classnames(styles.formLabel, styles.formLabelRequired)}>
                    配方名称
                  </Text>
                  <Input
                    className={styles.formInput}
                    value={form.name}
                    onInput={e => updateField('name', e.detail.value)}
                    placeholder='如：70% 委内瑞拉黑巧'
                  />
                </View>

                <View className={styles.formGroup}>
                  <Text className={classnames(styles.formLabel, styles.formLabelRequired)}>
                    巧克力类型
                  </Text>
                  <View className={styles.typeRow}>
                    {(['dark', 'milk', 'white'] as ChocolateType[]).map(t => (
                      <View
                        key={t}
                        className={classnames(
                          styles.typeOption,
                          form.chocolateType === t && styles.typeOptionActive
                        )}
                        onClick={() => updateField('chocolateType', t)}
                      >
                        <Text className={styles.typeOptionName}>{CHOCOLATE_TYPES[t].label}</Text>
                        <Text className={styles.typeOptionDesc}>
                          {CHOCOLATE_TYPES[t].cocoaButterMin}-{CHOCOLATE_TYPES[t].cocoaButterMax}%脂
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              <View className={styles.formSection}>
                <Text className={styles.formSectionTitle}>成分比例 (%)</Text>

                <View className={styles.formGroup}>
                  <Text className={classnames(styles.formLabel, styles.formLabelRequired)}>
                    可可脂含量
                  </Text>
                  <View className={styles.inputWrap}>
                    <Input
                      className={styles.formInput}
                      type='digit'
                      value={String(form.cocoaButterContent)}
                      onInput={e => updateField('cocoaButterContent', parseFloat(e.detail.value) || 0)}
                    />
                    <Text className={styles.unitSuffix}>%</Text>
                  </View>
                </View>

                <View className={styles.inputGroup}>
                  <View className={styles.inputItem}>
                    <Text className={styles.formLabel}>可可固形</Text>
                    <View className={styles.inputWrap}>
                      <Input
                        className={styles.formInput}
                        type='digit'
                        value={form.cocoaSolid !== undefined ? String(form.cocoaSolid) : ''}
                        onInput={e => updateField('cocoaSolid', parseFloat(e.detail.value) || undefined)}
                        placeholder='-'
                      />
                      <Text className={styles.unitSuffix}>%</Text>
                    </View>
                  </View>
                  <View className={styles.inputItem}>
                    <Text className={styles.formLabel}>乳脂</Text>
                    <View className={styles.inputWrap}>
                      <Input
                        className={styles.formInput}
                        type='digit'
                        value={form.milkFat !== undefined ? String(form.milkFat) : ''}
                        onInput={e => updateField('milkFat', parseFloat(e.detail.value) || undefined)}
                        placeholder='-'
                      />
                      <Text className={styles.unitSuffix}>%</Text>
                    </View>
                  </View>
                </View>

                <View className={styles.inputGroup}>
                  <View className={styles.inputItem}>
                    <Text className={styles.formLabel}>糖分</Text>
                    <View className={styles.inputWrap}>
                      <Input
                        className={styles.formInput}
                        type='digit'
                        value={form.sugarContent !== undefined ? String(form.sugarContent) : ''}
                        onInput={e => updateField('sugarContent', parseFloat(e.detail.value) || undefined)}
                        placeholder='-'
                      />
                      <Text className={styles.unitSuffix}>%</Text>
                    </View>
                  </View>
                  <View className={styles.inputItem}>
                    <Text className={styles.formLabel}>卵磷脂</Text>
                    <View className={styles.inputWrap}>
                      <Input
                        className={styles.formInput}
                        type='digit'
                        value={form.lecithin !== undefined ? String(form.lecithin) : ''}
                        onInput={e => updateField('lecithin', parseFloat(e.detail.value) || undefined)}
                        placeholder='-'
                      />
                      <Text className={styles.unitSuffix}>%</Text>
                    </View>
                  </View>
                </View>
              </View>

              <View className={styles.formSection}>
                <Text className={styles.formSectionTitle}>环境参数</Text>
                <View className={styles.inputGroup}>
                  <View className={styles.inputItem}>
                    <Text className={styles.formLabel}>环境温度</Text>
                    <View className={styles.inputWrap}>
                      <Input
                        className={styles.formInput}
                        type='digit'
                        value={String(form.environment.temperature)}
                        onInput={e => updateEnv('temperature', parseFloat(e.detail.value) || 20)}
                      />
                      <Text className={styles.unitSuffix}>°C</Text>
                    </View>
                  </View>
                  <View className={styles.inputItem}>
                    <Text className={styles.formLabel}>相对湿度</Text>
                    <View className={styles.inputWrap}>
                      <Input
                        className={styles.formInput}
                        type='digit'
                        value={String(form.environment.humidity)}
                        onInput={e => updateEnv('humidity', parseFloat(e.detail.value) || 55)}
                      />
                      <Text className={styles.unitSuffix}>%</Text>
                    </View>
                  </View>
                </View>
              </View>

              <View className={styles.formSection}>
                <Text className={styles.formSectionTitle}>备注</Text>
                <Textarea
                  className={styles.formTextarea}
                  value={form.notes}
                  onInput={e => updateField('notes', e.detail.value)}
                  placeholder='记录配方特点、使用场景、供应商等信息'
                />
              </View>

              {targetsPreview && (
                <View className={styles.previewCard}>
                  <Text className={styles.previewTitle}>📐 推算调温目标（基于当前参数）</Text>
                  <View className={styles.previewTargets}>
                    <View className={styles.previewTarget}>
                      <Text className={styles.previewTargetLabel}>熔化</Text>
                      <Text className={styles.previewTargetValue}>{targetsPreview.meltTemp}°</Text>
                    </View>
                    <View className={styles.previewTarget}>
                      <Text className={styles.previewTargetLabel}>降温</Text>
                      <Text className={styles.previewTargetValue}>{targetsPreview.coolTemp}°</Text>
                    </View>
                    <View className={styles.previewTarget}>
                      <Text className={styles.previewTargetLabel}>回温</Text>
                      <Text className={styles.previewTargetValue}>{targetsPreview.reheatTemp}°</Text>
                    </View>
                    <View className={styles.previewTarget}>
                      <Text className={styles.previewTargetLabel}>临界</Text>
                      <Text className={styles.previewTargetValue}>{targetsPreview.criticalTemp}°</Text>
                    </View>
                  </View>
                </View>
              )}

              <View className={styles.modalBottom}>
                {editingId && (
                  <Button
                    className={classnames(styles.btn, styles.btnDelete)}
                    onClick={() => {
                      handleDelete(editingId);
                      setShowModal(false);
                    }}
                  >删除</Button>
                )}
                <Button
                  className={classnames(styles.btn, styles.btnSecondary)}
                  onClick={() => setShowModal(false)}
                >取消</Button>
                <Button
                  className={classnames(styles.btn, styles.btnPrimary)}
                  onClick={handleSave}
                >保存</Button>
              </View>

            </ScrollView>
          </View>
        )}

      </View>
    </ScrollView>
  );
}
