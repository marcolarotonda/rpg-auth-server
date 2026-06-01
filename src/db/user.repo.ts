import {
    EmailVerifyTokenExpiredError,
    EmailVerifyTokenNotFoundError,
} from '@/auth/auth.errors.js';
import * as schema from '@/db/schema.js';
import type {
    NewRefreshToken,
    NewResetPasswordToken,
    NewUser,
    NewVerificationMail,
    UserWithRoles,
} from '@/db/types.js';
import type { UserRepo } from '@/db/user.repo.types.js';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

export function createUserRepo(db: NodePgDatabase<typeof schema>): UserRepo {
    return {
        getUserByEmail: (email: string): Promise<UserWithRoles | undefined> => {
            return db.query.users.findFirst({
                where: (user) => eq(user.email, email),
                with: {
                    userRoles: {
                        with: {
                            role: true,
                        },
                    },
                },
            });
        },
        getUserByEmailAndByVerified: (
            email: string,
            verified: boolean,
        ): Promise<UserWithRoles | undefined> => {
            return db.query.users.findFirst({
                where: (user) =>
                    and(
                        eq(user.email, email),
                        eq(user.emailVerified, verified),
                    ),
                with: {
                    userRoles: {
                        with: {
                            role: true,
                        },
                    },
                },
            });
        },
        insertUser: async (
            newUser: NewUser,
            newVerificationMail: NewVerificationMail,
        ): Promise<void> => {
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

                await tx.insert(schema.emailVerificationTokens).values({
                    userId: inserted.id,
                    tokenHash: newVerificationMail.tokenHash,
                    expiresAt: newVerificationMail.expiresAt,
                });
            });
        },
        verifyEmail: async (token: string): Promise<void> => {
            return await db.transaction(async (tx) => {
                const dbToken =
                    await tx.query.emailVerificationTokens.findFirst({
                        where: and(
                            eq(schema.emailVerificationTokens.tokenHash, token),
                            isNull(schema.emailVerificationTokens.usedAt),
                        ),
                    });
                if (!dbToken) {
                    throw new EmailVerifyTokenNotFoundError(token);
                }
                const expiresAt = dbToken.expiresAt;
                if (expiresAt <= new Date()) {
                    throw new EmailVerifyTokenExpiredError(token);
                }

                await tx
                    .update(schema.emailVerificationTokens)
                    .set({ usedAt: new Date() })
                    .where(eq(schema.emailVerificationTokens.id, dbToken.id));

                await tx
                    .update(schema.users)
                    .set({ emailVerified: true })
                    .where(eq(schema.users.id, dbToken.userId));
            });
        },
        invalidateVerificationTokens: async (userId: number): Promise<void> => {
            await db
                .update(schema.emailVerificationTokens)
                .set({ usedAt: new Date() })
                .where(eq(schema.emailVerificationTokens.userId, userId));
        },
        insertVerificationMailToken: async (
            userId: number,
            newVerificationMail: NewVerificationMail,
        ): Promise<void> => {
            return await db.transaction(async (tx) => {
                await tx.insert(schema.emailVerificationTokens).values({
                    userId: userId,
                    tokenHash: newVerificationMail.tokenHash,
                    expiresAt: newVerificationMail.expiresAt,
                });
            });
        },
        insertResetPasswordToken: async (
            userId: number,
            newResetPasswordToken: NewResetPasswordToken,
        ): Promise<void> => {
            await db.insert(schema.passwordResetTokens).values({
                userId: userId,
                tokenHash: newResetPasswordToken.tokenHash,
                expiresAt: newResetPasswordToken.expiresAt,
            });
        },
        invalidateResetPasswordTokens: async (
            userId: number,
        ): Promise<void> => {
            await db
                .update(schema.passwordResetTokens)
                .set({ usedAt: new Date() })
                .where(eq(schema.passwordResetTokens.userId, userId));
        },
        resetPassword: async (
            userId: number,
            newPasswordHash: string,
        ): Promise<void> => {
            await db
                .update(schema.users)
                .set({ passwordHash: newPasswordHash })
                .where(eq(schema.users.id, userId));
        },
        getUserIdFromPasswordResetToken: async (
            token: string,
        ): Promise<number | undefined> => {
            return await db.query.passwordResetTokens
                .findFirst({
                    where: and(
                        eq(schema.passwordResetTokens.tokenHash, token),
                        isNull(schema.passwordResetTokens.usedAt),
                        gt(schema.passwordResetTokens.expiresAt, new Date()),
                    ),
                })
                .then((token) => token?.userId);
        },
        insertRefreshToken: async (
            newRefreshToken: NewRefreshToken,
        ): Promise<void> => {
            await db.insert(schema.refreshTokens).values({
                userId: newRefreshToken.userId,
                jti: newRefreshToken.jti,
                expiresAt: newRefreshToken.expiresAt,
            });
        },
        revokeRefreshToken: async (jti: string): Promise<void> => {
            await db
                .update(schema.refreshTokens)
                .set({ revoked: true })
                .where(eq(schema.refreshTokens.jti, jti));
        },
        getUserEmailByRefreshToken: async (
            jti: string,
        ): Promise<string | undefined> => {
            return await db.query.refreshTokens
                .findFirst({
                    where: eq(schema.refreshTokens.jti, jti),
                    with: {
                        user: true,
                    },
                })
                .then((res) => res?.user.email);
        },
    };
}
