import express, { type Application } from 'express';

export function createApp(): Application {
  const app = express();

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        service: 'venuvia-backend',
        status: 'ok',
      },
    });
  });

  return app;
}
