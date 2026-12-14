export type PageRoute = 'home' | 'courses' | 'contact' | 'privacy';

export type CourseLevel = 'Dasar' | 'Intermediate' | 'Lanjutan';

export interface CourseItem {
  id: string;
  title: string;
  description: string;
  level: CourseLevel;
  lessonsCount: number;
  duration: string;
  enrolledCount: number;
}
