import { roles } from '@/db/schema.js';
import type { DbContainer } from '@/db/types.js';

export async function seedRoles(container: DbContainer) {
    await container.db
        .insert(roles)
        .values([
            { roleKey: 'user' },
            { roleKey: 'admin' },
            { roleKey: 'youtube-stream-control' },
        ])
        .onConflictDoNothing();
    console.log('Seed roles completed');
}
