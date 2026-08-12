import { logger } from '@lark-apaas/client-toolkit/logger';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';

export type InsightRange = 'week' | 'month' | 'all';

export interface StudyState {
  completedTaskIds: string[];
  chapterProgress: Record<string, number>;
  reviewDates: Record<string, number>;
  practice: { attempted: number; correct: number; minutes: number };
}

export interface InsightSummary {
  range: InsightRange;
  completionRate: number;
  accuracy: number;
  pendingWrong: number;
  minutes: number;
  attempted: number;
  correct: number;
}

export async function getStudyState(): Promise<StudyState> {
  const response = await axiosForBackend({ url: '/api/study/state', method: 'GET' });
  return response.data;
}

export async function saveStudyState(patch: Partial<StudyState>): Promise<StudyState> {
  const response = await axiosForBackend({ url: '/api/study/state', method: 'PATCH', data: patch });
  return response.data;
}

export async function getInsights(range: InsightRange): Promise<InsightSummary> {
  const response = await axiosForBackend({ url: `/api/study/insights/${range}`, method: 'GET' });
  return response.data;
}


// Add more API functions here, use axios instance (`axiosForBackend`) to make requests.
// 
// 使用示例：
// export async function getUserData(userId: string) {
//   try {
//     const response = await axiosForBackend({
//       url: `/api/users/${userId}`,
//       method: 'GET'
//     });
//     return response.data;
//   } catch (error) {
//     logger.error('获取用户数据失败', error);
//     throw error;
//   }
// }
