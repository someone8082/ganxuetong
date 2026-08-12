import { Injectable } from '@nestjs/common';

export type InsightRange = 'week' | 'month' | 'all';

export interface StudyState {
  completedTaskIds: string[];
  chapterProgress: Record<string, number>;
  reviewDates: Record<string, number>;
  practice: { attempted: number; correct: number; minutes: number };
}

const initialState = (): StudyState => ({
  completedTaskIds: ['learn-set'],
  chapterProgress: { '1': 72, '2': 45, '3': 20, '16': 58, '17': 34 },
  reviewDates: {
    '2026-08-10': 1,
    '2026-08-11': 1,
    '2026-08-13': 1,
    '2026-08-16': 1,
    '2026-08-20': 1,
  },
  practice: { attempted: 18, correct: 13, minutes: 252 },
});

@Injectable()
export class StudyService {
  private state = initialState();

  getState(): StudyState {
    return structuredClone(this.state);
  }

  patchState(patch: Partial<StudyState>): StudyState {
    this.state = {
      ...this.state,
      ...patch,
      chapterProgress: { ...this.state.chapterProgress, ...(patch.chapterProgress ?? {}) },
      reviewDates: { ...this.state.reviewDates, ...(patch.reviewDates ?? {}) },
      practice: { ...this.state.practice, ...(patch.practice ?? {}) },
    };
    return this.getState();
  }

  insights(range: InsightRange) {
    const factor = range === 'week' ? 1 : range === 'month' ? 3.4 : 9.2;
    const attempted = Math.round(this.state.practice.attempted * factor);
    const correct = Math.round(this.state.practice.correct * factor);
    const minutes = Math.round(this.state.practice.minutes * factor);
    return {
      range,
      completionRate: range === 'week' ? 86 : range === 'month' ? 81 : 78,
      accuracy: attempted ? Math.round((correct / attempted) * 100) : 0,
      pendingWrong: range === 'week' ? 23 : range === 'month' ? 31 : 68,
      minutes,
      attempted,
      correct,
    };
  }
}
