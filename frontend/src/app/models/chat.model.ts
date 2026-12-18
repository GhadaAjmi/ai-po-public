export interface ChatMessageDto {
  id?: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent_used?: string;
  metadata?: any;
  created_at?: string;
}

export interface ConversationDto {
  id: number | null;
  messages: ChatMessageDto[];
}

export interface ChatResponse {
  response: string;
  agent_used: string;
  session_id: string;
  metadata: {
    sources?: { kind: string; text: string }[];
  };
}
