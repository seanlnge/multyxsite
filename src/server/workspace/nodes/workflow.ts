import { z, type ZodType } from "zod";
import { WorkspaceCodeSchema } from "../code";


/**
 * ARE YOU CREATING A NEW WORKFLOW NODE?
 * 
 * 
 * To create a new workflow node, craete the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the WorkflowNodeSchemaUnion export.
 */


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

export const WorkspaceTriggerSchema = z.object({
    condition: WorkspaceTriggerConditionSchema,
    triggerOn: z.enum(["change", "frame"]).default("frame"),
    then: z.string().optional(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }).optional(),
    workflowNodes: z.array(z.string()).default([]),
});

export const WorkspaceReceiverSchema = z.object({
    signalName: z.string().default(""),
    clientContext: z.object({
        name: z.string().default("Client"),
        type: z.literal("Client"), // Client type is fixed
    }).default({ name: "Client", type: "Client" }),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }),
    then: z.string().optional(),
    workflowNodes: z.array(z.string()).default([]),
});

export const WorkspaceSignalSchema = z.object({
    typeString: z.string(),
});

export const WorkspaceRaceSchema = z.object({
    context: z.object({
        name: z.string(),
        type: z.string(),
    }),
    cases: z.array(z.string()).default([]), // Array of race case node IDs
});

export const WorkspaceRaceCaseSchema = z.object({
    parentRaceId: z.string(), // nodeId of parent race node
    functionUuid: z.string(), // UUID of function to call
    isDefault: z.boolean().default(false), // Whether this is the default timeout case
    then: z.string().optional(), // UUID of next workflow node
});

export const WorkspaceSwitchCaseSchema = z.object({
    parentSwitchId: z.string(), // nodeId of parent switch node
    caseValue: z.string().optional(), // The value to match (undefined for default case)
    isDefault: z.boolean().default(false), // Whether this is the default case
    then: z.string().optional(), // UUID of next workflow node
});

export const WorkspaceSwitchSchema = z.object({
    expression: z.string(), // TS expression to switch on
    cases: z.array(z.string()).default([]), // Array of switch case node IDs
});

export const WorkspaceRandomSchema = z.object({
    weight: z.array(z.number()),
    cases: z.array(z.string()).default([]) // Array of random case node ids,
});

export const WorkspaceSequentialSchema = z.object({
    then: z.array(z.string()).default([]) // Array of node IDs to execute in sequence
});

// New workflow node schemas
export const WorkspaceLoopSchema = z.object({
    iterableExpression: z.string(), // TS expression that yields an iterable
    context: z.object({
        name: z.string().default("element"),
        type: z.string().default("any"),
    }),
    then: z.string().optional(), // optional node after loop completes
});

export const WorkspaceIfSchema = z.object({
    expression: z.string(), // TS expression that evaluates to truthy/falsey
    then: z.string().optional(), // then path only
});

export const WorkspaceDirectorSchema = z.object({
    displayId: z.string(), // nodeId of display node to set
    sendExpression: z.string().optional(), // TS expression that evaluates to Client | Client[]
    then: z.string().optional(),
});

export const WorkspaceCallSchema = z.object({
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
    code: WorkspaceCodeSchema,
    then: z.string().nullish(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }).optional(),
});

export const WorkspaceActionSchema = z.object({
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
export type WorkspaceReceiver = z.infer<typeof WorkspaceReceiverSchema>;

export type WorkspaceSignal = z.infer<typeof WorkspaceSignalSchema>;
export type WorkspaceRace = z.infer<typeof WorkspaceRaceSchema>;
export type WorkspaceSwitch = z.infer<typeof WorkspaceSwitchSchema>;
export type WorkspaceCall = z.infer<typeof WorkspaceCallSchema>;
export type WorkspaceRaceCase = z.infer<typeof WorkspaceRaceCaseSchema>;
export type WorkspaceSwitchCase = z.infer<typeof WorkspaceSwitchCaseSchema>;
export type WorkspaceCode = z.infer<typeof WorkspaceCodeSchema>;
export type WorkspaceRandom = z.infer<typeof WorkspaceRandomSchema>;
export type WorkspaceSequential = z.infer<typeof WorkspaceSequentialSchema>;
export type WorkspaceLoop = z.infer<typeof WorkspaceLoopSchema>;
export type WorkspaceIf = z.infer<typeof WorkspaceIfSchema>;
export type WorkspaceDirector = z.infer<typeof WorkspaceDirectorSchema>;
export type WorkspaceScript = z.infer<typeof WorkspaceScriptSchema>;
export type WorkspaceAction = z.infer<typeof WorkspaceActionSchema>;


export const WorkflowNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("race"), node: WorkspaceRaceSchema }),
    z.object({ nodeType: z.literal("switch"), node: WorkspaceSwitchSchema }),
    z.object({ nodeType: z.literal("trigger"), node: WorkspaceTriggerSchema }),
    z.object({ nodeType: z.literal("call"), node: WorkspaceCallSchema }),
    z.object({ nodeType: z.literal("receiver"), node: WorkspaceReceiverSchema }),
    z.object({ nodeType: z.literal("raceCase"), node: WorkspaceRaceCaseSchema }),
    z.object({ nodeType: z.literal("switchCase"), node: WorkspaceSwitchCaseSchema }),
    z.object({ nodeType: z.literal("random"), node: WorkspaceRandomSchema }),
    z.object({ nodeType: z.literal("sequential"), node: WorkspaceSequentialSchema }),
    z.object({ nodeType: z.literal("loop"), node: WorkspaceLoopSchema }),
    z.object({ nodeType: z.literal("if"), node: WorkspaceIfSchema }),
    z.object({ nodeType: z.literal("director"), node: WorkspaceDirectorSchema }),
    z.object({ nodeType: z.literal("script"), node: WorkspaceScriptSchema }),
    z.object({ nodeType: z.literal("action"), node: WorkspaceActionSchema }),
    z.object({ nodeType: z.literal("signal"), node: WorkspaceSignalSchema }),
]);

export const WorkflowNodeTypes = ["race", "switch", "trigger", "call", "receiver", "raceCase", "switchCase", "random", "sequential", "loop", "if", "director", "script", "action", "signal"] as const;
export type WorkflowNodeType = z.infer<typeof WorkflowNodeSchemaUnion>["nodeType"];

/**
 * Type guard function that checks if a string is a valid WorkflowNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid WorkflowNodeType
 */
export function isWorkflowNodeType(value: string): value is WorkflowNodeType {
    return WorkflowNodeTypes.includes(value as WorkflowNodeType);
}