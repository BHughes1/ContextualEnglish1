export type UserRole = 'orgAdmin' | 'teacher' | 'student';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  orgId: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  defaultLanguage?: string;
  defaultCountry?: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  classId: string | null;
  createdByUserId: string;
  sourceType: 'text' | 'image';
  sourceText?: string;
  sourceImagePath?: string;
  createdAt: any;
}

export interface StudentSession {
  id: string;
  studentId: string;
  targetLanguage: string;
  targetCountry: string;
  translatedText: string;
}

export interface Explanation {
  id: string;
  explanationText: string;
  metaphors: string[];
  selectedText: string;
  panel: 'original' | 'translated';
}
