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

export interface Battalion {
  id: string;
  name: string;
  isDeleted?: boolean;
}

export interface Company {
  id: string;
  battalionId: string;
  name: string;
  averageScore: number;
  completionRate: number;
  rank: number;
  fillingsCount: number;
  successRate: number;
  isDeleted?: boolean;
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
  machzor?: number;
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

export interface NavigationEvent {
  id: string;
  status: 'setup' | 'active' | 'finished';
  name?: string;
  routes: NavigationRoute[];
  waypointIds: string[];
  questionIds: string[];
  createdAt: any;
  finishedAt?: any;
}

export interface NavigationRoute {
  id: string;
  color: string;
  colorLabel: string;
  waypointIds: string[];
}

export interface NavigationWaypoint {
  id: string;
  eventId: string;
  number: number;
  password: string;
}

export interface NavigationQuestion {
  id: string;
  eventId: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
}

export interface NavigationGroup {
  id: string;
  eventId: string;
  groupNumber: number;
  representativeName: string;
  battalionId?: string;
  companyId: string;
  companyName: string;
  routeId: string;
  routeName: string;
  routeColor: string;
  status: 'waiting' | 'running' | 'finished';
  startTime?: any;
  endTime?: any;
  elapsedSeconds?: number;
  currentWaypointIndex: number;
  answers: {
    waypointId: string;
    questionId: string;
    selectedOptionIndex: number;
    isCorrect: boolean;
  }[];
  correctAnswers: number;
  totalQuestions: number;
  scorePercent: number;
}

export interface NavigationResult {
  id: string;
  eventId: string;
  companyResults: {
    battalionId?: string;
    battalionName?: string;
    companyId: string;
    companyName: string;
    avgTimeSeconds: number;
    avgScorePercent: number;
    groupCount: number;
    finishedGroups: number;
  }[];
  calculatedAt: any;
}
