import crypto from 'crypto';
import axios from 'axios';
import { WebhookDelivery, DeliveryAttempt } from './types';

const MAX_RETRIES = parseInt(process.env.MAX_RETRIES || '5');

// sign the payload so receivers can verify it came from us
export function signPayload(payload: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
}

// exponential backoff — 1s, 2s, 4s, 8s, 16s
function getRetryDelay(attemptNumber: number): number {
  return Math.pow(2, attemptNumber) * 1000;
}

export async function deliverWebhook(delivery: WebhookDelivery): Promise<WebhookDelivery> {
  const attemptNumber = delivery.attempts.length + 1;
  const payload = JSON.stringify(delivery.event);
  const signature = signPayload(payload, process.env.WEBHOOK_SECRET || 'secret');

  const attempt: DeliveryAttempt = {
    attemptNumber,
    timestamp: new Date().toISOString(),
    success: false,
  };

  try {
    const response = await axios.post(delivery.url, delivery.event, {
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': `sha256=${signature}`,
        'X-Webhook-ID': delivery.id,
        'X-Webhook-Attempt': attemptNumber,
      },
      timeout: 5000, // 5 second timeout per attempt
    });

    attempt.statusCode = response.status;
    attempt.success = response.status >= 200 && response.status < 300;

  } catch (err: any) {
    attempt.statusCode = err.response?.status;
    attempt.error = err.message;
    attempt.success = false;
  }

  delivery.attempts.push(attempt);

  if (attempt.success) {
    delivery.status = 'delivered';
    delivery.completedAt = new Date().toISOString();
    console.log(`delivery ${delivery.id} succeeded on attempt ${attemptNumber}`);
  } else if (attemptNumber >= MAX_RETRIES) {
    delivery.status = 'failed';
    delivery.completedAt = new Date().toISOString();
    console.log(`delivery ${delivery.id} failed after ${attemptNumber} attempts`);
  } else {
    delivery.status = 'retrying';
    const delay = getRetryDelay(attemptNumber);
    delivery.nextRetryAt = new Date(Date.now() + delay).toISOString();
    console.log(`delivery ${delivery.id} failed attempt ${attemptNumber}, retrying in ${delay}ms`);
  }

  return delivery;
}

export function shouldRetry(delivery: WebhookDelivery): boolean {
  return delivery.status === 'retrying' &&
    delivery.nextRetryAt !== undefined &&
    new Date(delivery.nextRetryAt) <= new Date();
}