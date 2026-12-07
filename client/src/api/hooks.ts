import type {
  Achievement,
  Assessment,
  AssessmentItem,
  Career,
  Grade,
  GradeSemester,
  Recommendation,
  ReviewQueue,
  RecommendationDetail,
  Student,
  Subject,
  TalentMapping,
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

export const useAssessmentItems = () =>
  useQuery({ queryKey: ['assessment-items'], queryFn: () => api<AssessmentItem[]>('/assessment-items'), staleTime: Infinity });

/** Teacher views of one student. Keys share the ['student', id] prefix so one invalidation refreshes them all. */
export const useStudent = (id: number) =>
  useQuery({ queryKey: ['student', id], queryFn: () => api<Student>(`/teacher/students/${id}`) });
export const useStudentAssessments = (id: number) =>
  useQuery({ queryKey: ['student', id, 'assessments'], queryFn: () => api<Assessment[]>(`/teacher/students/${id}/assessments`) });
export const useStudentMappings = (id: number) =>
  useQuery({ queryKey: ['student', id, 'mappings'], queryFn: () => api<TalentMapping[]>(`/teacher/students/${id}/talent-mappings`) });

export const useStudentGrades = (id: number) =>
  useQuery({ queryKey: ['student', id, 'grades'], queryFn: () => api<Grade[]>(`/teacher/students/${id}/grades`) });
export const useStudentSemesters = (id: number) =>
  useQuery({ queryKey: ['student', id, 'grades', 'semesters'], queryFn: () => api<GradeSemester[]>(`/teacher/students/${id}/grades/semesters`) });
export const useStudentAchievements = (id: number) =>
  useQuery({ queryKey: ['student', id, 'achievements'], queryFn: () => api<Achievement[]>(`/teacher/students/${id}/achievements`) });

/** Everything waiting for verification. */
export const useReviews = () => useQuery({ queryKey: ['reviews'], queryFn: () => api<ReviewQueue>('/teacher/reviews') });

export const useMyAssessments = () => useQuery({ queryKey: ['me', 'assessments'], queryFn: () => api<Assessment[]>('/me/assessments') });
export const useMyMappings = () => useQuery({ queryKey: ['me', 'mappings'], queryFn: () => api<TalentMapping[]>('/me/talent-mappings') });

export const useProfile = () => useQuery({ queryKey: ['me', 'profile'], queryFn: () => api<Student>('/me/profile') });
export const useGrades = () => useQuery({ queryKey: ['me', 'grades'], queryFn: () => api<Grade[]>('/me/grades') });
export const useMySemesters = () =>
  useQuery({ queryKey: ['me', 'grades', 'semesters'], queryFn: () => api<GradeSemester[]>('/me/grades/semesters') });
export const useMyAchievements = () => useQuery({ queryKey: ['me', 'achievements'], queryFn: () => api<Achievement[]>('/me/achievements') });
export const useRecommendations = () =>
  useQuery({ queryKey: ['me', 'recommendations'], queryFn: () => api<Recommendation[]>('/me/recommendations') });
export const useRecommendation = (id: number) =>
  useQuery({ queryKey: ['me', 'recommendations', id], queryFn: () => api<RecommendationDetail>(`/me/recommendations/${id}`) });

/** Staff list endpoint, e.g. "/admin/subjects" or "/teacher/students". Cached under ['list', path]. */
export const useList = <T,>(path: string) =>
  useQuery({ queryKey: ['list', path], queryFn: () => api<T[]>(path) });
