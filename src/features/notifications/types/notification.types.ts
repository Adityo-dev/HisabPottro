export type NotificationCategory =
  | 'low_stock'
  | 'expiry'
  | 'due_reminder'
  | 'activity';

export type NotificationFilterTab = 'all' | NotificationCategory;

export type NotificationSeverity = 'negative' | 'warning' | 'positive' | 'neutral';

export interface AppNotificationItem {
  readonly id: string;
  readonly category: NotificationCategory;
  readonly badgeLabel: string;
  readonly title: string;
  readonly description: string;
  readonly severity: NotificationSeverity;
  readonly amountPaisa: number | null;
  readonly routeKind: 'inventory' | 'customer' | 'payments';
  readonly entityId: string;
  readonly timestamp: string;
}
