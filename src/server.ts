import build from '@/app.js';
import { createAuthService } from '@/auth/auth.service.js';
import { createDb } from '@/db/db.js';
import { runMigrations } from '@/db/migrate.js';
import { createUserRepo } from '@/db/user.repo.js';
import { createMailService } from '@/mail/mail.service.js';
import { registerGracefulShutdown } from '@/shutdown.js';
import type { Config, Container } from '@/types.js';
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Resend } from 'resend';

const start = async () => {
    const config = readConfig();
    const container = await buildContainer(config);
    const app = build(container, {
        logger: { level: 'info', transport: { target: 'pino-pretty' } },
    });
    app.addHook('onClose', async () => {
        await container.dbContainer.pool.end();
    });
    try {
        // the schema changes ship with the code: apply the pending ones before serving
        await runMigrations(container.dbContainer.db);
        app.log.info('Database migrations applied');
        // HOST=0.0.0.0 in containers (compose.yaml); localhost otherwise, behind Nginx in production
        await app.listen({
            port: config.serverPort,
            host: process.env.HOST ?? 'localhost',
        });
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
    registerGracefulShutdown(app);
};

await start();

async function buildContainer(config: Config): Promise<Container> {
    const dbContainer = createDb(config.databaseUrl);
    const userRepo = createUserRepo(dbContainer.db);
    const resend = new Resend(config.resendApiKey);
    const emailService = createMailService({
        frontendUrl: config.frontendUrl,
        resendClient: resend,
        from: config.resendMail,
    });
    const authService = createAuthService(userRepo, emailService);
    const privateKey = await fs.readFile(
        path.join(process.cwd(), config.pathPrivateKey),
        'utf8',
    );
    const publicKey = await fs.readFile(
        path.join(process.cwd(), config.pathPublicKey),
        'utf8',
    );
    const apiPrefix = config.apiPrefix;
    const frontendUrl = config.frontendUrl;
    return {
        dbContainer,
        userRepo,
        authService,
        publicKey,
        privateKey,
        apiPrefix,
        frontendUrl,
    };
}

function readConfig(): Config {
    const serverPortString = process.env.SERVER_PORT;
    let serverPort;
    if (
        !serverPortString ||
        !Number.isInteger(Number.parseInt(serverPortString))
    ) {
        serverPort = 3000;
    } else {
        serverPort = Number.parseInt(serverPortString);
    }

    const pathPrivateKey = process.env.PATH_PRIVATE_KEY;
    if (!pathPrivateKey) {
        throw new Error('PATH_PRIVATE_KEY is missing');
    }
    const pathPublicKey = process.env.PATH_PUBLIC_KEY;
    if (!pathPublicKey) {
        throw new Error('PATH_PUBLIC_KEY is missing');
    }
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
    const apiPrefix = process.env.API_PREFIX;
    if (!apiPrefix) {
        throw new Error('API_PREFIX missing');
    }
    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
        throw new Error('FRONTEND_URL missing');
    }
    return {
        serverPort,
        databaseUrl,
        resendApiKey,
        resendMail,
        apiPrefix,
        frontendUrl,
        pathPrivateKey,
        pathPublicKey,
    };
}
