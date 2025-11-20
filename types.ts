export enum GradeLevel {
  Year1 = "Year 1",
  Year2 = "Year 2",
  Year3 = "Year 3",
  Year4 = "Year 4",
  Year5 = "Year 5",
  Year6 = "Year 6",
  Year7 = "Year 7",
  Year8 = "Year 8",
  Year9 = "Year 9"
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