import { createDb } from '@/db/db.js';
import { seedRoles } from '@/db/seed/roles.js';
import 'dotenv/config';

async function seed() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('DATABASE_URL missing');
    }
    const container = createDb(databaseUrl);
    await seedRoles(container);
    await container.pool.end();
}

await seed();
