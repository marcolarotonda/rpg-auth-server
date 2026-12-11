// Prepares a development or demo environment (`npm run db:init` in dev,
// `node dist/src/db/init.js` from the image in the demo bundle):
// - creates the JWT key pair if missing
// - applies the pending migrations (all of them on an empty database; they also create the
//   account roles)
// - with SEED_DEMO=true, adds the demo users when the database was empty
// Not run in production: there the server applies the migrations at startup and the JWT keys
// are provided.
import { createDb } from '@/db/db.js';
import { seedDemoUsers } from '@/db/demo/users.js';
import { runMigrations } from '@/db/migrate.js';
import type { DbContainer } from '@/db/types.js';
import 'dotenv/config';
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

function createKeysIfMissing(privateKeyPath: string, publicKeyPath: string) {
    if (existsSync(privateKeyPath)) {
        return;
    }
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
        modulusLength: 2048,
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    mkdirSync(path.dirname(privateKeyPath), { recursive: true });
    mkdirSync(path.dirname(publicKeyPath), { recursive: true });
    writeFileSync(privateKeyPath, privateKey, { mode: 0o600 });
    writeFileSync(publicKeyPath, publicKey);
    console.log(`JWT keys created: ${privateKeyPath}, ${publicKeyPath}`);
}

async function hasTables(container: DbContainer): Promise<boolean> {
    const { rows } = await container.pool.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
    );
    return rows[0]!.n > 0;
}

async function init() {
    const databaseUrl = process.env.DATABASE_URL;
    const privateKeyPath = process.env.PATH_PRIVATE_KEY;
    const publicKeyPath = process.env.PATH_PUBLIC_KEY;
    if (!databaseUrl || !privateKeyPath || !publicKeyPath) {
        throw new Error(
            'DATABASE_URL, PATH_PRIVATE_KEY and PATH_PUBLIC_KEY are required',
        );
    }
    createKeysIfMissing(privateKeyPath, publicKeyPath);

    const container = createDb(databaseUrl);
    try {
        const wasEmpty = !(await hasTables(container));
        await runMigrations(container.db);
        console.log('Migrations applied');
        if (wasEmpty && process.env.SEED_DEMO === 'true') {
            await seedDemoUsers(container);
        }
    } finally {
        await container.pool.end();
    }
}

await init();
