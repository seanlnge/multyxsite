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

export const createTable = pgTableCreator((name) => `multyxsite_${name}`);

/* multyx.io (for players) */
export const players = createTable("player", {
    id: varchar("id", { length: 256 }).notNull().primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 256 }).notNull(),
    email: varchar("email", { length: 256 }).notNull().unique(),
    emailVerified: timestamp("email_verified", { withTimezone: true }).defaultNow(),
    image: varchar("image", { length: 256 }),
    displayName: varchar("display_name", { length: 256 }).notNull().unique().$defaultFn(() => crypto.randomUUID()),
    setupComplete: boolean("setup").default(false),
    joinDate: timestamp("join_date", { withTimezone: true }).defaultNow().notNull()
}, (example) => ({
    displayNameIndex: index("player_display_name_index").on(example.displayName)
}));

export const playerAccounts = createTable("player_account", {
    userId: varchar("user_id", { length: 256 }).notNull().references(() => players.id),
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
    userIdIdx: index("player_account_user_id_idx").on(account.userId),
}));

export const playerSessions = createTable("player_session", {
    sessionToken: varchar("session_token", { length: 256 }).notNull().primaryKey(),
    userId: varchar("user_id", { length: 256 }).notNull().references(() => players.id),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
}, (session) => ({
    userIdIdx: index("player_session_user_id_idx").on(session.userId),
}));

export const playerVerificationTokens = createTable("player_verification_token", {
    identifier: varchar("identifier", { length: 256 }).notNull(),
    token: varchar("token", { length: 256 }).notNull(),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
}, (vt) => ({
    compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
}));

export const playersRelations = relations(players, ({ many }) => ({
    accounts: many(playerAccounts)
}));

export const playerAccountsRelations = relations(playerAccounts, ({ one }) => ({
    player: one(players, { fields: [playerAccounts.userId], references: [players.id] }),
}));

export const playerSessionsRelations = relations(playerSessions, ({ one }) => ({
    player: one(players, { fields: [playerSessions.userId], references: [players.id] }),
}));



/* creator.multyx.io (for creators) */
export const creators = createTable("creator", {
    id: varchar("id", { length: 256 }).notNull().primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 256 }).notNull(),
    email: varchar("email", { length: 256 }).notNull().unique(),
    emailVerified: timestamp("email_verified", { withTimezone: true }).defaultNow(),
    image: varchar("image", { length: 256 }),
    displayName: varchar("display_name", { length: 256 }).notNull().unique().$defaultFn(() => crypto.randomUUID()),
    setupComplete: boolean("setup").default(false),
    joinDate: timestamp("join_date", { withTimezone: true }).defaultNow().notNull()
}, (example) => ({
    displayNameIndex: index("creator_display_name_index").on(example.displayName)
}));

export const creatorAccounts = createTable("creator_account", {
    userId: varchar("user_id", { length: 256 }).notNull().references(() => creators.id),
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
    userIdIdx: index("creator_account_user_id_idx").on(account.userId),
}));

export const creatorSessions = createTable("creator_session", {
    sessionToken: varchar("session_token", { length: 256 }).notNull().primaryKey(),
    userId: varchar("user_id", { length: 256 }).notNull().references(() => creators.id),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
}, (session) => ({
    userIdIdx: index("creator_session_user_id_idx").on(session.userId),
}));

export const creatorVerificationTokens = createTable("creator_verification_token", {
    identifier: varchar("identifier", { length: 256 }).notNull(),
    token: varchar("token", { length: 256 }).notNull(),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
}, (vt) => ({
    compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
}));

export const games = createTable("game", {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    name: varchar("name", { length: 256 }),
    description: varchar("description", { length: 4096 }).$default(() => "My Multyx game"),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
    githubRepo: varchar("github_repo", { length: 1024 }),
}, (example) => ({
    createdByIdIdx: index("created_by_idx").on(example.createdById),
    nameIndex: index("name_idx").on(example.name)
}));

export const workspaces = createTable("workspace", {
    gameId: integer("game_id").references(() => games.id).notNull().primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    serverFiles: jsonb("server_files").$type<FolderStructure>().notNull(),
    clientFiles: jsonb("client_files").$type<FolderStructure>().notNull(),
});

export const deploymentStatus = pgEnum("status", ["building", "running", "stopped"]);

export const deployments = createTable("deployment", {
    gameId: integer("game_id").references(() => games.id).primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    status: deploymentStatus("status").notNull(),
    players: integer("players").default(0).notNull(),
    region: varchar("region", { length: 32 }).notNull(),
    deployTime: timestamp("start_time", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
    clientFileNonce: varchar("client_file_nonce", { length: 64 }).notNull(),
});

/* All relations between games */
export const creatorsRelations = relations(creators, ({ many }) => ({
    accounts: many(creatorAccounts),
    games: many(games)
}));

export const creatorAccountsRelations = relations(creatorAccounts, ({ one }) => ({
    creator: one(creators, { fields: [creatorAccounts.userId], references: [creators.id] }),
}));

export const creatorSessionsRelations = relations(creatorSessions, ({ one }) => ({
    creator: one(creators, { fields: [creatorSessions.userId], references: [creators.id] }),
}));

export const gamesRelations = relations(games, ({ one }) => ({
    workspace: one(workspaces, { fields: [games.id], references: [workspaces.gameId] }),
    deployment: one(deployments, { fields: [games.id], references: [deployments.gameId] }),
    creator: one(creators, { fields: [games.createdById], references: [creators.id] })
}));

export const workspacesRelations = relations(workspaces, ({ one }) => ({
    game: one(games, { fields: [workspaces.gameId], references: [games.id] })
}));

export const deploymentsRelations = relations(deployments, ({ one }) => ({
    game: one(games, { fields: [deployments.gameId], references: [games.id] })
}));



/* Types for client-side use */
type Merge<T> = T extends infer U ? { [K in keyof U]: U[K] } : never 
export type Player = typeof players.$inferSelect;
export type Creator = Merge<typeof creators.$inferSelect & { games?: Game[] }>;
export type Game = Merge<typeof games.$inferSelect & { deployment?: Deployment, workspace?: Workspace, creator?: Creator }>;
export type Workspace = Merge<typeof workspaces.$inferSelect & { game?: Game }>;
export type Deployment = Merge<typeof deployments.$inferSelect & { game?: Game }>;