/**
 * The Docker images the integration tests start with testcontainers. The global setup
 * pulls them before any test runs (see test/global-setup.ts).
 */
export const TEST_IMAGES = {
    postgres: 'postgres:17',
} as const;

/**
 * Ryuk removes the test containers when the test process ends; testcontainers starts it
 * by itself. Pinned (the global setup passes it to testcontainers): testcontainers' own
 * default changes with its version, and an image not pulled in advance is downloaded
 * inside a beforeAll hook.
 */
export const RYUK_IMAGE = 'testcontainers/ryuk:0.14.0';
