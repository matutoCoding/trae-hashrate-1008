import type { ChocolateType, EnvironmentParams, TemperingTargets } from './recipe';

export type TemperingPhase = 'melting' | 'cooling' | 'reheating' | 'holding' | 'completed' | 'aborted';

export type CrystalIssueType = 'fast_cooling' | 'insufficient_seeding' | 'overheating' | 'contamination' | 'humidity' | 'unknown';

export interface TempPoint {
  timestamp: number;
  temperature: number;
  phase: TemperingPhase;
  note?: string;
}

export interface CrystalAnalysis {
  vTypeRatio: number;
  ivTypeRatio: number;
  iiiTypeRatio: number;
  otherRatio: number;
  glossScore: number;
  snapScore: number;
  overallScore: number;
  issues: CrystalIssueType[];
  suggestions: string[];
}

export interface TemperingSession {
  id: string;
  recipeId: string;
  recipeName: string;
  chocolateType: ChocolateType;
  cocoaButterContent: number;
  environment: EnvironmentParams;
  targets: TemperingTargets;
  phase: TemperingPhase;
  startTime: number;
  endTime?: number;
  phaseStartTimes: Partial<Record<TemperingPhase, number>>;
  tempPoints: TempPoint[];
  seedAdded: boolean;
  seedAmount?: number;
  seedTime?: number;
  currentTemp?: number;
  lastUpdateTime: number;
  crystalAnalysis?: CrystalAnalysis;
  status: 'success' | 'failed' | 'in_progress' | 'warning';
  notes?: string;
}

export interface PhaseGuide {
  title: string;
  targetTemp: string;
  duration: string;
  description: string;
  actions: string[];
  warnings: string[];
}

export interface PhaseWarning {
  type: 'info' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  action?: string;
}
