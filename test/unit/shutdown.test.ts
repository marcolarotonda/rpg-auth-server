import { type ShutdownProcess, registerGracefulShutdown } from '@/shutdown.js';
import Fastify from 'fastify';
import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';

function fakeProcess() {
    const emitter = new EventEmitter();
    const exited = new Promise<number>((resolve) => {
        Object.assign(emitter, {
            exit: vi.fn((code: number) => resolve(code)),
        });
    });
    return {
        proc: emitter as unknown as ShutdownProcess & EventEmitter,
        exited,
    };
}

describe('registerGracefulShutdown', () => {
    it.each(['SIGTERM', 'SIGINT'])(
        'closes the app and exits with 0 on %s',
        async (signal) => {
            const app = Fastify();
            const onClose = vi.fn();
            app.addHook('onClose', async () => onClose());
            const { proc, exited } = fakeProcess();

            registerGracefulShutdown(app, proc);
            proc.emit(signal, signal);

            expect(await exited).toBe(0);
            expect(onClose).toHaveBeenCalledOnce();
        },
    );

    it('exits with 1 when closing takes longer than the timeout', async () => {
        const app = Fastify();
        app.addHook('onClose', () => new Promise(() => {}));
        const { proc, exited } = fakeProcess();

        registerGracefulShutdown(app, proc, 50);
        proc.emit('SIGTERM', 'SIGTERM');

        expect(await exited).toBe(1);
    });

    it('exits with 1 when closing fails', async () => {
        const app = Fastify();
        vi.spyOn(app, 'close').mockRejectedValue(new Error('close failed'));
        const { proc, exited } = fakeProcess();

        registerGracefulShutdown(app, proc);
        proc.emit('SIGTERM', 'SIGTERM');

        expect(await exited).toBe(1);
    });

    it('closes only once when a second signal arrives while closing', async () => {
        const app = Fastify();
        const close = vi.spyOn(app, 'close');
        const { proc, exited } = fakeProcess();

        registerGracefulShutdown(app, proc);
        proc.emit('SIGTERM', 'SIGTERM');
        proc.emit('SIGINT', 'SIGINT');

        await exited;
        expect(close).toHaveBeenCalledOnce();
    });
});
