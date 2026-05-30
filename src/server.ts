import build from '@/app.js';
import { createAuthService } from '@/auth/auth.service.js';
import { createDb } from '@/db/db.js';
import { createUserRepo } from '@/db/user.repo.js';
import type { Config, Container } from '@/types.js';
import 'dotenv/config';
import { Resend } from 'resend';

import { createMailService } from './mail/mail.service.js';

const start = async () => {
    const config = readConfig();
    const container = buildContainer(config);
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

function buildContainer(config: Config): Container {
    const dbContainer = createDb(config.databaseUrl);
    const userRepo = createUserRepo(dbContainer.db);
    const resend = new Resend(config.resendApiKey);
    const emailService = createMailService({
        resendClient: resend,
        from: config.resendMail,
    });
    const authService = createAuthService(userRepo, emailService);
    return {
        dbContainer,
        userRepo,
        authService,
    };
}

function readConfig(): Config {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('DATABASE_URL missing');
    }
    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
        throw new Error('RESEND_API_KEY missing');
    }
    const resendMail = process.env.RESEND_MAIL;
    if (!resendMail) {
        throw new Error('RESEND_MAIL missing');
    }
    return {
        databaseUrl,
        resendApiKey,
        resendMail,
    };
}
