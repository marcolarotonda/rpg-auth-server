/**
 * The Docker images the integration tests start with testcontainers. The global setup
 * pulls them before any test runs (see test/global-setup.ts).
 */
export const TEST_IMAGES = {
    postgres: 'postgres:17',
} as const;
