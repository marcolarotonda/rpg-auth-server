import * as schema from '@/db/schema.js';
import type { NewUser, UserWithRoles } from '@/db/types.js';
import type { UserRepo } from '@/db/user.repo.types.js';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

export function createUserRepo(db: NodePgDatabase<typeof schema>): UserRepo {
    return {
        getUserByUsername: (
            username: string,
        ): Promise<UserWithRoles | undefined> => {
            return db.query.users.findFirst({
                where: (users) => eq(users.username, username),
                with: {
                    userRoles: {
                        with: {
                            role: true,
                        },
                    },
                },
            });
        },
        insertUser: async (newUser: NewUser): Promise<void> => {
            return await db.transaction(async (tx) => {
                const role = await tx.query.roles.findFirst({
                    where: eq(schema.roles.roleKey, 'user'),
                });

                if (!role) {
                    throw new Error('Default role not found');
                }

                const [inserted] = await tx
                    .insert(schema.users)
                    .values(newUser)
                    .returning();

                if (!inserted) {
                    throw new Error('User insert failed');
                }

                await tx.insert(schema.userRoles).values({
                    userId: inserted.id,
                    roleId: role.id,
                });
            });
        },
    };
}
