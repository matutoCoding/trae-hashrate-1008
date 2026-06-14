import type { FailureCase, SuccessParam } from '@/types/cases';

function generateTempTrajectory(seed: number, hasIssue: boolean = false) {
  const points = [];
  const phases = [
    { name: 'melting', duration: 8, startT: 25, endT: 50 + (hasIssue && seed % 3 === 0 ? 3 : 0) },
    { name: 'cooling', duration: 10, startT: 50, endT: 28 },
    { name: 'reheating', duration: 5, startT: 28, endT: 32 + (hasIssue && seed % 2 === 0 ? 2.5 : 0) },
    { name: 'holding', duration: 2, startT: 32, endT: 32 }
  ];
  let timeOffset = 0;
  const startTs = Date.now() - 1000 * 60 * 60 * seed;

  for (const phase of phases) {
    for (let i = 0; i <= phase.duration * 2; i++) {
      const t = i / (phase.duration * 2);
      let temp = phase.startT + (phase.endT - phase.startT) * Math.pow(t, 0.85);
      temp += (Math.sin(i * 0.5 + seed) * 0.3);
      points.push({
        timestamp: startTs + (timeOffset + i * 0.5) * 60000,
        temperature: +temp.toFixed(1),
        phase: phase.name as any
      });
    }
    timeOffset += phase.duration;
  }
  return points;
}

export const mockCases: FailureCase[] = [
  {
    id: 'c001',
    sessionId: 's001',
    recipeId: 'r001',
    recipeName: '70% 委内瑞拉黑巧',
    chocolateType: 'dark',
    cocoaButterContent: 36,
    environment: { temperature: 22, humidity: 68 },
    targets: { meltTemp: 50.5, coolTemp: 28.2, reheatTemp: 32.3, criticalTemp: 34.2, crystalWindowStart: 28.7, crystalWindowEnd: 31.8 },
    phaseTimeline: [
      { phase: 'melting', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 25, endTemp: 53 },
      { phase: 'cooling', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 53, endTemp: 28 },
      { phase: 'reheating', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 28, endTemp: 35.2 },
      { phase: 'completed', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 35.2, endTemp: 35.2 }
    ],
    tempTrajectory: generateTempTrajectory(1, true),
    seedInfo: { added: true, amount: 4, timing: 'cooling_late' },
    quality: 'poor',
    qualityScores: { gloss: 42, snap: 38, texture: 50, color: 55, moldRelease: 45, bloomDays: 3 },
    crystalAnalysis: {
      vTypeRatio: 38, ivTypeRatio: 32, iiiTypeRatio: 22, otherRatio: 8,
      glossScore: 42, snapScore: 38, overallScore: 40,
      issues: ['overheating', 'insufficient_seeding'],
      suggestions: ['回温超过临界点，V型晶种已大量熔化，此批次大概率失败需重新调温', '种晶添加量不足，建议增加至总量的5-8%']
    },
    issueTypes: ['overheating', 'insufficient_seeding'],
    rootCause: '回温阶段操作疏忽，超过34.2°C临界点达1分钟，同时种晶量仅4%偏低。V型晶核完全熔化后无稳定晶种引导结晶。',
    rootCauseConfidence: 92,
    symptoms: ['脱模后表面无光泽呈哑光', '掰开断面粗糙无清脆声响', '常温放置2天即出现明显脂霜', '触感发黏易粘手'],
    correctiveActions: ['整批重新熔化至50°C以上彻底破坏旧晶型', '重新按标准三段调温操作', '种晶量提高至6%确保晶核充足'],
    preventativeMeasures: ['回温阶段设置手机闹钟每30秒测温', '在熔锅旁贴34°C临界温度警示贴', '种晶提前称量好单独存放'],
    bloomPrediction: { riskLevel: 'critical', probability: 95, estimatedDays: 2, storageTemp: 22, humidity: 68, factors: ['存放温度偏高', 'V型结晶比例极低'], recommendations: ['立即重新调温'] },
    operatorName: '小王',
    batchSize: 5,
    notes: '周五下午赶工批次，回温时去接电话未注意温度',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5
  },
  {
    id: 'c002',
    sessionId: 's002',
    recipeId: 'r003',
    recipeName: '34% 白巧克力',
    chocolateType: 'white',
    cocoaButterContent: 32,
    environment: { temperature: 24, humidity: 72 },
    targets: { meltTemp: 45.2, coolTemp: 26.3, reheatTemp: 30.2, criticalTemp: 32.2, crystalWindowStart: 26.8, crystalWindowEnd: 29.7 },
    phaseTimeline: [
      { phase: 'melting', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 25, endTemp: 45.5 },
      { phase: 'cooling', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 45.5, endTemp: 25.8 },
      { phase: 'reheating', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 25.8, endTemp: 30 },
      { phase: 'completed', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 30, endTemp: 30 }
    ],
    tempTrajectory: generateTempTrajectory(2, true),
    seedInfo: { added: true, amount: 6, timing: 'on_time' },
    quality: 'fair',
    qualityScores: { gloss: 62, snap: 58, texture: 55, color: 70, moldRelease: 60, bloomDays: 10 },
    crystalAnalysis: {
      vTypeRatio: 52, ivTypeRatio: 28, iiiTypeRatio: 14, otherRatio: 6,
      glossScore: 62, snapScore: 58, overallScore: 60,
      issues: ['fast_cooling', 'humidity'],
      suggestions: ['降温过快导致大量不稳定IV/III型晶体', '环境湿度过高导致糖吸潮']
    },
    issueTypes: ['fast_cooling', 'humidity'],
    rootCause: '夏季梅雨季环境湿度72%未开除湿，同时降温阶段水温设为8°C导致降温速率达3.8°C/分钟，IV型晶体比例过高。',
    rootCauseConfidence: 85,
    symptoms: ['表面有轻微白斑点', '掰开有细小气泡', '第10天开始边缘糖霜', '颜色偏黄无透亮感'],
    correctiveActions: ['成品密封存放加干燥剂', '可做夹心内馅使用，不做单卖排块', '下次调温打开除湿机'],
    preventativeMeasures: ['湿度>60%时强制启动除湿', '冷水浴水温控制在15-18°C', '降温速率实时监控<2°C/分钟'],
    bloomPrediction: { riskLevel: 'high', probability: 74, estimatedDays: 14, storageTemp: 24, humidity: 72, factors: ['高温高湿存储环境', 'IV型结晶比例偏高'], recommendations: ['密封加干燥剂，2周内销售'] },
    operatorName: '小李',
    batchSize: 3,
    notes: '梅雨季第一天未开空调除湿',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 12
  },
  {
    id: 'c003',
    sessionId: 's003',
    recipeId: 'r002',
    recipeName: '经典牛奶巧克力',
    chocolateType: 'milk',
    cocoaButterContent: 28,
    environment: { temperature: 19, humidity: 52 },
    targets: { meltTemp: 47.9, coolTemp: 27.1, reheatTemp: 30.9, criticalTemp: 32.9, crystalWindowStart: 27.6, crystalWindowEnd: 30.4 },
    phaseTimeline: [
      { phase: 'melting', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 25, endTemp: 48.1 },
      { phase: 'cooling', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 48.1, endTemp: 27 },
      { phase: 'reheating', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 27, endTemp: 31 },
      { phase: 'completed', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 31, endTemp: 31 }
    ],
    tempTrajectory: generateTempTrajectory(3, false),
    seedInfo: { added: true, amount: 5, timing: 'on_time' },
    quality: 'excellent',
    qualityScores: { gloss: 95, snap: 92, texture: 93, color: 94, moldRelease: 96, bloomDays: 75 },
    crystalAnalysis: {
      vTypeRatio: 72, ivTypeRatio: 16, iiiTypeRatio: 8, otherRatio: 4,
      glossScore: 92, snapScore: 94, overallScore: 93,
      issues: [],
      suggestions: ['调温参数优秀，V型结晶比例理想，可固化为该配方的标准参数']
    },
    issueTypes: [],
    rootCause: '-',
    rootCauseConfidence: 100,
    symptoms: ['镜面光泽', '清脆断裂声', '断面细腻均匀', '2个月无起霜'],
    correctiveActions: [],
    preventativeMeasures: ['继续沿用此参数组', '保持相同操作节奏'],
    bloomPrediction: { riskLevel: 'low', probability: 12, estimatedDays: 80, storageTemp: 17, humidity: 55, factors: [], recommendations: ['保持当前调温和储存条件'] },
    operatorName: '李师傅',
    batchSize: 8,
    notes: '李师傅标准操作批次，可作为培训示范',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 8
  },
  {
    id: 'c004',
    sessionId: 's004',
    recipeId: 'r004',
    recipeName: '85% 厄瓜多尔黑巧',
    chocolateType: 'dark',
    cocoaButterContent: 38,
    environment: { temperature: 21, humidity: 48 },
    targets: { meltTemp: 51.0, coolTemp: 28.5, reheatTemp: 32.6, criticalTemp: 34.5, crystalWindowStart: 29.0, crystalWindowEnd: 32.1 },
    phaseTimeline: [
      { phase: 'melting', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 25, endTemp: 51.2 },
      { phase: 'cooling', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 51.2, endTemp: 29.5 },
      { phase: 'reheating', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 29.5, endTemp: 32.8 },
      { phase: 'completed', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 32.8, endTemp: 32.8 }
    ],
    tempTrajectory: generateTempTrajectory(4, true),
    seedInfo: { added: false, amount: 0, timing: 'none' },
    quality: 'poor',
    qualityScores: { gloss: 35, snap: 30, texture: 45, color: 48, moldRelease: 40, bloomDays: 2 },
    crystalAnalysis: {
      vTypeRatio: 32, ivTypeRatio: 30, iiiTypeRatio: 25, otherRatio: 13,
      glossScore: 35, snapScore: 30, overallScore: 33,
      issues: ['insufficient_seeding'],
      suggestions: ['未添加种晶，V型晶核依赖自然形成数量不足']
    },
    issueTypes: ['insufficient_seeding'],
    rootCause: '新员工培训遗漏种晶步骤，完全依赖自然冷却形成晶核。高可可含量配方无种晶时V型结晶比例极低。',
    rootCauseConfidence: 96,
    symptoms: ['脱模极度困难粘模严重', '表面坑洼不平', '掰不开只能用刀切', '一天后整块起霜'],
    correctiveActions: ['回炉重新完整调温', '必须加入6-8%种晶', '建议使用培训SOP清单打勾操作'],
    preventativeMeasures: ['在降温步骤前加入种晶确认弹窗', '新人操作必须师傅旁站', '种晶称量与配方原料同盘摆放'],
    operatorName: '实习小张',
    batchSize: 2,
    notes: '新员工第一次独立操作',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 20
  },
  {
    id: 'c005',
    sessionId: 's005',
    recipeId: 'r002',
    recipeName: '经典牛奶巧克力',
    chocolateType: 'milk',
    cocoaButterContent: 28,
    environment: { temperature: 20, humidity: 58 },
    targets: { meltTemp: 47.9, coolTemp: 27.1, reheatTemp: 30.9, criticalTemp: 32.9, crystalWindowStart: 27.6, crystalWindowEnd: 30.4 },
    phaseTimeline: [
      { phase: 'melting', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 25, endTemp: 48 },
      { phase: 'cooling', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 48, endTemp: 26.8 },
      { phase: 'reheating', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 26.8, endTemp: 31 },
      { phase: 'holding', startTime: Date.now() - 1, endTime: Date.now() - 1, startTemp: 31, endTemp: 31.2 }
    ],
    tempTrajectory: generateTempTrajectory(5, false),
    seedInfo: { added: true, amount: 5, timing: 'on_time' },
    quality: 'good',
    qualityScores: { gloss: 86, snap: 82, texture: 84, color: 88, moldRelease: 88, bloomDays: 42 },
    crystalAnalysis: {
      vTypeRatio: 66, ivTypeRatio: 20, iiiTypeRatio: 10, otherRatio: 4,
      glossScore: 85, snapScore: 83, overallScore: 84,
      issues: [],
      suggestions: ['调温参数良好，可微调提升至优秀']
    },
    issueTypes: [],
    rootCause: '-',
    rootCauseConfidence: 100,
    symptoms: ['良好光泽', '较清脆', '无明显缺陷'],
    correctiveActions: [],
    preventativeMeasures: ['保持操作稳定性'],
    bloomPrediction: { riskLevel: 'low', probability: 22, estimatedDays: 50, storageTemp: 18, humidity: 58, factors: [], recommendations: ['常规管理即可'] },
    operatorName: '小王',
    batchSize: 5,
    notes: '',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3
  }
];

export const FAILURE_CASES: FailureCase[] = mockCases;

const _baseSuccess: SuccessParam[] = [
  {
    chocolateType: 'dark',
    cocoaButterRange: [34, 38],
    meltTemp: [49.5, 51.5],
    coolTemp: [27.5, 29],
    reheatTemp: [31.5, 33],
    avgCoolRate: 1.6,
    avgReheatRate: 0.9,
    seedRatio: 5.5,
    envTempRange: [18, 21],
    envHumidityRange: [48, 58],
    avgVTypeRatio: 70,
    successRate: 91,
    sampleCount: 42
  },
  {
    chocolateType: 'milk',
    cocoaButterRange: [25, 30],
    meltTemp: [47, 49],
    coolTemp: [26, 28],
    reheatTemp: [30.5, 31.5],
    avgCoolRate: 1.4,
    avgReheatRate: 0.8,
    seedRatio: 5,
    envTempRange: [18, 22],
    envHumidityRange: [50, 60],
    avgVTypeRatio: 68,
    successRate: 94,
    sampleCount: 68
  },
  {
    chocolateType: 'white',
    cocoaButterRange: [28, 34],
    meltTemp: [44, 46],
    coolTemp: [25.5, 27],
    reheatTemp: [29.5, 30.5],
    avgCoolRate: 1.3,
    avgReheatRate: 0.7,
    seedRatio: 7,
    envTempRange: [17, 20],
    envHumidityRange: [45, 55],
    avgVTypeRatio: 65,
    successRate: 82,
    sampleCount: 24
  }
];

export const mockSuccessParams: SuccessParam[] = _baseSuccess;

export const SUCCESS_PARAMS = _baseSuccess.map(p => ({
  ...p,
  meltRange: { min: p.meltTemp[0], max: p.meltTemp[1] },
  coolRange: { min: p.coolTemp[0], max: p.coolTemp[1] },
  reheatRange: { min: p.reheatTemp[0], max: p.reheatTemp[1] },
  recommendedSeedRatio: p.seedRatio,
  practicalTips: [
    `回温阶段升温速率建议${p.avgReheatRate}°C/min以内`,
    `降温阶段冷却速率控制在${p.avgCoolRate}°C/min以内`,
    '种晶提前称量好，降温末段均匀撒入',
    '回温时密切观察，超过临界点立即停止加热'
  ]
}));
