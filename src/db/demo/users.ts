import { roles, userRoles, users } from '@/db/schema.js';
import type { DbContainer } from '@/db/types.js';
import bcrypt from 'bcryptjs';
import { inArray } from 'drizzle-orm';

export const DEMO_PASSWORD = 'demo-password';

// 'user' is the role every registration gets; 'youtube-stream-control' lets the
// master control the shared music.
// Fixed user ids: the game backends' demo data (characters, game roles) refer to them.
const DEMO_USERS = [
    {
        userId: 'a0000000-0000-4000-8000-000000000001',
        email: 'master@demo.local',
        roles: ['user', 'youtube-stream-control'],
    },
    {
        userId: 'a0000000-0000-4000-8000-000000000002',
        email: 'player@demo.local',
        roles: ['user'],
    },
];

/** Verified users for local development: they can log in without any email. */
export async function seedDemoUsers(container: DbContainer) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    for (const demoUser of DEMO_USERS) {
        await container.db.transaction(async (tx) => {
            const [inserted] = await tx
                .insert(users)
                .values({
                    userId: demoUser.userId,
                    email: demoUser.email,
                    passwordHash,
                    emailVerified: true,
                })
                .onConflictDoNothing()
                .returning();
            if (!inserted) {
                return;
            }
            const demoRoles = await tx
                .select()
                .from(roles)
                .where(inArray(roles.roleKey, demoUser.roles));
            await tx.insert(userRoles).values(
                demoRoles.map((role) => ({
                    userId: inserted.id,
                    roleId: role.id,
                })),
            );
        });
    }
    const emails = DEMO_USERS.map((u) => u.email).join(', ');
    console.log(`Demo users: ${emails} (password: ${DEMO_PASSWORD})`);
}
