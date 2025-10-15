import { z, type ZodType } from "zod";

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
    settings: Record<string, never>;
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
    language: z.enum(["ts", "js", "html", "css"]),
    async: z.boolean().default(false),
});

export const WorkspaceTriggerSchema = z.object({
    condition: WorkspaceTriggerConditionSchema,
    code: WorkspaceCodeSchema,
    triggerOn: z.enum(["change", "frame"]).default("frame"),
});

export const WorkspaceTeamSchema = z.object({
    events: z.object({
        initialize: WorkspaceCodeSchema,
        update: WorkspaceCodeSchema,
        join: WorkspaceCodeSchema,
        leave: WorkspaceCodeSchema,
    }),
    schema: z.string().optional(),
});

export const WorkspaceStateSchema = z.object({
    code: WorkspaceCodeSchema,
    perClient: z.boolean().default(false),
});

export const WorkspaceFunctionSchema = z.object({
    code: WorkspaceCodeSchema,
    parameters: z.array(z.object({
        name: z.string(),
        typeString: z.string(),
    })),
    returnType: z.string(),
});

export const WorkspaceDisplaySchema = z.object({
    code: WorkspaceCodeSchema,
    html: WorkspaceCodeSchema,
    css: WorkspaceCodeSchema,
});

export const WorkspaceClientSchema = z.object({
    join: WorkspaceCodeSchema,
    leave: WorkspaceCodeSchema,
    update: WorkspaceCodeSchema,
    controller: z.array(z.string()),
    schema: z.string().optional(),
});

export const WorkspaceSignalSchema = z.object({
    typeString: z.string(),
});

export const WorkspaceGroupSchema = z.object({
    description: z.string().optional(),
    title: z.string(),
    references: z.array(z.string()), // Array of node IDs in this group
});

export type WorkspaceTrigger = z.infer<typeof WorkspaceTriggerSchema>;
export type WorkspaceTeam = z.infer<typeof WorkspaceTeamSchema>;
export type WorkspaceState = z.infer<typeof WorkspaceStateSchema>;
export type WorkspaceFunction = z.infer<typeof WorkspaceFunctionSchema>;
export type WorkspaceDisplay = z.infer<typeof WorkspaceDisplaySchema>;
export type WorkspaceClient = z.infer<typeof WorkspaceClientSchema>;
export type WorkspaceSignal = z.infer<typeof WorkspaceSignalSchema>;
export type WorkspaceGroup = z.infer<typeof WorkspaceGroupSchema>;
export type WorkspaceCode = z.infer<typeof WorkspaceCodeSchema>;

// Zod schema for workspace node
export const zodNodeSchema = z.discriminatedUnion("nodeType", [
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("trigger"),
        nodeName: z.string(),
        node: WorkspaceTriggerSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("team"),
        nodeName: z.string(),
        node: WorkspaceTeamSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("state"),
        nodeName: z.string(),
        node: WorkspaceStateSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("function"),
        nodeName: z.string(),
        node: WorkspaceFunctionSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("display"),
        nodeName: z.string(),
        node: WorkspaceDisplaySchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("client"),
        nodeName: z.string(),
        node: WorkspaceClientSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("signal"),
        nodeName: z.string(),
        node: WorkspaceSignalSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("group"),
        nodeName: z.string(),
        node: WorkspaceGroupSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
]);

export type zodNode = z.infer<typeof zodNodeSchema>; 