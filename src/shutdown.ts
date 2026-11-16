import type { FastifyInstance } from 'fastify';

/** Below the 10 s that gdr.sh waits before sending SIGKILL. */
const SHUTDOWN_TIMEOUT_MS = 8000;

type ShutdownSignal = 'SIGTERM' | 'SIGINT';

/** The part of `process` used here, injectable for tests. */
export type ShutdownProcess = {
    once(
        event: ShutdownSignal,
        listener: (signal: ShutdownSignal) => void,
    ): unknown;
    exit(code: number): void;
};

/**
 * On SIGTERM/SIGINT: stop accepting connections, let in-flight requests finish,
 * run the onClose hooks (DB pool), then exit. Exits with 1 if that takes too long.
 * A second signal of the same kind falls back to Node's default and kills the process.
 */
export function registerGracefulShutdown(
    app: FastifyInstance,
    proc: ShutdownProcess = process,
    timeoutMs = SHUTDOWN_TIMEOUT_MS,
): void {
    let closing = false;

    const shutdown = (signal: ShutdownSignal) => {
        if (closing) {
            return;
        }
        closing = true;
        app.log.info(`${signal} received, shutting down`);

        // every path ends with exit(), which also discards this pending timer
        setTimeout(() => {
            app.log.error(`shutdown took longer than ${timeoutMs} ms, exiting`);
            proc.exit(1);
        }, timeoutMs);

        app.close().then(
            () => proc.exit(0),
            (err: unknown) => {
                app.log.error(err);
                proc.exit(1);
            },
        );
    };

    proc.once('SIGTERM', shutdown);
    proc.once('SIGINT', shutdown);
}
