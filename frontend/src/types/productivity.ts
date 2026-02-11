export interface Goal {
  id: string;
  title: string;
  description?: string;
  targetDate?: string;
  status: 'active' | 'completed' | 'paused';
  progress: number;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkdayBlock {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  type: 'focus' | 'meeting' | 'break' | 'task';
  completed: boolean;
}

export interface WorkdayPlan {
  id: string;
  planDate: string;
  blocks: WorkdayBlock[];
  notes?: string;
  agentRunId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MealPlan {
  id: string;
  weekStart: string;
  meals: Record<string, MealEntry[]>;
  groceryList: GroceryItem[];
  agentRunId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MealEntry {
  name: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  notes?: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity?: string;
  category?: string;
  checked: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  source: string;
  sourceId?: string;
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface ScheduledJob {
  id: string;
  name: string;
  agentDefinitionId?: string;
  cronExpression: string;
  description?: string;
  isActive: boolean;
  lastRunAt?: string;
  nextRunAt?: string;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ApiUsageEntry {
  id: string;
  agentRunId?: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  recordedAt: string;
}

export interface CostSummary {
  totalCost: number;
  totalTokens: number;
  entries: ApiUsageEntry[];
  byModel: Record<string, { cost: number; tokens: number }>;
  byDay: { date: string; cost: number }[];
}
