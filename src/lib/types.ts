import { z, ZodType } from "zod";

// Workspace types from templates.ts
export type WorkspaceTriggerCondition = {
    positive: boolean;
    uuid: string;
    state: string;
    and: WorkspaceTriggerCondition | null;
    or: WorkspaceTriggerCondition | null;
}

export type PluginSetting = {
    name: string;
    type: "number" | "enum";
    options?: string[];
}

export const WorkspacePluginList: Array<{
    name: string;
    settings: PluginSetting[];
}> = [
    {
        name: "TurnBasedGame",
        settings: [{
            name: "minPlayers",
            type: "number"
        }, {
            name: "maxPlayers",
            type: "number"
        }, {
            name: "turnOrder",
            type: "enum",
            options: ["sequential", "random"]
        }, {
            name: "turnCount",
            type: "enum",
            options: ["player-count", "fixed"]
        }, {
            name: "secondsTimeout",
            type: "number"
        }]
    },
    {
        name: "Lobby",
        settings: [{
            name: "minPlayers",
            type: "number"
        }, {
            name: "maxPlayers",
            type: "number"
        }]
    },
    {
        name: "Chat",
        settings: [{
            name: "cooldownSeconds",
            type: "number"
        }, {
            name: "maxMessages",
            type: "number"
        }, {
            name: "maxMessageLength",
            type: "number"
        }]
    }
];

export type WorkspacePlugin = {
    name: "TurnBasedGame";
    settings: {
        minPlayers: number;
        maxPlayers: number;
        turnOrder: "sequential" | "random";
        turnCount: "player-count" | "fixed";
        secondsTimeout: number;
    };
} | {
    name: "Lobby";
    settings: {};
} | {
    name: "Chat";
    settings: {
        cooldownSeconds: number;
        maxMessages: number;
        maxMessageLength: number;
    };
}

// Zod schemas for workspace types
export const WorkspaceTriggerConditionSchema: ZodType<WorkspaceTriggerCondition> = z.object({
    positive: z.boolean(),
    uuid: z.string(),
    state: z.string(),
    and: z.lazy(() => WorkspaceTriggerConditionSchema).nullable(),
    or: z.lazy(() => WorkspaceTriggerConditionSchema).nullable(),
});

export const WorkspaceCodeSchema = z.object({
    uuid: z.string(),
    references: z.array(z.string()),
});

export const WorkspaceTriggerSchema = z.object({
    condition: WorkspaceTriggerConditionSchema,
    code: WorkspaceCodeSchema,
});

export const WorkspaceInteractiveSchema = z.object({
    events: z.object({
        initialize: WorkspaceCodeSchema,
        update: WorkspaceCodeSchema,
        join: WorkspaceCodeSchema,
        leave: WorkspaceCodeSchema,
    }),
    states: z.record(z.string(), WorkspaceCodeSchema),
    plugin: z.union([
        z.object({
            name: z.literal("TurnBasedGame"),
            settings: z.object({
                minPlayers: z.number(),
                maxPlayers: z.number(),
                turnOrder: z.enum(["sequential", "random"]),
                turnCount: z.enum(["player-count", "fixed"]),
                secondsTimeout: z.number(),
            }),
        }),
        z.object({
            name: z.literal("Lobby"),
            settings: z.object({}),
        }),
        z.object({
            name: z.literal("Chat"),
            settings: z.object({
                cooldownSeconds: z.number(),
                maxMessages: z.number(),
                maxMessageLength: z.number(),
            }),
        }),
    ]).optional(),
});

export const WorkspaceFunctionSchema = z.object({
    code: WorkspaceCodeSchema,
    parameters: z.array(z.object({
        name: z.string(),
        typeString: z.string(),
    })),
    returnType: z.string(),
});

export const WorkspaceSpaceSchema = z.object({
    code: WorkspaceCodeSchema,
    html: WorkspaceCodeSchema,
    css: WorkspaceCodeSchema,
});

export const WorkspaceClientSchema = z.object({
    join: WorkspaceCodeSchema,
    leave: WorkspaceCodeSchema,
    update: WorkspaceCodeSchema,
    controller: z.array(z.string()),
});

export const WorkspaceSignalSchema = z.object({
    typeString: z.string(),
});

// Zod schema for workspace node
export const zodNodeSchema = z.object({
    nodeId: z.string(),
    nodeType: z.enum(["trigger", "interactive", "function", "space", "client", "signal"]),
    nodeName: z.string(),
    node: z.union([
        WorkspaceTriggerSchema,
        WorkspaceInteractiveSchema,
        WorkspaceFunctionSchema,
        WorkspaceSpaceSchema,
        WorkspaceClientSchema,
        WorkspaceSignalSchema,
    ]),
    createdAt: z.any(),
    updatedAt: z.any(),
    workspaceId: z.number(),
});

export type zodNode = z.infer<typeof zodNodeSchema>; 