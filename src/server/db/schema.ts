import { relations, sql } from "drizzle-orm";
import {
    boolean,
    index,
    integer,
    jsonb,
    pgEnum,
    pgTableCreator,
    primaryKey,
    real,
    text,
    timestamp,
    varchar,
} from "drizzle-orm/pg-core";
import { type AdapterAccount } from "next-auth/adapters";
import type { WorkspaceFunction, WorkspaceTeam, WorkspaceState, WorkspaceDisplay, WorkspaceTrigger, WorkspaceClient, WorkspaceSignal, WorkspaceRace, WorkspaceSwitch, WorkspaceCall, WorkspaceReceiver, WorkspaceRaceCase, WorkspaceSwitchCase, WorkspaceAction, WorkspaceRandom, WorkspaceLoop, WorkspaceIf, WorkspaceDirector, WorkspaceScript } from "~/lib/types";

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
    description: varchar("description", { length: 2048 }).default("Hello! Welcome to Multyx. This is my description."),
    github: varchar("github", { length: 256 }),
    linkedin: varchar("linkedin", { length: 256 }),
    instagram: varchar("instagram", { length: 256 }),
    twitter: varchar("twitter", { length: 256 }),
    website: varchar("website", { length: 1024 }),
    setupComplete: boolean("setup").default(false),
    joinDate: timestamp("join_date", { withTimezone: true }).defaultNow().notNull(),
    deployTokens: real("deploy_tokens").default(0).notNull()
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

export const deploymentStatus = pgEnum("status", ["building", "running", "stopped", "failed", "undeployed", "stopping", "paused"]);
export const games = createTable("game", {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    name: text("name").notNull(),
    tagline: text("tagline").default("My Multyx game"),
    description: text("description"),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
    votes: integer("votes").default(0).notNull(),
    status: deploymentStatus("status").default("undeployed").notNull(),
    deployTime: timestamp("deploy_time", { withTimezone: true }),
}, (example) => ({
    createdByIdIdx: index("created_by_idx").on(example.createdById),
}));

export const tags = createTable("tag", {
    tag: varchar("tag", { length: 256 }).notNull().primaryKey(),
}, (example) => ({
    tagIdx: index("tag_idx").on(example.tag)
}));

export const ideTypes = pgEnum("ide_type", ["multyx"]);
export const workspaces = createTable("workspace", {
    gameId: integer("game_id").references(() => games.id).notNull().primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    ide: ideTypes("ide").notNull(),
    codes: jsonb("codes").notNull().$type<string[]>().default([]),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull()
});

export const workspaceNodeTypes = pgEnum("node_type", ["team", "state", "trigger", "function", "display", "client", "signal", "race", "switch", "call", "receiver", "raceCase", "switchCase", "action", "random", "loop", "if", "director", "script"]);
export type WorkspaceNodeTypes = (typeof workspaceNodeTypes.enumValues)[number];

export const workspaceNodes = createTable("workspace_node", {
    workspaceId: integer("workspace_id").references(() => workspaces.gameId).notNull(),
    nodeId: varchar("node_id", { length: 256 }).notNull().primaryKey().$defaultFn(() => crypto.randomUUID()),
    nodeType: workspaceNodeTypes("node_type").notNull(),
    nodeName: varchar("node_name", { length: 256 }).notNull(),
    node: jsonb("node").notNull().$type<WorkspaceTrigger | WorkspaceTeam | WorkspaceState | WorkspaceFunction | WorkspaceDisplay | WorkspaceClient | WorkspaceSignal | WorkspaceRace | WorkspaceSwitch | WorkspaceCall | WorkspaceReceiver | WorkspaceRaceCase | WorkspaceSwitchCase | WorkspaceAction | WorkspaceRandom | WorkspaceLoop | WorkspaceIf | WorkspaceDirector | WorkspaceScript>(),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
});

export const deploymentVCPU = pgEnum("vcpu", ["0.125", "0.25", "0.5", "1", "2"]);

export const deployments = createTable("deployment", {
    gameId: integer("game_id").references(() => games.id).primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
    vCPU: deploymentVCPU("vcpu").notNull(),
    gbRAM: varchar("gbram", { length: 16 }).notNull(),
    terminationMinutes: integer("termination_minutes").notNull(),
    maxPlayers: integer("max_players").notNull(),
    forceSignIn: boolean("force_sign_in").notNull(),
    version: varchar("version", { length: 64 }).notNull()
});

export const notifications = createTable("notifications", {
    id: varchar("id", { length: 256 }).primaryKey().notNull().$defaultFn(() => crypto.randomUUID()),
    userId: varchar("user_id", { length: 256 }).notNull().references(() => creators.id),
    action: varchar("action", { length: 256 }),
    title: varchar("title", { length: 256 }).notNull(),
    message: text("message").notNull(),
    read: boolean("read").notNull().default(false),
    received: boolean("received").notNull().default(false),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
    userIdIdx: index("notifications_user_id_idx").on(table.userId),
}));

/* All relations between games */
export const creatorsRelations = relations(creators, ({ many }) => ({
    accounts: many(creatorAccounts),
    games: many(games),
    notifications: many(notifications)
}));

export const creatorAccountsRelations = relations(creatorAccounts, ({ one }) => ({
    creator: one(creators, { fields: [creatorAccounts.userId], references: [creators.id] }),
}));

export const creatorSessionsRelations = relations(creatorSessions, ({ one }) => ({
    creator: one(creators, { fields: [creatorSessions.userId], references: [creators.id] }),
}));

export const gamesRelations = relations(games, ({ one, many }) => ({
    workspace: one(workspaces, { fields: [games.id], references: [workspaces.gameId] }),
    deployment: one(deployments, { fields: [games.id], references: [deployments.gameId] }),
    creator: one(creators, { fields: [games.createdById], references: [creators.id] }),
    tags: many(gamesToTags)
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
    game: one(games, { fields: [workspaces.gameId], references: [games.id] }),
    nodes: many(workspaceNodes)
}));

export const workspaceNodeRelations = relations(workspaceNodes, ({ one }) => ({
    workspace: one(workspaces, { fields: [workspaceNodes.workspaceId], references: [workspaces.gameId] }),
}));

export const deploymentsRelations = relations(deployments, ({ one }) => ({
    game: one(games, { fields: [deployments.gameId], references: [games.id] })
}));

export const tagsRelations = relations(tags, ({ many }) => ({
    games: many(gamesToTags)
}));

export const gamesToTags = createTable("games_to_tags", {
    gameId: integer("game_id").notNull().references(() => games.id),
    tag: varchar("tag", { length: 256 }).notNull().references(() => tags.tag),
}, (t) => ({
    compoundKey: primaryKey({ columns: [t.gameId, t.tag] })
}));

export const gamesToTagsRelations = relations(gamesToTags, ({ one }) => ({
    tag: one(tags, {
        fields: [gamesToTags.tag],
        references: [tags.tag],
    }),
    game: one(games, {
        fields: [gamesToTags.gameId],
        references: [games.id],
    }),
}));

/* Stripe payments */
export const checkoutStatus = pgEnum("checkout_status", ["open", "complete", "canceled"]);
export const checkoutSessions = createTable("checkout_session", {
    checkoutId: varchar("checkout_id", { length: 128 }).notNull().primaryKey(),
    status: checkoutStatus("status").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
});


/* Types for client-side use */
export type Merge<T> = T extends infer U ? { [K in keyof U]: U[K] } : never;
export type Player = typeof players.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Creator = Merge<typeof creators.$inferSelect & { games?: Game[] }>;
export type Game = Merge<typeof games.$inferSelect & { deployment?: Deployment, workspace?: Workspace, creator?: Creator, tags?: Tag[] }>;
export type Workspace = Merge<typeof workspaces.$inferSelect & { game?: Game, nodes?: WorkspaceNode[] }>;
export type WorkspaceNode<T extends WorkspaceNodeTypes = WorkspaceNodeTypes> = Merge<
    typeof workspaceNodes.$inferSelect & { nodeType: T } &
    { node: T extends "trigger" ? WorkspaceTrigger : T extends "team" ? WorkspaceTeam : T extends "state" ? WorkspaceState : T extends "function" ? WorkspaceFunction : T extends "display" ? WorkspaceDisplay : T extends "signal" ? WorkspaceSignal : T extends "client" ? WorkspaceClient : T extends "race" ? WorkspaceRace : T extends "switch" ? WorkspaceSwitch : T extends "call" ? WorkspaceCall : T extends "receiver" ? WorkspaceReceiver : T extends "raceCase" ? WorkspaceRaceCase : T extends "switchCase" ? WorkspaceSwitchCase : T extends "action" ? WorkspaceAction : T extends "random" ? WorkspaceRandom : T extends "loop" ? WorkspaceLoop : T extends "if" ? WorkspaceIf : T extends "director" ? WorkspaceDirector : T extends "script" ? WorkspaceScript : never }
>;
export type NodeFlow = Record<string, string[]>;
export type Deployment = Merge<typeof deployments.$inferSelect & { game?: Game }>;
export const VCPUOptions = deploymentVCPU.enumValues;
export type CheckoutSession = typeof checkoutSessions.$inferSelect;
export const CheckoutStatusOptions = checkoutStatus.enumValues;