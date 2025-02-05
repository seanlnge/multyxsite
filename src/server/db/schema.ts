import { relations, sql } from "drizzle-orm";
import {
    boolean,
    index,
    integer,
    json,
    pgTableCreator,
    primaryKey,
    text,
    timestamp,
    varchar,
} from "drizzle-orm/pg-core";
import { type AdapterAccount } from "next-auth/adapters";
import { FolderStructure } from "../workspace";

/**
 * This is an example of how to use the multi-project schema feature of Drizzle ORM. Use the same
 * database instance for multiple projects.
 *
 * @see https://orm.drizzle.team/docs/goodies#multi-project-schema
 */
export const createTable = pgTableCreator((name) => `multyxsite_${name}`);

export const games = createTable(
    "game",
    {
        id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
        name: varchar("name", { length: 256 }),
        createdById: varchar("created_by", { length: 255 }).notNull().references(() => users.id),
        createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
        githubRepo: varchar("github_repo", { length: 1024 })
    },
    (example) => ({
        createdByIdIdx: index("created_by_idx").on(example.createdById),
        nameIndex: index("name_idx").on(example.name)
    })
);

export const workspaces = createTable(
    "workspace",
    {
        gameId: integer("game_id").references(() => games.id).notNull().primaryKey(),
        createdById: varchar("created_by", { length: 255 }).notNull().references(() => users.id),
        serverFiles: json("server_files").$type<FolderStructure>().notNull(),
        clientFiles: json("client_files").$type<FolderStructure>().notNull(),
    }
);

export const deployments = createTable(
    "deployment",
    {
        instanceId: varchar("instance_id", { length: 256 }).notNull().primaryKey(),
        gameId: integer("game_id").references(() => games.id),
        createdById: varchar("created_by", { length: 255 }).notNull().references(() => users.id),

        publicIp: varchar("public_ip", { length: 256 }),
        running: boolean("running").notNull(),
        public: boolean("public"),

        instanceType: varchar("instanceType", { length: 256 }).notNull(),
        s3Bucket: varchar("s3bucket", { length: 256 }).notNull(),
        s3Key: varchar("s3key", { length: 256 }).notNull(),

        deployTime: timestamp("start_time", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`),
        createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
    }
);

export const users = createTable("user", {
    id: varchar("id", { length: 255 }).notNull().primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 255 }),
    email: varchar("email", { length: 255 }).notNull().unique(),
    emailVerified: timestamp("email_verified", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`),
    image: varchar("image", { length: 255 }),
    displayName: varchar("display_name", { length: 255 }),
    setupComplete: boolean("setup").default(false)
});

export const accounts = createTable(
    "account",
    {
        userId: varchar("user_id", { length: 255 }).notNull().references(() => users.id),
        type: varchar("type", { length: 255 }).$type<AdapterAccount["type"]>().notNull(),
        provider: varchar("provider", { length: 255 }).notNull(),
        providerAccountId: varchar("provider_account_id", { length: 255 }).notNull(),
        refresh_token: text("refresh_token"),
        access_token: text("access_token"),
        expires_at: integer("expires_at"),
        token_type: varchar("token_type", { length: 255 }),
        scope: varchar("scope", { length: 255 }),
        id_token: text("id_token"),
        session_state: varchar("session_state", { length: 255 }),
    },
    (account) => ({
        compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
        userIdIdx: index("account_user_id_idx").on(account.userId),
    })
);

export const sessions = createTable(
    "session",
    {
        sessionToken: varchar("session_token", { length: 255 }).notNull().primaryKey(),
        userId: varchar("user_id", { length: 255 }).notNull().references(() => users.id),
        expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
    },
    (session) => ({
        userIdIdx: index("session_user_id_idx").on(session.userId),
    })
);

export const verificationTokens = createTable(
    "verification_token",
    {
        identifier: varchar("identifier", { length: 255 }).notNull(),
        token: varchar("token", { length: 255 }).notNull(),
        expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
    },
    (vt) => ({
        compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
    })
);

export const usersRelations = relations(users, ({ many }) => ({
    accounts: many(accounts)
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
    user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
    user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Game = typeof games.$inferSelect;
export type Workspace = typeof workspaces.$inferSelect;