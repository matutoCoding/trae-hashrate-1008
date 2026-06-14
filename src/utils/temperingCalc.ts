import type { ChocolateType, EnvironmentParams, TemperingTargets } from '@/types/recipe';
import type {
  TemperingPhase,
  TempPoint,
  CrystalAnalysis,
  CrystalIssueType,
  PhaseGuide,
  PhaseWarning
} from '@/types/tempering';

const BASE_TARGETS: Record<ChocolateType, Omit<TemperingTargets, 'crystalWindowStart' | 'crystalWindowEnd'>> = {
  dark: {
    meltTemp: 50,
    coolTemp: 28,
    reheatTemp: 32,
    criticalTemp: 34
  },
  milk: {
    meltTemp: 48,
    coolTemp: 27,
    reheatTemp: 31,
    criticalTemp: 33
  },
  white: {
    meltTemp: 45,
    coolTemp: 26,
    reheatTemp: 30,
    criticalTemp: 32
  }
};

export function calculateTemperingTargets(
  chocolateType: ChocolateType,
  cocoaButterContent: number,
  environment: EnvironmentParams
): TemperingTargets {
  const base = BASE_TARGETS[chocolateType];
  const cocoaButterDeviation = (cocoaButterContent - 32) / 100;
  const tempDeviation = (environment.temperature - 20) * 0.08;
  const humidityFactor = Math.max(0, (environment.humidity - 60) * 0.03);

  const meltTemp = +(base.meltTemp + cocoaButterDeviation * 2 + tempDeviation).toFixed(1);
  const coolTemp = +(base.coolTemp + cocoaButterDeviation * 0.5 + humidityFactor).toFixed(1);
  const reheatTemp = +(base.reheatTemp + cocoaButterDeviation * 0.8 + tempDeviation * 0.5).toFixed(1);
  const criticalTemp = +(base.criticalTemp + cocoaButterDeviation * 0.5).toFixed(1);

  const crystalWindowStart = +(coolTemp + 0.5).toFixed(1);
  const crystalWindowEnd = +(reheatTemp - 0.5).toFixed(1);

  return { meltTemp, coolTemp, reheatTemp, criticalTemp, crystalWindowStart, crystalWindowEnd };
}

export function generateTargetCurvePoints(
  targets: TemperingTargets,
  totalDurationMinutes: number = 25
): { time: number; temp: number; phase: TemperingPhase }[] {
  const points: { time: number; temp: number; phase: TemperingPhase }[] = [];
  const meltDuration = totalDurationMinutes * 0.35;
  const coolDuration = totalDurationMinutes * 0.35;
  const reheatDuration = totalDurationMinutes * 0.2;
  const holdDuration = totalDurationMinutes * 0.1;

  for (let t = 0; t <= meltDuration; t += 0.5) {
    const progress = t / meltDuration;
    const temp = 25 + (targets.meltTemp - 25) * Math.pow(progress, 0.85);
    points.push({ time: t, temp: +temp.toFixed(1), phase: 'melting' });
  }

  for (let t = meltDuration; t <= meltDuration + coolDuration; t += 0.5) {
    const progress = (t - meltDuration) / coolDuration;
    const temp = targets.meltTemp - (targets.meltTemp - targets.coolTemp) * Math.pow(progress, 0.75);
    points.push({ time: t, temp: +temp.toFixed(1), phase: 'cooling' });
  }

  for (let t = meltDuration + coolDuration; t <= meltDuration + coolDuration + reheatDuration; t += 0.5) {
    const progress = (t - meltDuration - coolDuration) / reheatDuration;
    const temp = targets.coolTemp + (targets.reheatTemp - targets.coolTemp) * Math.pow(progress, 0.9);
    points.push({ time: t, temp: +temp.toFixed(1), phase: 'reheating' });
  }

  for (let t = meltDuration + coolDuration + reheatDuration; t <= totalDurationMinutes; t += 0.5) {
    points.push({ time: t, temp: targets.reheatTemp, phase: 'holding' });
  }

  return points;
}

export function getPhaseGuide(
  phase: TemperingPhase,
  targets: TemperingTargets,
  chocolateType: ChocolateType
): PhaseGuide {
  const guides: Record<TemperingPhase, PhaseGuide> = {
    melting: {
      title: '第一阶段：熔化',
      targetTemp: `${targets.meltTemp}°C`,
      duration: '8-10 分钟',
      description: '完全熔化巧克力，破坏所有旧晶型',
      actions: [
        '将巧克力切碎放入隔水熔锅',
        '控制水温不超过 60°C',
        '不断搅拌确保均匀受热',
        `探针温度达到 ${targets.meltTemp}°C 时停止加热`
      ],
      warnings: [
        '禁止直接明火加热',
        '防止水汽进入巧克力',
        `温度超过 ${targets.meltTemp + 3}°C 可能导致可可脂分离`
      ]
    },
    cooling: {
      title: '第二阶段：降温结晶',
      targetTemp: `${targets.coolTemp}°C`,
      duration: '8-10 分钟',
      description: '快速降温形成 IV、V 型晶核',
      actions: [
        '将熔锅移至冷水浴或大理石台',
        '持续轻柔搅拌',
        `温度降至 ${targets.crystalWindowStart}°C 以下时加入 ${chocolateType === 'white' ? '8%' : '5%'} 种晶`,
        `当温度达到 ${targets.coolTemp}°C 时进入回温阶段`
      ],
      warnings: [
        '降温速度保持 1-2°C/分钟',
        '降温过快易形成粗大 VI 型晶体',
        '种晶需提前研磨至细粉'
      ]
    },
    reheating: {
      title: '第三阶段：回温',
      targetTemp: `${targets.reheatTemp}°C`,
      duration: '4-6 分钟',
      description: '融化不稳定晶型，仅保留稳定 V 型',
      actions: [
        '移回温水浴缓慢加热',
        '每 30 秒记录温度',
        `到达 ${targets.reheatTemp}°C 立即停止`,
        '取样测试脱模性'
      ],
      warnings: [
        `⚠️ 严禁超过 ${targets.criticalTemp}°C 临界点`,
        '超过临界点会熔化掉所有 V 型晶种',
        '回温后需在 10 分钟内完成成型'
      ]
    },
    holding: {
      title: '保温待用',
      targetTemp: `${targets.reheatTemp - 0.5} ~ ${targets.reheatTemp}°C`,
      duration: '≤ 30 分钟',
      description: '保持调温状态等待注模',
      actions: [
        '每隔 5 分钟检测温度',
        '温度降低时短暂加热',
        '使用前进行光泽测试'
      ],
      warnings: [
        '保温超过 30 分钟晶型可能老化',
        '种晶会逐渐沉降需重新搅拌'
      ]
    },
    completed: {
      title: '调温完成',
      targetTemp: '-',
      duration: '-',
      description: '可以进行注模成型',
      actions: ['立即注模', '振动排气', '进入冷却固化阶段'],
      warnings: ['不要再次加热']
    },
    aborted: {
      title: '调温中止',
      targetTemp: '-',
      duration: '-',
      description: '调温过程已中断',
      actions: ['评估是否可重新调温', '记录失败原因'],
      warnings: ['已过热的巧克力不可直接回用']
    }
  };
  return guides[phase];
}

export function analyzePhaseWarnings(
  phase: TemperingPhase,
  currentTemp: number,
  tempHistory: TempPoint[],
  targets: TemperingTargets,
  seedAdded: boolean
): PhaseWarning[] {
  const warnings: PhaseWarning[] = [];

  if (tempHistory.length >= 6) {
    const recent = tempHistory.slice(-6);
    const tempDelta = recent[recent.length - 1].temperature - recent[0].temperature;
    const timeDelta = (recent[recent.length - 1].timestamp - recent[0].timestamp) / 60000;
    const rate = timeDelta > 0 ? tempDelta / timeDelta : 0;

    if (phase === 'cooling' && Math.abs(rate) > 3.5) {
      warnings.push({
        type: 'warning',
        title: '降温过快',
        message: `当前降温速率 ${Math.abs(rate).toFixed(1)}°C/分钟，超过推荐的 2°C/分钟`,
        action: '减缓搅拌速度，移除冷水浴'
      });
    }

    if (phase === 'cooling' && Math.abs(rate) < 0.3) {
      warnings.push({
        type: 'info',
        title: '降温偏慢',
        message: '降温效率较低，建议加强冷却条件',
        action: '可换更冷水浴或增大换热面积'
      });
    }

    if (phase === 'reheating' && rate > 2.5) {
      warnings.push({
        type: 'warning',
        title: '回温过快',
        message: `回温速率 ${rate.toFixed(1)}°C/分钟过快，易导致局部过热`,
        action: '降低水浴温度，加强搅拌'
      });
    }
  }

  if (phase === 'cooling' && currentTemp <= targets.crystalWindowStart + 0.5 && !seedAdded) {
    warnings.push({
      type: 'critical',
      title: '种晶未添加',
      message: '温度已进入结晶窗口但种晶未添加，V型晶核形成不足',
      action: '立即添加 5-8% 研磨好的种晶粉'
    });
  }

  if (phase === 'reheating' && currentTemp >= targets.criticalTemp) {
    warnings.push({
      type: 'critical',
      title: '⚠️ 超过临界点！',
      message: `温度 ${currentTemp}°C 已超过临界点 ${targets.criticalTemp}°C，V型晶种正在熔化！`,
      action: '立即移除热源，加入少量种晶补救'
    });
  } else if (phase === 'reheating' && currentTemp >= targets.criticalTemp - 1) {
    warnings.push({
      type: 'error',
      title: '接近临界点',
      message: `距离临界点仅 ${(targets.criticalTemp - currentTemp).toFixed(1)}°C`,
      action: '关闭热源，靠余温继续'
    });
  }

  if (phase === 'melting' && currentTemp > targets.meltTemp + 3) {
    warnings.push({
      type: 'error',
      title: '过热警告',
      message: `熔化温度过高 ${currentTemp - targets.meltTemp}°C`,
      action: '立即停止加热，可可脂可能开始分离'
    });
  }

  return warnings;
}

export function calculateCrystalAnalysis(
  tempPoints: TempPoint[],
  targets: TemperingTargets,
  environment: EnvironmentParams,
  seedAdded: boolean,
  seedAmount: number = 0
): CrystalAnalysis {
  const issues: CrystalIssueType[] = [];
  const suggestions: string[] = [];

  let vTypeRatio = 60;
  let ivTypeRatio = 25;
  let iiiTypeRatio = 10;
  let otherRatio = 5;

  if (tempPoints.length >= 2) {
    const meltPhase = tempPoints.filter(p => p.phase === 'melting');
    const maxMeltTemp = meltPhase.length > 0 ? Math.max(...meltPhase.map(p => p.temperature)) : 0;

    if (maxMeltTemp > targets.meltTemp + 4) {
      issues.push('overheating');
      vTypeRatio -= 12;
      otherRatio += 12;
      suggestions.push('熔化温度过高导致可可脂部分分解，下批次降低熔化温度');
    }

    const coolPhase = tempPoints.filter(p => p.phase === 'cooling');
    if (coolPhase.length >= 4) {
      const coolRate = (coolPhase[0].temperature - coolPhase[coolPhase.length - 1].temperature) /
        Math.max(0.1, (coolPhase[coolPhase.length - 1].timestamp - coolPhase[0].timestamp) / 60000);
      if (coolRate > 3) {
        issues.push('fast_cooling');
        vTypeRatio -= 15;
        ivTypeRatio += 8;
        iiiTypeRatio += 7;
        suggestions.push('降温过快导致大量不稳定IV/III型晶体，下批次将降温速率控制在1.5-2°C/分钟');
      }
    }
  }

  if (!seedAdded) {
    issues.push('insufficient_seeding');
    vTypeRatio -= 20;
    ivTypeRatio += 10;
    iiiTypeRatio += 10;
    suggestions.push('未添加种晶，V型晶核依赖自然形成数量不足，务必在降温至结晶窗口时添加种晶');
  } else if (seedAmount < 3) {
    issues.push('insufficient_seeding');
    vTypeRatio -= 8;
    ivTypeRatio += 5;
    iiiTypeRatio += 3;
    suggestions.push('种晶添加量不足，建议增加至总量的5-8%');
  }

  if (environment.humidity > 70) {
    issues.push('humidity');
    vTypeRatio -= 6;
    otherRatio += 6;
    suggestions.push('环境湿度过高导致糖吸潮，建议除湿至55-65%RH');
  }

  const reheatPhase = tempPoints.filter(p => p.phase === 'reheating');
  if (reheatPhase.length > 0) {
    const finalReheatTemp = reheatPhase[reheatPhase.length - 1].temperature;
    if (finalReheatTemp >= targets.criticalTemp) {
      issues.push('overheating');
      vTypeRatio = Math.max(5, vTypeRatio - 40);
      ivTypeRatio += 15;
      iiiTypeRatio += 15;
      otherRatio += 10;
      suggestions.push('回温超过临界点，V型晶种已大量熔化，此批次大概率失败需重新调温');
    } else if (finalReheatTemp < targets.reheatTemp - 1) {
      vTypeRatio -= 5;
      ivTypeRatio += 5;
      suggestions.push('回温不足，部分不稳定晶型未熔化，光泽可能略受影响');
    }
  }

  if (issues.length === 0) {
    vTypeRatio += 5;
    ivTypeRatio -= 3;
    iiiTypeRatio -= 2;
  }

  const total = vTypeRatio + ivTypeRatio + iiiTypeRatio + otherRatio;
  vTypeRatio = Math.round((vTypeRatio / total) * 100);
  ivTypeRatio = Math.round((ivTypeRatio / total) * 100);
  iiiTypeRatio = Math.round((iiiTypeRatio / total) * 100);
  otherRatio = 100 - vTypeRatio - ivTypeRatio - iiiTypeRatio;

  const glossScore = Math.max(0, Math.min(100, Math.round(40 + vTypeRatio * 0.55 - otherRatio * 0.8)));
  const snapScore = Math.max(0, Math.min(100, Math.round(35 + vTypeRatio * 0.6 - iiiTypeRatio * 0.5)));
  const overallScore = Math.round((glossScore + snapScore) / 2);

  if (overallScore >= 85 && suggestions.length === 0) {
    suggestions.push('调温参数优秀，V型结晶比例理想，可固化为该配方的标准参数');
  }

  if (issues.length === 0) {
    issues.push('unknown');
    issues.pop();
  }

  return {
    vTypeRatio,
    ivTypeRatio,
    iiiTypeRatio,
    otherRatio,
    glossScore,
    snapScore,
    overallScore,
    issues,
    suggestions
  };
}

interface WindowCheckResult {
  inWindow: boolean;
  deviation: number;
  issue?: string;
  message: string;
}

export function checkCrystallizationWindow(
  currentTemp: number | TempPoint | { temp: number; time: number; phase: TemperingPhase },
  elapsedOrTargets: number | TemperingTargets,
  targetsOrPhase?: TemperingTargets | TemperingPhase,
  phaseArg?: TemperingPhase
): WindowCheckResult {
  let currentTemp: number;
  let elapsedMinutes: number;
  let targets: TemperingTargets;
  let phase: TemperingPhase;

  if (typeof currentTemp === 'number') {
    currentTemp = currentTemp;
    elapsedMinutes = elapsedOrTargets as number;
    targets = targetsOrPhase as TemperingTargets;
    phase = phaseArg!;
  } else if ('timestamp' in currentTemp) {
    const tp = currentTemp;
    const sessionStart = tp.timestamp - ((tp as any).time || 0) * 60000;
    currentTemp = tp.temperature;
    elapsedMinutes = Math.max(0, (tp.timestamp - sessionStart) / 60000);
    targets = elapsedOrTargets as TemperingTargets;
    phase = tp.phase;
  } else {
    const any = currentTemp as any;
    const startTime = 0;
    currentTemp = any.temperature ?? any.temp;
    elapsedMinutes = any.time ?? 0;
    targets = elapsedOrTargets as TemperingTargets;
    phase = any.phase;
  }

  return _checkWindowImpl(currentTemp, elapsedMinutes, targets, phase);
}

function _checkWindowImpl(
  currentTemp: number,
  elapsedMinutes: number,
  targets: TemperingTargets,
  phase: TemperingPhase
): WindowCheckResult {
  if (phase === 'melting') {
    const deviation = currentTemp - targets.meltTemp;
    const inWindow = Math.abs(deviation) <= 2;
    return {
      inWindow,
      deviation,
      issue: inWindow ? undefined : deviation > 2 ? '过热偏离' : '升温不足',
      message: inWindow ? '熔化温度正常' :
        deviation > 2 ? '已超过熔化目标，尽快进入降温' : '继续升温熔化'
    };
  }

  if (phase === 'cooling') {
    const expectedTimeRatio = Math.min(1, elapsedMinutes / 10);
    const expectedTemp = targets.meltTemp - (targets.meltTemp - targets.coolTemp) * Math.pow(expectedTimeRatio, 0.75);
    const deviation = currentTemp - expectedTemp;
    const inWindow = Math.abs(deviation) <= 2;
    return {
      inWindow,
      deviation,
      issue: inWindow ? undefined : deviation < -2 ? '降温过快' : '降温偏慢',
      message: inWindow ? '降温节奏正常' :
        deviation < -2 ? '降温过快' : '降温偏慢'
    };
  }

  if (phase === 'reheating') {
    const deviation = currentTemp - targets.reheatTemp;
    const inWindow = currentTemp >= targets.crystalWindowStart && currentTemp <= targets.criticalTemp - 0.5;
    return {
      inWindow,
      deviation,
      issue: inWindow ? undefined :
        currentTemp > targets.criticalTemp ? '超临界点' :
          currentTemp < targets.crystalWindowStart ? '回温偏低' : '接近临界',
      message: currentTemp > targets.criticalTemp ? '已超过临界点！' :
        currentTemp >= targets.reheatTemp - 0.5 && currentTemp <= targets.criticalTemp - 0.5 ? '回温完成，进入保温' :
          currentTemp < targets.crystalWindowStart ? '温度偏低' : '回温中'
    };
  }

  if (phase === 'holding') {
    const deviation = currentTemp - targets.reheatTemp;
    const inWindow = Math.abs(deviation) <= 0.8;
    return {
      inWindow,
      deviation,
      issue: inWindow ? undefined : deviation > 0.8 ? '保温偏高' : '保温偏低',
      message: inWindow ? '保温正常' :
        deviation > 0.8 ? '温度偏高，注意观察' : '温度偏低，需补温'
    };
  }

  return { inWindow: true, deviation: 0, message: '' };
}
