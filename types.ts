export enum GradeLevel {
  Elementary = "Elementary School",
  Middle = "Middle School",
  High = "High School",
  College = "College/University"
}

export interface PracticeProblem {
  question: string;
  answer: string;
}

export interface FlashcardData {
  front: string;
  back: string;
}

export interface LearningPack {
  topic: string;
  simpleExplanation: string;
  shortSummary: string;
  practiceProblems: PracticeProblem[];
  flashcard: FlashcardData;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isStreaming?: boolean;
}