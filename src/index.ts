import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  registerEndpoint,
  getEndpoints,
  triggerEvent,
  getDeliveries,
  getDelivery,
} from './queue';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// register a new webhook endpoint
app.post('/endpoints', (req, res) => {
  const { url } = req.body;
  if (!url) {
    res.status(400).json({ error: 'url is required' });
    return;
  }
  const endpoint = registerEndpoint(url);
  res.status(201).json(endpoint);
});

// list all registered endpoints
app.get('/endpoints', (req, res) => {
  res.json(getEndpoints());
});

// trigger an event — sends webhook to all registered endpoints
app.post('/events', async (req, res) => {
  const { type, payload } = req.body;
  if (!type || !payload) {
    res.status(400).json({ error: 'type and payload are required' });
    return;
  }

  const deliveries = await triggerEvent(type, payload);
  res.status(202).json({
    message: `event triggered, delivering to ${deliveries.length} endpoint(s)`,
    deliveries: deliveries.map(d => ({ id: d.id, url: d.url, status: d.status })),
  });
});

// list all deliveries
app.get('/deliveries', (req, res) => {
  res.json(getDeliveries());
});

// get a specific delivery with all attempt logs
app.get('/deliveries/:id', (req, res) => {
  const delivery = getDelivery(req.params.id);
  if (!delivery) {
    res.status(404).json({ error: 'delivery not found' });
    return;
  }
  res.json(delivery);
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`webhook delivery system running on port ${PORT}`);
});