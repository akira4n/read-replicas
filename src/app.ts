import express from 'express';
import { httpLogger } from './infrastructure/logging/index.js';
import { metricsRegistry } from './infrastructure/metrics/index.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { metricsMiddleware } from './middlewares/metrics.middleware.js';

import productsRouter from './modules/products/products.routes.js';

const app = express();

app.use(httpLogger);
app.use(metricsMiddleware);
app.use(express.json());

app.get('/metrics', async (_req, res, next) => {
  try {
    res.set('Content-Type', metricsRegistry.contentType);
    res.end(await metricsRegistry.metrics());
  } catch (error) {
    next(error);
  }
});

app.use('/api/products', productsRouter);

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is healthy.',
  });
});

// Not found handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found.',
  });
});

app.use(errorHandler);

export default app;
