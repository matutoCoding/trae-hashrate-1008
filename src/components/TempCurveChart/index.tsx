import React, { useEffect, useRef, useMemo } from 'react';
import { View, Text, Canvas } from '@tarojs/components';
import Taro from '@tarojs/taro';
import styles from './index.module.scss';
import type { TemperingTargets, TemperingPhase } from '@/types/recipe';
import type { TempPoint } from '@/types/tempering';
import { generateTargetCurvePoints } from '@/utils/temperingCalc';

interface TempCurveChartProps {
  targets: TemperingTargets;
  measuredPoints: TempPoint[];
  currentPhase: TemperingPhase;
  height?: number;
  showLegend?: boolean;
}

const PHASE_COLORS: Record<TemperingPhase, string> = {
  melting: '#FF7D00',
  cooling: '#42A5F5',
  reheating: '#66BB6A',
  holding: '#AB47BC',
  completed: '#78909C',
  aborted: '#EF5350'
};

const TempCurveChart: React.FC<TempCurveChartProps> = ({
  targets,
  measuredPoints,
  currentPhase,
  height = 400,
  showLegend = true
}) => {
  const canvasRef = useRef<any>(null);
  const dpr = Taro.getSystemInfoSync().pixelRatio || 2;

  const targetPoints = useMemo(() => generateTargetCurvePoints(targets), [targets]);

  const config = useMemo(() => {
    const W = 686;
    const H = height;
    const padding = { top: 30, right: 20, bottom: 40, left: 40 };
    const plotW = W - padding.left - padding.right;
    const plotH = H - padding.top - padding.bottom;

    const tempMin = Math.max(20, Math.floor(targets.coolTemp - 3));
    const tempMax = Math.min(60, Math.ceil(targets.meltTemp + 4));
    const timeMax = 25;

    const xForTime = (t: number) => padding.left + (t / timeMax) * plotW;
    const yForTemp = (temp: number) => padding.top + (1 - (temp - tempMin) / (tempMax - tempMin)) * plotH;

    return { W, H, padding, plotW, plotH, tempMin, tempMax, timeMax, xForTime, yForTemp };
  }, [targets, height]);

  useEffect(() => {
    const query = Taro.createSelectorQuery();
    query.select('#tempCurveCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0]) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        canvas.width = config.W * dpr;
        canvas.height = config.H * dpr;
        ctx.scale(dpr, dpr);

        drawChart(ctx, config);
      });
  }, [targets, measuredPoints, currentPhase, config, dpr]);

  const drawChart = (ctx: CanvasRenderingContext2D, cfg: typeof config) => {
    const { W, H, padding, tempMin, tempMax, timeMax, xForTime, yForTemp } = cfg;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#FFFFFF';
    this_round_rect(ctx, 0, 0, W, H, 12);
    ctx.fill();

    ctx.strokeStyle = '#EFEBE9';
    ctx.lineWidth = 1;
    for (let t = tempMin; t <= tempMax; t += 2) {
      const y = yForTemp(t);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(W - padding.right, y);
      ctx.stroke();
    }
    for (let t = 0; t <= timeMax; t += 5) {
      const x = xForTime(t);
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, H - padding.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const phaseBoundaries = [8.75, 17.5, 22.5];
    const phaseNames = ['熔化', '降温', '回温', '保温'];
    const phaseBgColors = ['#FFF3E0', '#E3F2FD', '#E8F5E9', '#F3E5F5'];
    phaseBoundaries.forEach((xb, i) => {
      const x = xForTime(xb);
      ctx.fillStyle = phaseBgColors[i] + '66';
      const startX = i === 0 ? xForTime(0) : xForTime(phaseBoundaries[i - 1]);
      ctx.fillRect(startX, padding.top, x - startX, H - padding.top - padding.bottom);
    });
    if (phaseBoundaries.length > 0) {
      ctx.fillStyle = phaseBgColors[3] + '66';
      ctx.fillRect(xForTime(phaseBoundaries[2]), padding.top, W - padding.right - xForTime(phaseBoundaries[2]), H - padding.top - padding.bottom);
    }

    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#8D6E63';
    phaseNames.forEach((name, i) => {
      const midX = i === 0
        ? xForTime(phaseBoundaries[0] / 2)
        : i < 3
          ? xForTime((phaseBoundaries[i - 1] + phaseBoundaries[i]) / 2)
          : xForTime((phaseBoundaries[2] + timeMax) / 2);
      ctx.textAlign = 'center';
      ctx.fillText(name, midX, padding.top - 10);
    });

    const crystalY1 = yForTemp(targets.crystalWindowStart);
    const crystalY2 = yForTemp(targets.crystalWindowEnd);
    ctx.fillStyle = 'rgba(102, 187, 106, 0.12)';
    ctx.fillRect(xForTime(8.75), Math.min(crystalY1, crystalY2), xForTime(17.5) - xForTime(8.75), Math.abs(crystalY2 - crystalY1));

    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#5D4037';
    ctx.textAlign = 'right';
    for (let t = tempMin; t <= tempMax; t += 5) {
      const y = yForTemp(t);
      ctx.fillText(`${t}°`, padding.left - 6, y + 4);
    }

    ctx.fillStyle = '#8D6E63';
    ctx.textAlign = 'center';
    for (let t = 0; t <= timeMax; t += 5) {
      ctx.fillText(`${t}'`, xForTime(t), H - padding.bottom + 18);
    }
    ctx.font = '9px sans-serif';
    ctx.fillText('时间(分钟)', (W) / 2, H - 8);

    ctx.strokeStyle = '#D4A574';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    targetPoints.forEach((p, i) => {
      const x = xForTime(p.time);
      const y = yForTemp(p.temp);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    const criticalY = yForTemp(targets.criticalTemp);
    ctx.strokeStyle = '#C62828';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(xForTime(17.5), criticalY);
    ctx.lineTo(xForTime(timeMax), criticalY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = '#C62828';
    ctx.textAlign = 'left';
    ctx.fillText(`临界 ${targets.criticalTemp}°C`, xForTime(17.5) + 4, criticalY - 4);

    if (measuredPoints.length > 0) {
      const startTime = measuredPoints[0].timestamp;
      ctx.strokeStyle = '#6B3E26';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      measuredPoints.forEach((p, i) => {
        const elapsedMin = (p.timestamp - startTime) / 60000;
        const x = xForTime(Math.min(elapsedMin, timeMax));
        const y = yForTemp(p.temperature);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      measuredPoints.forEach((p, i) => {
        const elapsedMin = (p.timestamp - startTime) / 60000;
        const x = xForTime(Math.min(elapsedMin, timeMax));
        const y = yForTemp(p.temperature);
        const color = PHASE_COLORS[p.phase];
        ctx.beginPath();
        ctx.arc(x, y, i === measuredPoints.length - 1 ? 5 : 3, 0, Math.PI * 2);
        ctx.fillStyle = i === measuredPoints.length - 1 ? color : '#6B3E26';
        ctx.fill();
        if (i === measuredPoints.length - 1) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    }

    ctx.strokeStyle = '#D7CCC8';
    ctx.lineWidth = 1;
    ctx.strokeRect(padding.left, padding.top, W - padding.left - padding.right, H - padding.top - padding.bottom);
  };

  const this_round_rect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  return (
    <View className={styles.container}>
      <View className={styles.header}>
        <Text className={styles.title}>温度曲线监控</Text>
        <View className={styles.legendRow}>
          <View className={styles.legendItem}>
            <View className={styles.legendLineTarget} />
            <Text className={styles.legendText}>目标曲线</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={styles.legendLineActual} />
            <Text className={styles.legendText}>实测曲线</Text>
          </View>
          <View className={styles.legendItem}>
            <View className={styles.legendCrystal} />
            <Text className={styles.legendText}>结晶窗口</Text>
          </View>
        </View>
      </View>

      <Canvas
        id='tempCurveCanvas'
        type='2d'
        ref={canvasRef}
        style={{
          width: '100%',
          height: `${height * 750 / 686}rpx`
        }}
      />

      {showLegend && (
        <View className={styles.targetsRow}>
          <View className={styles.targetChip} style={{ borderLeftColor: '#FF7D00' }}>
            <Text className={styles.chipLabel}>熔化</Text>
            <Text className={styles.chipValue}>{targets.meltTemp}°C</Text>
          </View>
          <View className={styles.targetChip} style={{ borderLeftColor: '#42A5F5' }}>
            <Text className={styles.chipLabel}>降温</Text>
            <Text className={styles.chipValue}>{targets.coolTemp}°C</Text>
          </View>
          <View className={styles.targetChip} style={{ borderLeftColor: '#66BB6A' }}>
            <Text className={styles.chipLabel}>回温</Text>
            <Text className={styles.chipValue}>{targets.reheatTemp}°C</Text>
          </View>
          <View className={styles.targetChip} style={{ borderLeftColor: '#C62828' }}>
            <Text className={styles.chipLabel}>临界</Text>
            <Text className={styles.chipValue}>{targets.criticalTemp}°C</Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default TempCurveChart;
