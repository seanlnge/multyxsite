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

export const spaces = createTable("space", {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    name: varchar("name", { length: 256 }),
    description: varchar("description", { length: 4096 }).$default(() => "My Multyx space"),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
    githubRepo: varchar("github_repo", { length: 1024 }),
}, (example) => ({
    createdByIdIdx: index("created_by_idx").on(example.createdById),
    nameIndex: index("name_idx").on(example.name)
}));

export const workspaces = createTable("workspace", {
    spaceId: integer("space_id").references(() => spaces.id).notNull().primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    serverFiles: jsonb("server_files").$type<FolderStructure>().notNull(),
    clientFiles: jsonb("client_files").$type<FolderStructure>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull()
});

export const deploymentStatus = pgEnum("status", ["building", "running", "stopped", "failed"]);
export const deploymentVCPU = pgEnum("vcpu", ["0.125", "0.25", "0.5", "1", "2"]);

export const deployments = createTable("deployment", {
    spaceId: integer("space_id").references(() => spaces.id).primaryKey(),
    createdById: varchar("created_by", { length: 256 }).notNull().references(() => creators.id),
    status: deploymentStatus("status").notNull(),
    region: varchar("region", { length: 32 }).notNull(),
    deployTime: timestamp("start_time", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`),
    createdAt: timestamp("created_at", { withTimezone: true }).default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
    clientFolderHash: varchar("client_folder_hash", { length: 256 }).notNull(),
    serverFolderHash: varchar("server_folder_hash", { length: 256 }).notNull(),
    vCPU: deploymentVCPU("vcpu").notNull(),
    gbRAM: varchar("gbram", { length: 16 }).notNull(),
    terminationMinutes: integer("termination_minutes").notNull(),
    maxPlayers: integer("max_players").notNull(),
    forceSignIn: boolean("force_sign_in").notNull()
});

/* All relations between spaces */
export const creatorsRelations = relations(creators, ({ many }) => ({
    accounts: many(creatorAccounts),
    spaces: many(spaces)
}));

export const creatorAccountsRelations = relations(creatorAccounts, ({ one }) => ({
    creator: one(creators, { fields: [creatorAccounts.userId], references: [creators.id] }),
}));

export const creatorSessionsRelations = relations(creatorSessions, ({ one }) => ({
    creator: one(creators, { fields: [creatorSessions.userId], references: [creators.id] }),
}));

export const spacesRelations = relations(spaces, ({ one }) => ({
    workspace: one(workspaces, { fields: [spaces.id], references: [workspaces.spaceId] }),
    deployment: one(deployments, { fields: [spaces.id], references: [deployments.spaceId] }),
    creator: one(creators, { fields: [spaces.createdById], references: [creators.id] })
}));

export const workspacesRelations = relations(workspaces, ({ one }) => ({
    space: one(spaces, { fields: [workspaces.spaceId], references: [spaces.id] })
}));

export const deploymentsRelations = relations(deployments, ({ one }) => ({
    space: one(spaces, { fields: [deployments.spaceId], references: [spaces.id] })
}));


/* Stripe payments */
export const checkoutStatus = pgEnum("checkout_status", ["open", "complete", "canceled"]);
export const checkoutSessions = createTable("checkout_session", {
    checkoutId: varchar("checkout_id", { length: 128 }).notNull().unique().primaryKey(),
    status: checkoutStatus("status").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()).defaultNow().notNull(),
});


/* Types for client-side use */
type Merge<T> = T extends infer U ? { [K in keyof U]: U[K] } : never 
export type Player = typeof players.$inferSelect;
export type Creator = Merge<typeof creators.$inferSelect & { spaces?: Space[] }>;
export type Space = Merge<typeof spaces.$inferSelect & { deployment?: Deployment, workspace?: Workspace, creator?: Creator }>;
export type Workspace = Merge<typeof workspaces.$inferSelect & { space?: Space }>;
export type Deployment = Merge<typeof deployments.$inferSelect & { space?: Space }>;
export const VCPUOptions = deploymentVCPU.enumValues;
export type CheckoutSession = typeof checkoutSessions.$inferSelect;
export const CheckoutStatusOptions = checkoutStatus.enumValues;