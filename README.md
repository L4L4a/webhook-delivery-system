<div align="center">

<img src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Bell.png" alt="Bell" width="80" />

# Webhook Delivery System

**Reliable webhook delivery engine with HMAC signing, exponential backoff retries, and per-delivery attempt logging.**

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)

</div>

---

## What is this?

A production-style webhook delivery system — the same pattern Stripe, GitHub, and Shopify use to reliably deliver events to customer endpoints.

When an event is triggered, the system fans it out to all registered endpoints, signs each payload with HMAC-SHA256, and automatically retries failed deliveries with exponential backoff. Every attempt is logged so you can debug exactly what happened.

---

## Features

- 📨 **Event fanout** — one event delivered to all registered endpoints
- 🔐 **HMAC-SHA256 signing** — every payload signed, receivers can verify authenticity
- 🔄 **Exponential backoff retries** — 1s, 2s, 4s, 8s, 16s between attempts
- 📋 **Per-delivery attempt logs** — full history of every attempt with status codes
- ⚡ **Async delivery** — API responds immediately, delivery happens in background
- 🔍 **Delivery status tracking** — `pending → delivered / retrying / failed`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | TypeScript |
| Server | Node.js, Express |
| HTTP Client | Axios |
| Signing | HMAC-SHA256 (crypto) |
| Storage | In-memory |

---

## Architecture

```
POST /events
      │
      ▼
Fan out to all endpoints
      │
      ▼
Sign payload with HMAC-SHA256
      │
      ▼
POST to endpoint URL
      │
   ┌──┴──┐
   │     │
Success  Fail
   │     │
Delivered  Schedule retry
           (exponential backoff)
```

On every delivery:
1. Payload signed with `sha256=<hmac>` header
2. Attempt logged with timestamp and status code
3. On failure — retry scheduled with increasing delay
4. After max retries — marked as `failed`

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/endpoints` | Register a webhook URL |
| GET | `/endpoints` | List all registered endpoints |
| POST | `/events` | Trigger an event |
| GET | `/deliveries` | List all deliveries |
| GET | `/deliveries/:id` | Get delivery with attempt logs |

---

## Getting Started

```bash
git clone https://github.com/L4L4a/webhook-delivery-system.git
cd webhook-delivery-system
npm install
```

Create a `.env` file:
```env
PORT=3001
WEBHOOK_SECRET=your_secret_key
MAX_RETRIES=5
```

```bash
npm run dev
```

**Register an endpoint:**
```bash
curl -X POST http://localhost:3001/endpoints \
  -H "Content-Type: application/json" \
  -d '{"url": "https://webhook.site/your-url"}'
```

**Trigger an event:**
```bash
curl -X POST http://localhost:3001/events \
  -H "Content-Type: application/json" \
  -d '{"type": "payment.success", "payload": {"userId": "user-123", "amount": 99.99}}'
```

---

<div align="center">

Built by [Elvis Kenneth](https://github.com/L4L4a)

</div>