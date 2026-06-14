export type ChocolateType = 'dark' | 'milk' | 'white';

export interface ChocolateTypeInfo {
  label: string;
  cocoaButterMin: number;
  cocoaButterMax: number;
  description: string;
}

export interface EnvironmentParams {
  temperature: number;
  humidity: number;
}

export interface TemperingTargets {
  meltTemp: number;
  coolTemp: number;
  reheatTemp: number;
  criticalTemp: number;
  crystalWindowStart: number;
  crystalWindowEnd: number;
}

export interface Recipe {
  id: string;
  name: string;
  chocolateType: ChocolateType;
  cocoaButterContent: number;
  cocoaSolid?: number;
  milkFat?: number;
  sugarContent?: number;
  lecithin?: number;
  notes?: string;
  environment?: EnvironmentParams;
  targets?: TemperingTargets;
  batchCount?: number;
  successRate?: number;
  createdAt: number;
  updatedAt: number;
}

export interface RecipeFormData {
  name: string;
  chocolateType: ChocolateType;
  cocoaButterContent: number;
  cocoaSolid?: number;
  milkFat?: number;
  sugarContent?: number;
  lecithin?: number;
  notes?: string;
  environment: EnvironmentParams;
}

export const CHOCOLATE_TYPES: Record<ChocolateType, ChocolateTypeInfo> = {
  dark: {
    label: '黑巧克力',
    cocoaButterMin: 28,
    cocoaButterMax: 40,
    description: '可可脂含量高，调温窗口较窄'
  },
  milk: {
    label: '牛奶巧克力',
    cocoaButterMin: 22,
    cocoaButterMax: 32,
    description: '含乳脂，结晶速度较慢'
  },
  white: {
    label: '白巧克力',
    cocoaButterMin: 26,
    cocoaButterMax: 36,
    description: '无糖可可，最易过热'
  }
};
