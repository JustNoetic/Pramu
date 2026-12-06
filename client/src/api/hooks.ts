import type {
  Career,
  Grade,
  Recommendation,
  RecommendationDetail,
  Student,
  Subject,
  User,
} from '@panca-talent/shared';
import { useQuery } from '@tanstack/react-query';
import { api, ApiRequestError } from './client';

const catalog = { staleTime: 5 * 60_000 };

/** Current user, or null when not logged in. */
export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await api<User>('/auth/me');
      } catch (e) {
        if (e instanceof ApiRequestError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: Infinity,
  });

export const useSubjects = () => useQuery({ queryKey: ['subjects'], queryFn: () => api<Subject[]>('/subjects'), ...catalog });
export const useCareers = () => useQuery({ queryKey: ['careers'], queryFn: () => api<Career[]>('/careers'), ...catalog });

export const useProfile = () => useQuery({ queryKey: ['me', 'profile'], queryFn: () => api<Student>('/me/profile') });
export const useGrades = () => useQuery({ queryKey: ['me', 'grades'], queryFn: () => api<Grade[]>('/me/grades') });
export const useRecommendations = () =>
  useQuery({ queryKey: ['me', 'recommendations'], queryFn: () => api<Recommendation[]>('/me/recommendations') });
export const useRecommendation = (id: number) =>
  useQuery({ queryKey: ['me', 'recommendations', id], queryFn: () => api<RecommendationDetail>(`/me/recommendations/${id}`) });

/** Staff list endpoint, e.g. "/admin/subjects" or "/teacher/students". Cached under ['list', path]. */
export const useList = <T,>(path: string) =>
  useQuery({ queryKey: ['list', path], queryFn: () => api<T[]>(path) });
