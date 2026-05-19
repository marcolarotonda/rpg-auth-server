import type { createDb } from '@/db/db.js';
import type { users } from '@/db/schema.js';

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserWithRoles = {
    id: number;
    userId: string;
    username: string;
    passwordHash: string;
    createdAt: Date;
    updatedAt: Date;
    lastLogin: Date | null;
    userRoles: {
        id: number;
        userId: number;
        roleId: number;
        role: { id: number; roleKey: string };
    }[];
};

export type DbContainer = ReturnType<typeof createDb>;
