export interface Question {
  id: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
}

export interface Test {
  id: string; // Same as limudiyaId
  limudiyaId: string;
  title: string;
  description: string;
  timeLimit: number; // in minutes
  releaseDate: string; // YYYY-MM-DD
  isPublished: boolean;
  questions: Question[];
}

export interface Story {
  id: string;
  title: string;
  reference: string;
  text: string;
  summary: string;
  glossary: { word: string; meaning: string }[];
  background: string;
  timeline: string;
  interpretation: string;
  mapLocation: { lat: number; lng: number; name: string };
  audioUrl?: string;
  isCompleted?: boolean;
}

export interface Limudiyit {
  id: string;
  title: string;
  description: string;
  isLocked: boolean;
  showDate?: string;
  unlockDate?: string;
  order?: number;
  stories: Story[];
}

export interface Company {
  id: string;
  name: string;
  averageScore: number;
  completionRate: number;
  rank: number;
  fillingsCount: number;
  successRate: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  time: string;
  companyId: string;
  companyName?: string;
}

export interface TestSubmission {
  id?: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  companyId?: string;
  companyName?: string;
  testId: string;
  limudiyaId: string;
  score: number;
  timeTaken: number; // in seconds
  answers: {
    questionId: string;
    selectedOptionIndex: number;
    isCorrect: boolean;
  }[];
  timestamp: any; // Firestore Timestamp
}
