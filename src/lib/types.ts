import { z, type ZodType } from "zod";

// Workspace types from templates.ts
export type WorkspaceTriggerCondition = {
    positive: boolean;
    uuid: string;
    state: string;
    and: WorkspaceTriggerCondition | null;
    or: WorkspaceTriggerCondition | null;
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
    nodeName: z.string(),
    condition: WorkspaceTriggerConditionSchema,
    triggerOn: z.enum(["change", "frame"]).default("frame"),
    then: z.string().optional(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }).optional(),
    workflowNodes: z.array(z.string()).default([]),
});

export const WorkspaceTeamSchema = z.object({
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
    controller: z.array(z.string()),
    schema: z.string().optional(),
});

export const WorkspaceSignalSchema = z.object({
    typeString: z.string(),
});

export const WorkspaceRaceSchema = z.object({
    nodeName: z.string(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }),
    cases: z.array(z.string()).default([]), // Array of race case node IDs
});

export const WorkspaceRaceCaseSchema = z.object({
    nodeName: z.string(),
    parentRaceId: z.string(), // nodeId of parent race node
    functionUuid: z.string(), // UUID of function to call
    isDefault: z.boolean().default(false), // Whether this is the default timeout case
    then: z.string().optional(), // UUID of next workflow node
});

export const WorkspaceSwitchCaseSchema = z.object({
    nodeName: z.string(),
    parentSwitchId: z.string(), // nodeId of parent switch node
    caseValue: z.string().optional(), // The value to match (undefined for default case)
    isDefault: z.boolean().default(false), // Whether this is the default case
    then: z.string().optional(), // UUID of next workflow node
});

export const WorkspaceSwitchSchema = z.object({
    nodeName: z.string(),
    expression: z.string(), // TS expression to switch on
    cases: z.array(z.string()).default([]), // Array of switch case node IDs
});

export const WorkspaceRandomSchema = z.object({
    nodeName: z.string(),
    weight: z.array(z.number()),
    cases: z.array(z.string()).default([]) // Array of random case node ids,
});

// New workflow node schemas
export const WorkspaceLoopSchema = z.object({
    nodeName: z.string(),
    iterableExpression: z.string(), // TS expression that yields an iterable
    context: z.object({
        name: z.string().default("element"),
        type: z.string().default("any"),
    }),
    body: z.string().optional(), // first node inside loop body
    then: z.string().optional(), // optional node after loop completes
});

export const WorkspaceIfSchema = z.object({
    nodeName: z.string(),
    expression: z.string(), // TS expression that evaluates to truthy/falsey
    then: z.string().optional(), // then path only
});

export const WorkspaceDirectorSchema = z.object({
    nodeName: z.string(),
    displayId: z.string(), // nodeId of display node to set
    then: z.string().optional(),
});

export const WorkspaceCallSchema = z.object({
    nodeName: z.string(),
    functionUuid: z.string(),
    arguments: z.array(z.object({
        name: z.string(),
        value: z.string(),
    })),
    then: z.string().optional(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }),
});

export const WorkspaceScriptSchema = z.object({
    nodeName: z.string(),
    code: WorkspaceCodeSchema,
    then: z.string().optional(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }),
});

export const WorkspaceReceiverSchema = z.object({
    nodeName: z.string(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }),
    then: z.string().optional(),
    workflowNodes: z.array(z.string()).default([]),
});

export const WorkspaceActionSchema = z.object({
    nodeName: z.string(),
    action: z.object({
        basisType: z.enum(["team", "display", "function", "signal"]),
        basisNode: z.string(),
        actionType: z.string(),
        arguments: z.array(z.object({
            name: z.string(),
            value: z.string(),
        })),
    }),
    then: z.string().optional(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }).optional(),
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
export type WorkspaceReceiver = z.infer<typeof WorkspaceReceiverSchema>;
export type WorkspaceRaceCase = z.infer<typeof WorkspaceRaceCaseSchema>;
export type WorkspaceSwitchCase = z.infer<typeof WorkspaceSwitchCaseSchema>;
export type WorkspaceCode = z.infer<typeof WorkspaceCodeSchema>;
export type WorkspaceRandom = z.infer<typeof WorkspaceRandomSchema>;
export type WorkspaceLoop = z.infer<typeof WorkspaceLoopSchema>;
export type WorkspaceIf = z.infer<typeof WorkspaceIfSchema>;
export type WorkspaceDirector = z.infer<typeof WorkspaceDirectorSchema>;
export type WorkspaceScript = z.infer<typeof WorkspaceScriptSchema>;
export type WorkspaceAction = z.infer<typeof WorkspaceActionSchema>;

// Helper functions for node type classification
export const isBasisNode = (nodeType: string): boolean => {
    return ["client", "team", "state", "signal", "display", "function"].includes(nodeType);
};

export const isWorkflowNode = (nodeType: string): boolean => {
    return ["race", "switch", "trigger", "call", "receiver", "raceCase", "switchCase", "random", "loop", "if", "director", "script", "action"].includes(nodeType);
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
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("script"),
        nodeName: z.string(),
        node: WorkspaceScriptSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("receiver"),
        nodeName: z.string(),
        node: WorkspaceReceiverSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("raceCase"),
        nodeName: z.string(),
        node: WorkspaceRaceCaseSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("switchCase"),
        nodeName: z.string(),
        node: WorkspaceSwitchCaseSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("random"),
        nodeName: z.string(),
        node: WorkspaceRandomSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number()
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("loop"),
        nodeName: z.string(),
        node: WorkspaceLoopSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("if"),
        nodeName: z.string(),
        node: WorkspaceIfSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("director"),
        nodeName: z.string(),
        node: WorkspaceDirectorSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    }),
    z.object({
        nodeId: z.string(),
        nodeType: z.literal("action"),
        nodeName: z.string(),
        node: WorkspaceActionSchema,
        createdAt: z.any(),
        updatedAt: z.any(),
        workspaceId: z.number(),
    })
]);

export type zodNode = z.infer<typeof zodNodeSchema>;