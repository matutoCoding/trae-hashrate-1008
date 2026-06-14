import type { ChocolateType, TemperingTargets, EnvironmentParams } from './recipe';
import type { TemperingPhase, TempPoint, CrystalAnalysis, CrystalIssueType } from './tempering';

export type CaseQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'failed';
export type BloomRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface ProductQuality {
  gloss: number;
  snap: number;
  texture: number;
  color: number;
  moldRelease: number;
  bloomDays?: number;
  photos?: string[];
}

export interface BloomPrediction {
  riskLevel: BloomRiskLevel;
  probability: number;
  estimatedDays: number;
  storageTemp: number;
  humidity: number;
  factors: string[];
  recommendations: string[];
}

export interface FailureCase {
  id: string;
  sessionId: string;
  recipeId: string;
  recipeName: string;
  chocolateType: ChocolateType;
  cocoaButterContent: number;
  environment: EnvironmentParams;
  targets: TemperingTargets;
  phaseTimeline: {
    phase: TemperingPhase;
    startTime: number;
    endTime: number;
    startTemp: number;
    endTemp: number;
  }[];
  tempTrajectory: TempPoint[];
  seedInfo?: {
    added: boolean;
    amount?: number;
    timing?: string;
  };
  quality: CaseQuality;
  qualityScores: ProductQuality;
  crystalAnalysis?: CrystalAnalysis;
  issueTypes: CrystalIssueType[];
  rootCause: string;
  rootCauseConfidence: number;
  symptoms: string[];
  correctiveActions: string[];
  preventativeMeasures: string[];
  bloomPrediction?: BloomPrediction;
  operatorName?: string;
  batchSize?: number;
  notes?: string;
  createdAt: number;
}

export interface SuccessParam {
  chocolateType: ChocolateType;
  cocoaButterRange: [number, number];
  meltTemp: [number, number];
  coolTemp: [number, number];
  reheatTemp: [number, number];
  avgCoolRate: number;
  avgReheatRate: number;
  seedRatio: number;
  envTempRange: [number, number];
  envHumidityRange: [number, number];
  avgVTypeRatio: number;
  successRate: number;
  sampleCount: number;
}
