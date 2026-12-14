export type ThemeMode = 'light' | 'dark';

export interface OfficeProfile {
  divisionZone: string;
  department: string;
  place: string;
  signatory: string;
  filePrefix: string;
}

export interface DailyUsageState {
  date: string; // Local calendar YYYY-MM-DD
  used: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  attachmentName?: string;
  attachmentText?: string;
  attachmentPages?: number;
  attachmentTrimmed?: boolean;
  updatedAt: string;
}

export type DrafterTemplate =
  | 'Office Note (Green Sheet)'
  | 'Memorandum / Show Cause'
  | 'Leave Sanction Order'
  | 'Forwarding Letter'
  | 'Transfer / Relieving Order'
  | 'RTI Reply Draft';

export type DrafterTone = 'Routine' | 'Urgent' | 'Strict';

export type DrafterLanguage =
  | 'English'
  | 'Official Rajbhasha Hindi'
  | 'Bilingual Side-by-Side';

export interface SavedDraft {
  id: string;
  title: string;
  template: DrafterTemplate;
  subject: string;
  language: DrafterLanguage;
  content: string;
  englishContent?: string;
  hindiContent?: string;
  createdAt: string;
}

export interface DrafterPrefill {
  template: DrafterTemplate;
  subject: string;
  recipient?: string;
  keyPoints: string;
  tone?: DrafterTone;
  language?: DrafterLanguage;
  fileNo?: string;
}

export interface ChatPrefill {
  title: string;
  initialPrompt?: string;
  contextMessage?: string;
  attachmentName?: string;
  attachmentText?: string;
}

export interface CircularSummaryResult {
  circularTitle: string;
  actionsAndDeadlines: string[];
  keyRulesAndFigures: string[];
  putUpReply: string;
  wasTrimmed?: boolean;
}
