import * as schema from '@/db/schema.js';
import { NodePgDatabase, drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export function createDb(connectionString: string): {
    db: NodePgDatabase<typeof schema>;
    pool: Pool;
} {
    const pool = new Pool({ connectionString });
    return {
        db: drizzle(pool, { schema }),
        pool: pool,
    };
}
