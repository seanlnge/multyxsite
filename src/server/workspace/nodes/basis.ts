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

export const WorkspaceClientSchema = z.object({
    controller: z.array(z.string()),
    schema: z.string().optional(),
});

export type WorkspaceTeam = z.infer<typeof WorkspaceTeamSchema>;
export type WorkspaceState = z.infer<typeof WorkspaceStateSchema>;
export type WorkspaceFunction = z.infer<typeof WorkspaceFunctionSchema>;
export type WorkspaceClient = z.infer<typeof WorkspaceClientSchema>;

export const BasisNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("team"), node: WorkspaceTeamSchema }),
    z.object({ nodeType: z.literal("state"), node: WorkspaceStateSchema }),
    z.object({ nodeType: z.literal("function"), node: WorkspaceFunctionSchema }),
    z.object({ nodeType: z.literal("client"), node: WorkspaceClientSchema }),
]);

export const BasisNodeTypes = ["team", "state", "function", "client"] as const;
export type BasisNodeType = z.infer<typeof BasisNodeSchemaUnion>["nodeType"];

/**
 * Type guard function that checks if a string is a valid BasisNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid BasisNodeType
 */
export function isBasisNodeType(value: string): value is BasisNodeType {
    return BasisNodeTypes.includes(value as BasisNodeType);
}