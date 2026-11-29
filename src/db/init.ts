// Prepares a development environment (Docker image, rpg-platform's setup.sh):
// - creates the JWT key pair if missing
// - applies the schema if the database has no tables
// - adds the account roles
// - with SEED_DEMO_USERS=true, adds the demo users when the schema was just applied
// Not meant for production.
import { createDb } from '@/db/db.js';
import { seedDemoUsers } from '@/db/seed/demo-users.js';
import { seedRoles } from '@/db/seed/roles.js';
import type { DbContainer } from '@/db/types.js';
import 'dotenv/config';
import { execFileSync } from 'node:child_process';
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

function pushSchema() {
    try {
        // --force: the database is empty, there is no data to lose
        execFileSync('npx', ['drizzle-kit', 'push', '--force'], {
            stdio: 'pipe',
        });
    } catch (err) {
        const { stdout, stderr } = err as { stdout?: Buffer; stderr?: Buffer };
        console.error(stdout?.toString(), stderr?.toString());
        throw err;
    }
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
        const schemaApplied = !(await hasTables(container));
        if (schemaApplied) {
            pushSchema();
            console.log('Empty database: schema applied');
        }
        await seedRoles(container);
        if (schemaApplied && process.env.SEED_DEMO_USERS === 'true') {
            await seedDemoUsers(container);
        }
    } finally {
        await container.pool.end();
    }
}

await init();
