import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { withReplicas } from 'drizzle-orm/pg-core';
import { env } from '../../config/env.js';
import { logger } from '../logging/index.js';

export const primaryPool = new Pool({
  connectionString: env.PRIMARY_DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export const replicaPool = new Pool({
  connectionString: env.REPLICA_DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

primaryPool.on('error', (err) => {
  logger.error(
    { err, dbTarget: 'primary' },
    'Unexpected error on idle primary client',
  );
});

replicaPool.on('error', (err) => {
  logger.error(
    { err, dbTarget: 'replica' },
    'Unexpected error on idle replica client',
  );
});

const primaryDb = drizzle(primaryPool);
const replicaDb = drizzle(replicaPool);

export const db = withReplicas(primaryDb, [replicaDb]);

export async function closeDatabase(): Promise<void> {
  await Promise.all([primaryPool.end(), replicaPool.end()]);
}
