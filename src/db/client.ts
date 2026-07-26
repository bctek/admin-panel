import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export function getDb(envDb: any) {
  return drizzle(envDb, { schema });
}
