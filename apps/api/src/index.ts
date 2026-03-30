import express from 'express';
import dotenv from 'dotenv';
import adminTenantsRouter from './routes/admin-tenants';
import usageRouter from './routes/usage';
import complianceRouter from './routes/compliance';
import billingRouter from './routes/billing';

dotenv.config({ path: '.env.local' });

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(express.json());

// Health checks
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'ok', version: '0.2.0', phase: '0.5' },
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

// Phase 0.5 routes
app.use('/admin/tenants', adminTenantsRouter);
app.use('/usage', usageRouter);
app.use('/compliance', complianceRouter);
app.use('/billing', billingRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    data: null,
    meta: null,
    error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
    request_id: `req_${Date.now()}`
  });
});

// Error handler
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
  console.log(`API running on http://localhost:${PORT}`);
});

export default app;
