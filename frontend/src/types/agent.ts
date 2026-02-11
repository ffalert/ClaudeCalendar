export type AgentStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type TriggerType = 'manual' | 'scheduled' | 'voice' | 'event';

export interface AgentDefinition {
  id: string;
  name: string;
  slug: string;
  description?: string;
  isActive: boolean;
  defaultSchedule?: string;
  config: Record<string, unknown>;
}

export interface AgentRun {
  id: string;
  agentDefinitionId: string;
  status: AgentStatus;
  triggerType: TriggerType;
  sessionId?: string;
  startedAt?: string;
  completedAt?: string;
  errorMessage?: string;
  tokensUsed: number;
  costUsd: number;
}

export interface AgentLog {
  id: string;
  agentRunId: string;
  level: string;
  message: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
