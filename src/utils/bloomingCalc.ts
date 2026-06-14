import type { ChocolateType, TemperingTargets } from '@/types/recipe';
import type { CrystalAnalysis } from '@/types/tempering';
import type { BloomPrediction, BloomRiskLevel } from '@/types/cases';

export type { BloomRiskLevel };

function calculateTemperatureRisk(temp: number, chocolateType: ChocolateType): { score: number; factors: string[] } {
  let score = 0;
  const factors: string[] = [];

  const criticalLow = chocolateType === 'white' ? 12 : 10;
  const criticalHigh = chocolateType === 'white' ? 26 : 28;

  if (temp > 24) {
    const overTemp = temp - 24;
    score += Math.min(30, overTemp * 4);
    factors.push(`存放温度 ${temp}°C 偏高，加速VI型晶体形成`);
  }

  if (temp < 14) {
    const underTemp = 14 - temp;
    score += Math.min(15, underTemp * 3);
    factors.push(`存放温度 ${temp}°C 偏低，取出时易结露`);
  }

  if (temp > criticalHigh || temp < criticalLow) {
    score += 10;
    factors.push(`温度超出 ${chocolateType === 'white' ? '白' : chocolateType === 'milk' ? '牛奶' : '黑'}巧克力安全存储范围`);
  }

  return { score, factors };
}

function calculateHumidityRisk(humidity: number): { score: number; factors: string[] } {
  let score = 0;
  const factors: string[] = [];

  if (humidity > 65) {
    const overHumidity = humidity - 65;
    score += Math.min(25, overHumidity * 1.2);
    factors.push(`湿度 ${humidity}%RH 偏高，糖易吸潮引发糖霜`);
  }

  if (humidity > 75) {
    score += 10;
    factors.push('高湿环境下包装密封至关重要');
  }

  return { score, factors };
}

function calculateCrystalRisk(analysis: CrystalAnalysis): { score: number; factors: string[] } {
  let score = 0;
  const factors: string[] = [];

  if (analysis.vTypeRatio < 65) {
    const deficit = 65 - analysis.vTypeRatio;
    score += Math.min(25, deficit * 0.8);
    factors.push(`V型结晶仅占 ${analysis.vTypeRatio}%，低于推荐的65%`);
  }

  if (analysis.otherRatio > 10) {
    score += Math.min(15, (analysis.otherRatio - 10) * 0.6);
    factors.push(`杂质/无定形相 ${analysis.otherRatio}%偏高`);
  }

  if (analysis.ivTypeRatio > 30) {
    score += Math.min(10, (analysis.ivTypeRatio - 30) * 0.4);
    factors.push(`IV型结晶比例 ${analysis.ivTypeRatio}%偏高，可能转晶`);
  }

  return { score, factors };
}

function calculateCocoaButterRisk(content: number): { score: number; factors: string[] } {
  let score = 0;
  const factors: string[] = [];

  if (content > 36) {
    const excess = content - 36;
    score += Math.min(15, excess * 0.8);
    factors.push(`可可脂含量 ${content}%偏高，游离脂迁移风险大`);
  }

  return { score, factors };
}

function predictBloomRiskImpl(
  chocolateType: ChocolateType,
  storageTemp: number,
  humidity: number,
  crystalAnalysis: CrystalAnalysis,
  cocoaButterContent: number,
  days: number = 30
): BloomPrediction {
  let riskScore = 0;
  const factors: string[] = [];
  const recommendations: string[] = [];

  const tempRisk = calculateTemperatureRisk(storageTemp, chocolateType);
  riskScore += tempRisk.score;
  if (tempRisk.factors.length > 0) factors.push(...tempRisk.factors);

  const humidityRisk = calculateHumidityRisk(humidity);
  riskScore += humidityRisk.score;
  if (humidityRisk.factors.length > 0) factors.push(...humidityRisk.factors);

  const crystalRisk = calculateCrystalRisk(crystalAnalysis);
  riskScore += crystalRisk.score;
  if (crystalRisk.factors.length > 0) factors.push(...crystalRisk.factors);

  const cocoaRisk = calculateCocoaButterRisk(cocoaButterContent);
  riskScore += cocoaRisk.score;
  if (cocoaRisk.factors.length > 0) factors.push(...cocoaRisk.factors);

  const timeMultiplier = 1 + Math.log2(days) * 0.15;
  riskScore = Math.min(100, riskScore * timeMultiplier);

  let riskLevel: BloomRiskLevel;
  let estimatedDays: number;

  if (riskScore < 25) {
    riskLevel = 'low';
    estimatedDays = Math.round(90 / (1 + riskScore / 50));
  } else if (riskScore < 50) {
    riskLevel = 'medium';
    estimatedDays = Math.round(45 / (1 + riskScore / 100));
  } else if (riskScore < 75) {
    riskLevel = 'high';
    estimatedDays = Math.round(20 / (1 + riskScore / 150));
  } else {
    riskLevel = 'critical';
    estimatedDays = Math.round(7 / (1 + riskScore / 200));
  }

  if (storageTemp > 24) {
    recommendations.push(`降低存放温度至 16-18°C，当前 ${storageTemp}°C 过高`);
  } else if (storageTemp < 14) {
    recommendations.push(`适当提高存放温度至 16-18°C，避免温度波动`);
  }

  if (humidity > 65) {
    recommendations.push(`使用除湿机降低湿度至 50-60%RH`);
    recommendations.push('采用密封包装并放置干燥剂');
  }

  if (crystalAnalysis.vTypeRatio < 60) {
    recommendations.push('优化调温参数提高V型结晶比例至65%以上');
    recommendations.push('成品后尽快进行稳定化处理（12-14°C放置24小时）');
  }

  if (riskLevel === 'high' || riskLevel === 'critical') {
    recommendations.push('建议在7天内完成销售或消费');
    recommendations.push('考虑添加1-2%的无水黄油抑制晶型转变');
  }

  if (riskLevel === 'low' && recommendations.length === 0) {
    recommendations.push('继续保持当前调温和储存条件');
    recommendations.push('可进行常规品质巡检');
  }

  return {
    riskLevel,
    probability: Math.round(riskScore),
    estimatedDays,
    storageTemp,
    humidity,
    factors,
    recommendations
  };
}

export function getBloomRiskMeta(level: BloomRiskLevel): {
  label: string;
  color: string;
  bgColor: string;
  description: string;
} {
  const meta = {
    low: {
      label: '低风险',
      color: '#2E7D32',
      bgColor: '#E8F5E9',
      description: '可稳定存放2-3个月，品质变化极小'
    },
    medium: {
      label: '中风险',
      color: '#F57C00',
      bgColor: '#FFF3E0',
      description: '预计1-2个月可能出现轻微起霜，注意储存'
    },
    high: {
      label: '高风险',
      color: '#E65100',
      bgColor: '#FBE9E7',
      description: '预计2-4周可能出现明显起霜，建议加速周转'
    },
    critical: {
      label: '极高风险',
      color: '#C62828',
      bgColor: '#FFEBEE',
      description: '1周内大概率起霜，需要立即处理'
    }
  };
  return meta[level];
}

export function findBestStorageConditions(
  chocolateType: ChocolateType
): { tempRange: [number, number]; humidityRange: [number, number]; note: string } {
  const ranges = {
    dark: {
      tempRange: [15, 18] as [number, number],
      humidityRange: [50, 60] as [number, number],
      note: '黑巧克力相对耐存，但仍需避免温度波动'
    },
    milk: {
      tempRange: [16, 18] as [number, number],
      humidityRange: [50, 58] as [number, number],
      note: '牛奶巧克力含乳脂，需更严格控制湿度防糖霜'
    },
    white: {
      tempRange: [16, 17] as [number, number],
      humidityRange: [48, 55] as [number, number],
      note: '白巧克力最易起霜，温度偏差±2°C即有显著影响'
    }
  };
  return ranges[chocolateType];
}

function simulateStorageCurveImpl(
  storageTemp: number,
  humidity: number,
  vTypeRatio: number,
  days: number = 60
) {
  const points: { day: number; bloomIndex: number; stableRatio: number }[] = [];
  const tempFactor = Math.max(0.5, Math.min(2.5, (storageTemp - 15) / 8 + 1));
  const humidityFactor = Math.max(0.7, Math.min(1.8, (humidity - 40) / 30 + 1));
  const crystalFactor = Math.max(0.6, Math.min(1.6, (70 - vTypeRatio) / 25 + 1));

  for (let d = 0; d <= days; d++) {
    const t = d / days;
    const bloomRate = 1 - Math.exp(-t * tempFactor * humidityFactor * crystalFactor * 1.5);
    const bloomIndex = Math.min(100, bloomRate * 100);
    const stableRatio = Math.max(5, vTypeRatio * Math.exp(-t * tempFactor * 0.6));
    points.push({ day: d, bloomIndex: +bloomIndex.toFixed(1), stableRatio: +stableRatio.toFixed(1) });
  }

  return points;
}

export interface SimpleBloomInput {
  storageTemp: number;
  humidity: number;
  vTypeCrystalRatio: number;
  cocoaButter: number;
  chocolateType: ChocolateType;
  days?: number;
}

export interface SimpleBloomResult {
  level: BloomRiskLevel;
  probability: number;
  estimatedDays: number;
  factors: string[];
  recommendations: string[];
}

function buildCrystalAnalysis(vTypeRatio: number): CrystalAnalysis {
  const iv = Math.max(0, (100 - vTypeRatio) * 0.55);
  const iii = Math.max(0, (100 - vTypeRatio) * 0.3);
  const other = Math.max(0, 100 - vTypeRatio - iv - iii);
  const total = vTypeRatio + iv + iii + other;
  return {
    vTypeRatio: Math.round((vTypeRatio / total) * 100),
    ivTypeRatio: Math.round((iv / total) * 100),
    iiiTypeRatio: Math.round((iii / total) * 100),
    otherRatio: Math.max(0, 100 - Math.round((vTypeRatio / total) * 100) - Math.round((iv / total) * 100) - Math.round((iii / total) * 100),
    glossScore: Math.round(40 + vTypeRatio * 0.55),
    snapScore: Math.round(35 + vTypeRatio * 0.6),
    overallScore: Math.round(37.5 + vTypeRatio * 0.575),
    issues: [],
    suggestions: []
  };
}

export function predictBloomRisk(input: SimpleBloomInput): SimpleBloomResult;
export function predictBloomRisk(
  chocolateType: ChocolateType,
  storageTemp: number,
  humidity: number,
  crystalAnalysis: CrystalAnalysis,
  cocoaButterContent: number,
  days?: number
): BloomPrediction;
export function predictBloomRisk(...args: any[]): any {
  if (args.length === 1 && typeof args[0] === 'object' && 'chocolateType' in args[0]) {
    const input: SimpleBloomInput = args[0];
    const ca = buildCrystalAnalysis(input.vTypeCrystalRatio);
    const raw = predictBloomRiskImpl(
      input.chocolateType,
      input.storageTemp,
      input.humidity,
      ca,
      input.cocoaButter,
      input.days ?? 30
    );
    return {
      level: raw.riskLevel,
      probability: Math.max(0, Math.min(1, raw.probability / 100)),
      estimatedDays: raw.estimatedDays,
      factors: raw.factors,
      recommendations: raw.recommendations
    } as SimpleBloomResult;
  } else {
    const [chocolateType, storageTemp, humidity, crystalAnalysis, cocoaButterContent, days] = args;
    return predictBloomRiskImpl(chocolateType, storageTemp, humidity, crystalAnalysis, cocoaButterContent, days ?? 30);
  }
}

export function simulateStorageCurve(
  storageTemp: number,
  humidity: number,
  vTypeRatio: number,
  _cocoaButterContent: number = 32,
  _chocolateType: ChocolateType = 'dark',
  days: number = 60
): { points: { day: number; probability: number; stableRatio: number }[] } {
  const base = simulateStorageCurveImpl(storageTemp, humidity, vTypeRatio, days);
  return {
    points: base.map(p => ({
      day: p.day,
      probability: p.bloomIndex / 100,
      stableRatio: p.stableRatio
    }))
  };
}
