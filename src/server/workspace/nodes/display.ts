import { z } from "zod";
import { WorkspaceCodeSchema } from "../code";


/**
 * ARE YOU CREATING A NEW DISPLAY NODE?
 * 
 * 
 * To create a new display node, craete the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the DisplayNodeSchemaUnion export.
 */


export const WorkspaceDisplaySchema = z.object({
    code: WorkspaceCodeSchema,
    html: WorkspaceCodeSchema,
    css: WorkspaceCodeSchema,
});

export const WorkspaceCanvasSchema = z.object({
    nodeName: z.string(),
    then: z.string().optional(),
    context: z.object({
        name: z.string(),
        type: z.string(),
    }),
});

export type WorkspaceDisplay = z.infer<typeof WorkspaceDisplaySchema>;
export type WorkspaceCanvas = z.infer<typeof WorkspaceCanvasSchema>;

export const DisplayNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("display"), node: WorkspaceDisplaySchema }),
    z.object({ nodeType: z.literal("canvas"), node: WorkspaceCanvasSchema }),
]);

export const DisplayNodeTypes = ["display", "canvas"] as const;
export type DisplayNodeType = z.infer<typeof DisplayNodeSchemaUnion>["nodeType"];

/**
 * Type guard function that checks if a string is a valid DisplayNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid DisplayNodeType
 */
export function isDisplayNodeType(value: string): value is DisplayNodeType {
    return DisplayNodeTypes.includes(value as DisplayNodeType);
}