export type UserRole = 'orgAdmin' | 'teacher' | 'student';

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: UserRole;
  orgId: string;
  preferredLanguage?: string;
  preferredCountry?: string;
}

export interface Assignment {
  id: string;
  orgId: string;
  title: string;
  description: string;
  createdByUserId: string;
  sourceType: 'text' | 'image';
  sourceText?: string;
  sourceImagePath?: string;
  createdAt: number; // Timestamp
}

export interface StudentSession {
  id: string;
  orgId: string;
  assignmentId: string;
  studentId: string;
  targetLanguage: string;
  targetCountry: string;
  translatedText: string;
  createdAt: number;
  lastViewedAt: number;
}

export interface Explanation {
  id: string;
  orgId: string;
  assignmentId: string;
  sessionId: string;
  studentId: string;
  panel: 'original' | 'translated';
  selectedText: string;
  explanationText: string;
  metaphors: string[];
  targetLanguage: string;
  targetCountry: string;
  refreshCount: number;
  createdAt: number;
}
