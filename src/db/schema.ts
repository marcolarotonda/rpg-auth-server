import { relations } from 'drizzle-orm';
import {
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
    username: varchar({ length: 32 }).notNull().unique(),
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

export const userRelations = relations(users, ({ many }) => ({
    userRoles: many(userRoles),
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
