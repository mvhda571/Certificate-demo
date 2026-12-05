import { neon } from '@neondatabase/serverless';

let client;

export class DatabaseUnavailableError extends Error {
  constructor() {
    super('DATABASE_URL is not configured');
    this.name = 'DatabaseUnavailableError';
  }
}

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new DatabaseUnavailableError();
  client ||= neon(connectionString);
  return client;
}
