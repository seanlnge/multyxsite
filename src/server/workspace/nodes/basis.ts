import { z } from "zod";
import { WorkspaceCodeSchema } from "../code";


/**
 * ARE YOU CREATING A NEW BASIS NODE?
 * 
 * 
 * To create a new basis node, craete the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the BasisNodeSchemaUnion export.
 */


export const WorkspaceTeamSchema = z.object({
    schema: z.string().optional(),
});

const WorkspaceObjectDisplaySchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("shape"),
        shape: z.enum(["square", "circle"]),
        color: z.string(),
    }),
    z.object({
        type: z.literal("image"),
        url: z.string().default(""),
    }),
]);

const WorkspaceObjectFieldSchema = z.object({
    name: z.string(),
    type: z.string(),
});

const WorkspaceObjectLifecycleSchema = z.object({
    create: WorkspaceCodeSchema,
    update: WorkspaceCodeSchema,
    destroy: WorkspaceCodeSchema,
});

const WorkspaceObjectMethodSchema = z.object({
    parameters: z.object({
        name: z.string(),
        type: z.string(),
    }),
    code: WorkspaceCodeSchema,
});

export const WorkspaceObjectSchema = z.object({
    name: z.string(),
    fields: z.array(WorkspaceObjectFieldSchema),
    display: WorkspaceObjectDisplaySchema,
    lifecycle: WorkspaceObjectLifecycleSchema,
    methods: z.record(WorkspaceObjectMethodSchema),
});

export const WorkspaceClientSchema = z.object({
    controller: z.array(z.string()),
    schema: z.string().optional(),
});

export type WorkspaceTeam = z.infer<typeof WorkspaceTeamSchema>;
export type WorkspaceObject = z.infer<typeof WorkspaceObjectSchema>;
export type WorkspaceClient = z.infer<typeof WorkspaceClientSchema>;

export const BasisNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("team"), node: WorkspaceTeamSchema }),
    z.object({ nodeType: z.literal("object"), node: WorkspaceObjectSchema }),
    z.object({ nodeType: z.literal("client"), node: WorkspaceClientSchema }),
]);

export const BasisNodeTypes = ["team", "object", "client"] as const;
export type BasisNodeType = z.infer<typeof BasisNodeSchemaUnion>["nodeType"];

/**
 * Type guard function that checks if a string is a valid BasisNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid BasisNodeType
 */
export function isBasisNodeType(value: string): value is BasisNodeType {
    return BasisNodeTypes.includes(value as BasisNodeType);
}