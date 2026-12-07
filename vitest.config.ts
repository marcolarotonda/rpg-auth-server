import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',

        globals: true,

        globalSetup: ['./test/global-setup.ts'],

        // beforeAll hooks start a PostgreSQL container: the 10s default is too tight on
        // a busy CI runner
        hookTimeout: 30_000,

        coverage: {
            reportOnFailure: true,

            provider: 'v8',

            reporter: ['text', 'html', 'lcov'],

            include: ['src/**/*.ts'],

            exclude: [
                'src/**/*.test.ts',
                'src/**/types.ts',
                'src/server.ts',
                'src/db/seed/index.ts',
            ],
        },
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src/'),
        },
    },
});
