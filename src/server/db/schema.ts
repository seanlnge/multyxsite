import { relations, sql } from "drizzle-orm";
import {
    boolean,
    index,
    integer,
    jsonb,
    pgEnum,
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
        createdById: varchar("created_by", { length: 256 }).notNull().references(() => users.id),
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
        createdById: varchar("created_by", { length: 256 }).notNull().references(() => users.id),
        serverFiles: jsonb("server_files").$type<FolderStructure>().notNull(),
        clientFiles: jsonb("client_files").$type<FolderStructure>().notNull(),
    }
);

export const deploymentStatus = pgEnum("status", ["building", "deploying", "running", "stopped"]);
export const deployments = createTable(
    "deployment",
    {
        gameId: integer("game_id").references(() => games.id).primaryKey(),
        createdById: varchar("created_by", { length: 256 }).notNull().references(() => users.id),
        status: deploymentStatus("status").notNull(),
        players: integer("players").default(0).notNull(),
        ipAddress: varchar("ip_address", { length: 128 }),
        buildId: varchar("build_id", { length: 256 }).notNull(),
        region: varchar("region", { length: 32 }).notNull(),
        deploymentArn: varchar("deployment_arn", { length: 512 }),
        deployTime: timestamp("start_time", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`),
        createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
    }
);

export const users = createTable("user", {
    id: varchar("id", { length: 256 }).notNull().primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 256 }),
    email: varchar("email", { length: 256 }).notNull().unique(),
    emailVerified: timestamp("email_verified", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`),
    image: varchar("image", { length: 256 }),
    displayName: varchar("display_name", { length: 256 }),
    setupComplete: boolean("setup").default(false)
});

export const accounts = createTable(
    "account",
    {
        userId: varchar("user_id", { length: 256 }).notNull().references(() => users.id),
        type: varchar("type", { length: 256 }).$type<AdapterAccount["type"]>().notNull(),
        provider: varchar("provider", { length: 256 }).notNull(),
        providerAccountId: varchar("provider_account_id", { length: 256 }).notNull(),
        refresh_token: text("refresh_token"),
        access_token: text("access_token"),
        expires_at: integer("expires_at"),
        token_type: varchar("token_type", { length: 256 }),
        scope: varchar("scope", { length: 256 }),
        id_token: text("id_token"),
        session_state: varchar("session_state", { length: 256 }),
    },
    (account) => ({
        compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
        userIdIdx: index("account_user_id_idx").on(account.userId),
    })
);

export const sessions = createTable(
    "session",
    {
        sessionToken: varchar("session_token", { length: 256 }).notNull().primaryKey(),
        userId: varchar("user_id", { length: 256 }).notNull().references(() => users.id),
        expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
    },
    (session) => ({
        userIdIdx: index("session_user_id_idx").on(session.userId),
    })
);

export const verificationTokens = createTable(
    "verification_token",
    {
        identifier: varchar("identifier", { length: 256 }).notNull(),
        token: varchar("token", { length: 256 }).notNull(),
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