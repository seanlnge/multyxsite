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
    triggerOn: z.enum(["change", "frame"]).default("frame"),
    then: z.string().optional(),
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

export const WorkspaceRaceSchema = z.object({
    functions: z.array(z.object({
        functionUuid: z.string(),
        actionUuid: z.string(),
    })),
});

export const WorkspaceSwitchSchema = z.object({
    source: z.string(), // UUID of state node or function to switch on
    cases: z.array(z.object({
        value: z.string(),
        actionUuid: z.string(),
    })),
    defaultAction: z.string().optional(), // UUID of node for default case
});

export const WorkspaceCallSchema = z.object({
    functionUuid: z.string(),
    arguments: z.array(z.object({
        name: z.string(),
        value: z.string(),
    })),
    then: z.string().optional(),
});

export type WorkspaceTrigger = z.infer<typeof WorkspaceTriggerSchema>;
export type WorkspaceTeam = z.infer<typeof WorkspaceTeamSchema>;
export type WorkspaceState = z.infer<typeof WorkspaceStateSchema>;
export type WorkspaceFunction = z.infer<typeof WorkspaceFunctionSchema>;
export type WorkspaceDisplay = z.infer<typeof WorkspaceDisplaySchema>;
export type WorkspaceClient = z.infer<typeof WorkspaceClientSchema>;
export type WorkspaceSignal = z.infer<typeof WorkspaceSignalSchema>;
export type WorkspaceRace = z.infer<typeof WorkspaceRaceSchema>;
export type WorkspaceSwitch = z.infer<typeof WorkspaceSwitchSchema>;
export type WorkspaceCall = z.infer<typeof WorkspaceCallSchema>;
export type WorkspaceCode = z.infer<typeof WorkspaceCodeSchema>;

// Helper functions for node type classification
export const isBasisNode = (nodeType: string): boolean => {
    return ["client", "team", "state", "signal", "display", "function"].includes(nodeType);
};

export const isWorkflowNode = (nodeType: string): boolean => {
    return ["race", "switch", "trigger", "call"].includes(nodeType);
};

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
        nodeType: z.literal("race"),
        nodeName: z.string(),
        node: WorkspaceRaceSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("switch"),
        nodeName: z.string(),
        node: WorkspaceSwitchSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("call"),
        nodeName: z.string(),
        node: WorkspaceCallSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
]);

export type zodNode = z.infer<typeof zodNodeSchema>;