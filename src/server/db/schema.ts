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

export const games = createTable("game", {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    name: varchar("name", { length: 256 }),
    description: varchar("description", { length: 4096 }).$default(() => "My Multyx game"),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
    githubRepo: varchar("github_repo", { length: 1024 }),
}, (example) => ({
    createdByIdIdx: index("created_by_idx").on(example.createdById),
    nameIndex: index("name_idx").on(example.name)
}));

export const workspaces = createTable("workspace", {
    gameId: integer("game_id").references(() => games.id).notNull().primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => users.id),
    serverFiles: jsonb("server_files").$type<FolderStructure>().notNull(),
    clientFiles: jsonb("client_files").$type<FolderStructure>().notNull(),
});

export const deploymentStatus = pgEnum("status", ["building", "running", "stopped"]);

export const deployments = createTable("deployment", {
    gameId: integer("game_id").references(() => games.id).primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => users.id),
    status: deploymentStatus("status").notNull(),
    players: integer("players").default(0).notNull(),
    region: varchar("region", { length: 32 }).notNull(),
    deployTime: timestamp("start_time", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
});

export const users = createTable("user", {
    id: varchar("id", { length: 256 }).notNull().primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 256 }).notNull(),
    email: varchar("email", { length: 256 }).notNull().unique(),
    emailVerified: timestamp("email_verified", { withTimezone: true }).defaultNow(),
    image: varchar("image", { length: 256 }),
    displayName: varchar("display_name", { length: 256 }).notNull().unique().$defaultFn(() => crypto.randomUUID()),
    setupComplete: boolean("setup").default(false),
    joinDate: timestamp("join_date", { withTimezone: true }).defaultNow().notNull()
}, (example) => ({
    displayNameIndex: index("display_name_index").on(example.displayName)
}));

export const accounts = createTable("account", {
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
}, (account) => ({
    compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
    userIdIdx: index("account_user_id_idx").on(account.userId),
}));

export const sessions = createTable("session", {
    sessionToken: varchar("session_token", { length: 256 }).notNull().primaryKey(),
    userId: varchar("user_id", { length: 256 }).notNull().references(() => users.id),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
}, (session) => ({
    userIdIdx: index("session_user_id_idx").on(session.userId),
}));

export const verificationTokens = createTable("verification_token", {
    identifier: varchar("identifier", { length: 256 }).notNull(),
    token: varchar("token", { length: 256 }).notNull(),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
}, (vt) => ({
    compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
}));


/* All authentication relations */
export const accountsRelations = relations(accounts, ({ one }) => ({
    user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
    user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

/* All relations between games */
export const usersRelations = relations(users, ({ many }) => ({
    accounts: many(accounts),
    games: many(games)
}));

export const gamesRelations = relations(games, ({ one }) => ({
    workspace: one(workspaces, { fields: [games.id], references: [workspaces.gameId] }),
    deployment: one(deployments, { fields: [games.id], references: [deployments.gameId] }),
    creator: one(users, { fields: [games.createdById], references: [users.id] })
}));

export const workspacesRelations = relations(workspaces, ({ one }) => ({
    game: one(games, { fields: [workspaces.gameId], references: [games.id] })
}));

export const deploymentsRelations = relations(deployments, ({ one }) => ({
    game: one(games, { fields: [deployments.gameId], references: [games.id] })
}));

/* Types for client-side use */
type Merge<T> = T extends infer U ? { [K in keyof U]: U[K] } : never 
export type User = Merge<typeof users.$inferSelect & { games?: Game[] }>;
export type Game = Merge<typeof games.$inferSelect & { deployment?: Deployment, workspace?: Workspace, creator?: User }>;
export type Workspace = Merge<typeof workspaces.$inferSelect & { game?: Game }>;
export type Deployment = Merge<typeof deployments.$inferSelect & { game?: Game }>;