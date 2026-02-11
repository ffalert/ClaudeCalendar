export type ConditionType = 'price' | 'weather' | 'calendar' | 'custom';
export type NotificationChannel = 'screen' | 'discord' | 'imessage';

export interface AlertRule {
  id: string;
  name: string;
  description?: string;
  conditionType: ConditionType;
  conditionConfig: Record<string, unknown>;
  notificationChannels: NotificationChannel[];
  isActive: boolean;
  cooldownMinutes: number;
  lastTriggeredAt?: string;
}

export interface AlertHistory {
  id: string;
  alertRuleId: string;
  triggeredAt: string;
  conditionSnapshot?: Record<string, unknown>;
  notificationSent: boolean;
}
