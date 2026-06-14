import type { Recipe } from '@/types/recipe';

export const mockRecipes: Recipe[] = [
  {
    id: 'r001',
    name: '70% 委内瑞拉黑巧',
    chocolateType: 'dark',
    cocoaButterContent: 36,
    cocoaSolid: 70,
    sugarContent: 27,
    lecithin: 0.4,
    notes: '单源可可，花香明显，适合手工排块',
    environment: { temperature: 20, humidity: 55 },
    targets: {
      meltTemp: 50.5,
      coolTemp: 28.2,
      reheatTemp: 32.3,
      criticalTemp: 34.2,
      crystalWindowStart: 28.7,
      crystalWindowEnd: 31.8
    },
    batchCount: 47,
    successRate: 92,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 120,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 3
  },
  {
    id: 'r002',
    name: '经典牛奶巧克力',
    chocolateType: 'milk',
    cocoaButterContent: 28,
    cocoaSolid: 38,
    milkFat: 22,
    sugarContent: 38,
    lecithin: 0.3,
    notes: '平衡型配方，适合夹心和涂层',
    environment: { temperature: 19, humidity: 52 },
    targets: {
      meltTemp: 47.9,
      coolTemp: 27.1,
      reheatTemp: 30.9,
      criticalTemp: 32.9,
      crystalWindowStart: 27.6,
      crystalWindowEnd: 30.4
    },
    batchCount: 86,
    successRate: 95,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 200,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 1
  },
  {
    id: 'r003',
    name: '34% 白巧克力',
    chocolateType: 'white',
    cocoaButterContent: 32,
    milkFat: 26,
    sugarContent: 40,
    lecithin: 0.3,
    notes: '可可含量最高的白巧配方，奶香浓郁',
    environment: { temperature: 18, humidity: 50 },
    targets: {
      meltTemp: 45.2,
      coolTemp: 26.3,
      reheatTemp: 30.2,
      criticalTemp: 32.2,
      crystalWindowStart: 26.8,
      crystalWindowEnd: 29.7
    },
    batchCount: 23,
    successRate: 78,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 60,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 7
  },
  {
    id: 'r004',
    name: '85% 厄瓜多尔黑巧',
    chocolateType: 'dark',
    cocoaButterContent: 38,
    cocoaSolid: 85,
    sugarContent: 13,
    lecithin: 0.3,
    notes: '高可可含量，调温窗口极窄',
    environment: { temperature: 19, humidity: 50 },
    targets: {
      meltTemp: 51.0,
      coolTemp: 28.5,
      reheatTemp: 32.6,
      criticalTemp: 34.5,
      crystalWindowStart: 29.0,
      crystalWindowEnd: 32.1
    },
    batchCount: 15,
    successRate: 73,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 5
  },
  {
    id: 'r005',
    name: '海盐焦糖牛奶巧',
    chocolateType: 'milk',
    cocoaButterContent: 26,
    cocoaSolid: 35,
    milkFat: 25,
    sugarContent: 35,
    lecithin: 0.35,
    notes: '添加0.5%海盐颗粒，注模后撒表面',
    environment: { temperature: 20, humidity: 55 },
    targets: {
      meltTemp: 47.7,
      coolTemp: 26.9,
      reheatTemp: 30.8,
      criticalTemp: 32.8,
      crystalWindowStart: 27.4,
      crystalWindowEnd: 30.3
    },
    batchCount: 31,
    successRate: 87,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 90,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 2
  }
];
