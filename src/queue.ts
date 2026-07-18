import { v4 as uuidv4 } from 'uuid';
import { WebhookDelivery, WebhookEndpoint, WebhookEvent } from './types';
import { deliverWebhook, shouldRetry } from './delivery';

// in-memory store — good enough for this project
const endpoints = new Map<string, WebhookEndpoint>();
const deliveries = new Map<string, WebhookDelivery>();

export function registerEndpoint(url: string): WebhookEndpoint {
  const endpoint: WebhookEndpoint = {
    id: uuidv4(),
    url,
    secret: process.env.WEBHOOK_SECRET || 'secret',
    createdAt: new Date().toISOString(),
  };
  endpoints.set(endpoint.id, endpoint);
  console.log(`endpoint registered: ${url}`);
  return endpoint;
}

export function getEndpoints(): WebhookEndpoint[] {
  return Array.from(endpoints.values());
}

export function getDeliveries(): WebhookDelivery[] {
  return Array.from(deliveries.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getDelivery(id: string): WebhookDelivery | undefined {
  return deliveries.get(id);
}

// trigger an event — creates a delivery for every registered endpoint
export async function triggerEvent(type: string, payload: Record<string, unknown>): Promise<WebhookDelivery[]> {
  const event: WebhookEvent = {
    id: uuidv4(),
    type,
    payload,
    createdAt: new Date().toISOString(),
  };

  const results: WebhookDelivery[] = [];

  for (const endpoint of endpoints.values()) {
    const delivery: WebhookDelivery = {
      id: uuidv4(),
      endpointId: endpoint.id,
      url: endpoint.url,
      event,
      status: 'pending',
      attempts: [],
      createdAt: new Date().toISOString(),
    };

    deliveries.set(delivery.id, delivery);
    
    // deliver async so we don't block the API response
    deliverWebhook(delivery).then(updated => {
      deliveries.set(updated.id, updated);
      scheduleRetry(updated.id);
    });

    results.push(delivery);
  }

  return results;
}

// keep checking for deliveries that need to be retried
function scheduleRetry(deliveryId: string): void {
  const delivery = deliveries.get(deliveryId);
  if (!delivery || delivery.status !== 'retrying') return;

  const delay = new Date(delivery.nextRetryAt!).getTime() - Date.now();

  setTimeout(async () => {
    const current = deliveries.get(deliveryId);
    if (!current || !shouldRetry(current)) return;

    console.log(`retrying delivery ${deliveryId}`);
    const updated = await deliverWebhook(current);
    deliveries.set(updated.id, updated);
    scheduleRetry(updated.id);
  }, Math.max(delay, 0));
}