import { relations } from 'drizzle-orm';
import {
    boolean,
    integer,
    pgTable,
    serial,
    timestamp,
    uniqueIndex,
    uuid,
    varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
    id: serial().primaryKey(),
    userId: uuid('user_id').notNull().defaultRandom().unique(),
    email: varchar({ length: 32 }).notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
        .notNull()
        .defaultNow()
        .$onUpdateFn(() => new Date()),
    lastLogin: timestamp('last_login'),
});

export const roles = pgTable('roles', {
    id: serial().primaryKey(),
    roleKey: varchar('role_key', { length: 32 }).notNull().unique(),
});

export const userRoles = pgTable(
    'user_roles',
    {
        id: serial().primaryKey(),
        userId: integer('user_id')
            .notNull()
            .references(() => users.id),
        roleId: integer('role_id')
            .notNull()
            .references(() => roles.id),
    },
    (table) => [uniqueIndex('uq_user_role').on(table.userId, table.roleId)],
);

export const emailVerificationTokens = pgTable('email_verification_tokens', {
    id: serial().primaryKey(),
    userId: integer('user_id')
        .notNull()
        .references(() => users.id),
    tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    usedAt: timestamp('used_at'),
});

export const passwordResetTokens = pgTable('password_reset_tokens', {
    id: serial().primaryKey(),
    userId: integer('user_id')
        .notNull()
        .references(() => users.id),
    tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    usedAt: timestamp('used_at'),
});

export const refreshTokens = pgTable('refresh_tokens', {
    id: serial().primaryKey(),
    userId: integer('user_id')
        .notNull()
        .references(() => users.id),
    jti: uuid().unique().notNull(),
    revoked: boolean().notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    expiresAt: timestamp('expires_at').notNull(),
});

export const userRelations = relations(users, ({ many }) => ({
    userRoles: many(userRoles),
    emailVerificationTokens: many(emailVerificationTokens),
    passwordResetTokens: many(passwordResetTokens),
    refreshTokens: many(refreshTokens),
}));

export const userRolesRelations = relations(userRoles, ({ one }) => ({
    user: one(users, {
        fields: [userRoles.userId],
        references: [users.id],
    }),
    role: one(roles, {
        fields: [userRoles.roleId],
        references: [roles.id],
    }),
}));

export const emailVerificationTokensRelation = relations(
    emailVerificationTokens,
    ({ one }) => ({
        user: one(users, {
            fields: [emailVerificationTokens.userId],
            references: [users.id],
        }),
    }),
);

export const passwordResetTokensRelation = relations(
    passwordResetTokens,
    ({ one }) => ({
        user: one(users, {
            fields: [passwordResetTokens.userId],
            references: [users.id],
        }),
    }),
);

export const refreshTokensRelation = relations(refreshTokens, ({ one }) => ({
    user: one(users, {
        fields: [refreshTokens.userId],
        references: [users.id],
    }),
}));
