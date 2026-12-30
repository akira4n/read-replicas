import {
  Counter,
  Gauge,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from '@prometheus-io/client';
import { primaryPool, replicaPool } from '../database/index.js';

export const metricsRegistry = new Registry();

metricsRegistry.setDefaultLabels({
  service: 'read-replicas-api',
});

collectDefaultMetrics({ register: metricsRegistry });

export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'] as const,
  registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegistry],
});

export const dbPoolConnections = new Gauge({
  name: 'db_pool_connections',
  help: 'Current number of connections in the PostgreSQL pool by state',
  labelNames: ['pool', 'state'] as const,
  registers: [metricsRegistry],
  collect() {
    this.set({ pool: 'primary', state: 'total' }, primaryPool.totalCount);
    this.set({ pool: 'primary', state: 'idle' }, primaryPool.idleCount);
    this.set({ pool: 'primary', state: 'waiting' }, primaryPool.waitingCount);

    this.set({ pool: 'replica', state: 'total' }, replicaPool.totalCount);
    this.set({ pool: 'replica', state: 'idle' }, replicaPool.idleCount);
    this.set({ pool: 'replica', state: 'waiting' }, replicaPool.waitingCount);
  },
});
