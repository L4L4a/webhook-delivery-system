export type DeliveryStatus = 'pending' | 'delivered' | 'failed' | 'retrying';

export interface WebhookEndpoint {
  id: string;
  url: string;
  secret: string;
  createdAt: string;
}

export interface WebhookEvent {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface DeliveryAttempt {
  attemptNumber: number;
  timestamp: string;
  statusCode?: number;
  error?: string;
  success: boolean;
}

export interface WebhookDelivery {
  id: string;
  endpointId: string;
  url: string;
  event: WebhookEvent;
  status: DeliveryStatus;
  attempts: DeliveryAttempt[];
  nextRetryAt?: string;
  createdAt: string;
  completedAt?: string;
}