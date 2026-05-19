import build from '@/app.js';
import { createAuthService } from '@/auth/auth.service.js';
import { createDb } from '@/db/db.js';
import { createUserRepo } from '@/db/user.repo.js';
import type { Container } from '@/types.js';
import 'dotenv/config';

const start = async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('DATABASE_URL missing');
    }
    const container = buildContainer({
        databaseUrl,
    });
    const fs = build(container, {
        logger: { level: 'info', transport: { target: 'pino-pretty' } },
    });
    try {
        await fs.listen({ port: 3000 });
    } catch (err) {
        fs.log.error(err);
        process.exit(1);
    }
};

await start();

function buildContainer(config: { databaseUrl: string }): Container {
    const dbContainer = createDb(config.databaseUrl);
    const userRepo = createUserRepo(dbContainer.db);
    const authService = createAuthService(userRepo);
    return {
        dbContainer,
        userRepo,
        authService,
    };
}
