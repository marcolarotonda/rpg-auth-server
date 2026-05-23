import {
    EmailAlreadyExistsError,
    InvalidCredentialsError,
} from '@/auth/auth.errors.js';
import { createAuthService } from '@/auth/auth.service.js';
import type { AuthService } from '@/auth/auth.types.js';
import { createDb } from '@/db/db.js';
import * as schema from '@/db/schema.js';
import { seedRoles } from '@/db/seed/roles.js';
import { createUserRepo } from '@/db/user.repo.js';
import type { UserRepo } from '@/db/user.repo.types.js';
import {
    PostgreSqlContainer,
    StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import fs from 'node:fs/promises';
import type { Pool } from 'pg';
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest';

let container: StartedPostgreSqlContainer;
let db: NodePgDatabase<typeof schema>;
let userRepo: UserRepo;
let authService: AuthService;
let pool: Pool;

const schemaSql = await fs.readFile('test/sql/init.sql', 'utf8');
const cleanupSql = await fs.readFile('test/sql/drop.sql', 'utf8');

beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17')
        .withDatabase('authentication')
        .withUsername('postgres')
        .withPassword('password')
        .withExposedPorts(5432)
        .start();

    const created = createDb(container.getConnectionUri());
    db = created.db;
    pool = created.pool;

    userRepo = createUserRepo(db);
    authService = createAuthService(userRepo);
});

afterAll(async () => {
    await pool.end();
    await container.stop();
});

beforeEach(async () => {
    await db.execute(schemaSql);
    await seedRoles({ db, pool });
});

afterEach(async () => {
    await db.execute(cleanupSql);
});

describe('signup', () => {
    it('create new user', async () => {
        const signupInput = { email: 'username', password: 'password' };
        await authService.signup(signupInput);
    });

    it('throw EmailAlreadyExist', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        await expect(authService.signup(signupInput)).rejects.toThrow(
            EmailAlreadyExistsError,
        );
    });
});
describe('login', () => {
    it('login successful', async () => {
        const credentials = { email: 'email@mail.com', password: 'password' };
        await authService.signup(credentials);
        const token = await authService.login(credentials, () => 'token');
        expect(token).toEqual('token');
    });
    it('throw InvalidCredentialsError with wrong password', async () => {
        const credentials = { email: 'email@mail.com', password: 'password' };
        await authService.signup(credentials);
        const wrongCredentails = {
            email: 'email@mail.com',
            password: 'wrong-password',
        };
        await expect(
            authService.login(wrongCredentails, () => 'token'),
        ).rejects.toThrow(InvalidCredentialsError);
    });
    it('throw InvalidCredentialsError with wrong email', async () => {
        const credentials = {
            email: 'email@mail.com',
            password: 'password',
        };
        await authService.signup(credentials);
        const wrongCredentails = {
            email: 'wrong-email@mail.com',
            password: 'password',
        };
        await expect(
            authService.login(wrongCredentails, () => 'token'),
        ).rejects.toThrow(InvalidCredentialsError);
    });
});
