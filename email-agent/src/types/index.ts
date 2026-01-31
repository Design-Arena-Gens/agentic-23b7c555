export type EmailCategory = 'inquiry' | 'support' | 'sales' | 'follow-up' | 'spam';

export type EmailTone = 'formal' | 'semi-formal' | 'casual';

export interface EmailMessage {
  id: string;
  threadId: string;
  sender: string;
  senderName: string;
  subject: string;
  body: string;
  receivedAt: string;
  tone?: EmailTone;
  status: 'unread' | 'read' | 'archived';
  category?: EmailCategory;
  requiresHuman?: boolean;
  lastUpdatedAt: string;
}

export interface EmailDraft {
  subject: string;
  body: string;
  tone: EmailTone;
  confidence: number;
  clarificationNeeded?: boolean;
}

export interface EmailActionLog {
  id: string;
  emailId: string;
  type:
    | 'read'
    | 'classification'
    | 'reply-sent'
    | 'clarification-requested'
    | 'archived'
    | 'follow-up-scheduled'
    | 'note-added';
  detail: string;
  timestamp: string;
  followUpScheduled?: boolean;
}

export interface FollowUpTask {
  id: string;
  emailId: string;
  runAt: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  note: string;
}

export interface MemoryEntry {
  id: string;
  key: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  emailId: string;
  title: string;
  start: string;
  end: string;
  attendees: string[];
  status: 'tentative' | 'confirmed' | 'cancelled';
}

export interface AgentRunResult {
  handledEmails: ProcessedEmail[];
  followUps: FollowUpTask[];
  logs: EmailActionLog[];
}

export interface ProcessedEmail {
  email: EmailMessage;
  action: 'replied' | 'clarified' | 'archived' | 'scheduled-follow-up' | 'skipped';
  draft?: EmailDraft;
  notes?: string;
}

