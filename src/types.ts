export type Difficulty = "Easy" | "Medium" | "Hard";
export type DataType = "quiz" | "explanation" | "discussion" | "doubt_solve";
export type Language = "English" | "Bangla";

export interface QuizQuestion {
  q: string;
  options: string[];
  answer_index: number;
  logic: string;
}

export interface ExplanationStep {
  q: string;
  logic: string;
}

export interface DiscussionPoint {
  title: string;
  content: string;
  logic: string;
}

export interface TutorResponse {
  topic: string;
  difficulty: Difficulty;
  data_type: DataType;
  content: QuizQuestion[] | ExplanationStep[] | DiscussionPoint[];
}

export interface Subject {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  theme: 'light' | 'dark';
  language: Language;
}

export interface QuizResult {
  id?: string;
  userId: string;
  subject: string;
  topic: string;
  score: number;
  total: number;
  timestamp: any;
}
