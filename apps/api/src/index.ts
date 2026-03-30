import express from 'express';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'ok', version: '0.1.0' },
    meta: null,
    error: null,
    request_id: `req_${Date.now()}`
  });
});

app.get('/ready', (req, res) => {
  res.status(200).json({
    success: true,
    data: { ready: true },
    meta: null,
    error: null,
    request_id: `req_${Date.now()}`
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    data: null,
    meta: null,
    error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
    request_id: `req_${Date.now()}`
  });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    data: null,
    meta: null,
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    request_id: `req_${Date.now()}`
  });
});

app.listen(PORT, () => {
  console.log(`✅ API running on http://localhost:${PORT}`);
});

export default app;
