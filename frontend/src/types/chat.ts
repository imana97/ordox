export interface AgentPlan {
  summary: string;
  steps: string[];
  questions?: string[];
}

export interface AgentAction {
  id: string;
  tool: string;
  params: Record<string, any>;
  description: string;
  status?: 'pending' | 'executing' | 'completed' | 'error';
  error?: string;
}

export type ToolStatus = 'pending' | 'queued' | 'approved' | 'denied' | 'executed' | 'failed' | 'cancelled';

export interface ToolInfo {
  id?: string; // Original tool_call ID from Claude's API for matching results
  name: string;
  params: Record<string, any>;
  status: ToolStatus;
  result?: any;
  error?: string;
}

export type MessageType = 'text' | 'tool_call' | 'tool_denied';

export interface ChatMessage {
  id: string;  // Changed from _id to id for consistency with Parse
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: Date;
  
  // Message type
  type: MessageType;
  
  // Tool info (for tool_call and tool_denied types)
  tool?: ToolInfo;
  
  // Images (for user messages with vision support)
  images?: Array<{ url: string; name: string; type: string; size: number; width?: number; height?: number }>;
  
  // Legacy agent-specific fields (kept for backward compatibility)
  plan?: AgentPlan;
  actions?: AgentAction[];
  toolCalls?: any[];
}

