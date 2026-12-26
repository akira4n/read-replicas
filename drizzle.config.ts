import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

if (!process.env.PRIMARY_DATABASE_URL) {
  throw new Error('PRIMARY_DATABASE_URL is not defined');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/infrastructure/database/schema/*.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.PRIMARY_DATABASE_URL,
  },
  strict: true,
  verbose: true,
});
