import { create } from 'zustand';
import type {
  TemperingSession,
  TemperingPhase,
  TempPoint,
  CrystalAnalysis
} from '@/types/tempering';
import type { Recipe } from '@/types/recipe';
import {
  calculateCrystalAnalysis,
  analyzePhaseWarnings,
  getPhaseGuide,
  checkCrystallizationWindow
} from '@/utils/temperingCalc';

interface TemperingState {
  sessions: TemperingSession[];
  currentSessionId: string | null;
  startSession: (recipe: Recipe) => string;
  getCurrentSession: () => TemperingSession | null;
  recordTemp: (temperature: number, note?: string) => void;
  advancePhase: () => void;
  setPhase: (phase: TemperingPhase) => void;
  addSeed: (amount: number) => void;
  completeSession: (status: 'success' | 'failed') => CrystalAnalysis | null;
  abortSession: (reason: string) => void;
  loadSessions: () => void;
  getElapsedMinutes: () => number;
}

function createSession(recipe: Recipe): TemperingSession {
  const now = Date.now();
  return {
    id: 's' + now.toString(36),
    recipeId: recipe.id,
    recipeName: recipe.name,
    chocolateType: recipe.chocolateType,
    cocoaButterContent: recipe.cocoaButterContent,
    environment: recipe.environment || { temperature: 20, humidity: 55 },
    targets: recipe.targets!,
    phase: 'melting',
    startTime: now,
    phaseStartTimes: { melting: now },
    tempPoints: [],
    seedAdded: false,
    currentTemp: 25,
    lastUpdateTime: now,
    status: 'in_progress'
  };
}

export const useTemperingStore = create<TemperingState>((set, get) => ({
  sessions: [],
  currentSessionId: null,

  startSession: (recipe) => {
    const session = createSession(recipe);
    set(s => ({
      sessions: [session, ...s.sessions],
      currentSessionId: session.id
    }));
    console.log('[TemperingStore] startSession:', session.id, recipe.name);
    return session.id;
  },

  getCurrentSession: () => {
    const { sessions, currentSessionId } = get();
    return sessions.find(s => s.id === currentSessionId) || null;
  },

  recordTemp: (temperature, note) => {
    const session = get().getCurrentSession();
    if (!session) return;
    const point: TempPoint = {
      timestamp: Date.now(),
      temperature,
      phase: session.phase,
      note
    };
    set(s => ({
      sessions: s.sessions.map(sess =>
        sess.id === session.id
          ? {
              ...sess,
              tempPoints: [...sess.tempPoints, point],
              currentTemp: temperature,
              lastUpdateTime: Date.now()
            }
          : sess
      )
    }));
    const warnings = analyzePhaseWarnings(
      session.phase,
      temperature,
      [...session.tempPoints, point],
      session.targets,
      session.seedAdded
    );
    if (warnings.some(w => w.type === 'critical')) {
      console.error('[TemperingStore] CRITICAL warning detected:', warnings.filter(w => w.type === 'critical'));
    }
  },

  advancePhase: () => {
    const session = get().getCurrentSession();
    if (!session) return;
    const phases: TemperingPhase[] = ['melting', 'cooling', 'reheating', 'holding', 'completed'];
    const idx = phases.indexOf(session.phase);
    if (idx < 0 || idx >= phases.length - 1) return;
    const nextPhase = phases[idx + 1];
    set(s => ({
      sessions: s.sessions.map(sess =>
        sess.id === session.id
          ? {
              ...sess,
              phase: nextPhase,
              phaseStartTimes: {
                ...sess.phaseStartTimes,
                [nextPhase]: Date.now()
              },
              lastUpdateTime: Date.now()
            }
          : sess
      )
    }));
    console.log('[TemperingStore] advancePhase:', session.phase, '->', nextPhase);
  },

  setPhase: (phase) => {
    const session = get().getCurrentSession();
    if (!session) return;
    set(s => ({
      sessions: s.sessions.map(sess =>
        sess.id === session.id
          ? {
              ...sess,
              phase,
              phaseStartTimes: {
                ...sess.phaseStartTimes,
                [phase]: Date.now()
              },
              lastUpdateTime: Date.now()
            }
          : sess
      )
    }));
  },

  addSeed: (amount) => {
    const session = get().getCurrentSession();
    if (!session) return;
    set(s => ({
      sessions: s.sessions.map(sess =>
        sess.id === session.id
          ? {
              ...sess,
              seedAdded: true,
              seedAmount: amount,
              seedTime: Date.now(),
              lastUpdateTime: Date.now()
            }
          : sess
      )
    }));
    console.log('[TemperingStore] addSeed:', amount + '%');
  },

  completeSession: (status) => {
    const session = get().getCurrentSession();
    if (!session) return null;
    const analysis = calculateCrystalAnalysis(
      session.tempPoints,
      session.targets,
      session.environment,
      session.seedAdded,
      session.seedAmount
    );
    set(s => ({
      sessions: s.sessions.map(sess =>
        sess.id === session.id
          ? {
              ...sess,
              phase: 'completed',
              status,
              endTime: Date.now(),
              crystalAnalysis: analysis,
              lastUpdateTime: Date.now()
            }
          : sess
      )
    }));
    console.log('[TemperingStore] completeSession:', status, 'score:', analysis.overallScore);
    return analysis;
  },

  abortSession: (reason) => {
    const session = get().getCurrentSession();
    if (!session) return;
    set(s => ({
      sessions: s.sessions.map(sess =>
        sess.id === session.id
          ? {
              ...sess,
              phase: 'aborted',
              status: 'failed',
              endTime: Date.now(),
              notes: reason,
              lastUpdateTime: Date.now()
            }
          : sess
      )
    }));
    console.log('[TemperingStore] abortSession:', reason);
  },

  loadSessions: () => {
    // Mock load from mockCases tempTrajectory to sessions
  },

  getElapsedMinutes: () => {
    const session = get().getCurrentSession();
    if (!session) return 0;
    return (Date.now() - session.startTime) / 60000;
  }
}));
