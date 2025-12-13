import { z } from "zod";
import { CodeSchema } from "../code";
import { ValueSchema } from "./value";


/**
 * ARE YOU CREATING A NEW BASIS NODE?
 * 
 * 
 * To create a new basis node, craete the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the BasisNodeSchemaUnion export.
 */

export const PlayerSchema = z.object({
    schema: z.record(ValueSchema),
});

export const TeamSchema = z.object({
    schema: z.record(ValueSchema),
});

const ObjectDisplaySchema = z.discriminatedUnion("type", [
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

const ObjectFieldSchema = z.object({
    name: z.string(),
    type: z.string(),
});

const ObjectLifecycleSchema = z.object({
    create: CodeSchema,
    update: CodeSchema,
    destroy: CodeSchema,
});

const ObjectMethodSchema = z.object({
    parameters: z.object({
        name: z.string(),
        type: z.string(),
    }),
    code: CodeSchema,
});

export const ObjectSchema = z.object({
    name: z.string(),
    fields: z.array(ObjectFieldSchema),
    display: ObjectDisplaySchema,
    lifecycle: ObjectLifecycleSchema,
    methods: z.record(ObjectMethodSchema),
});

export type Team = z.infer<typeof TeamSchema>;
export type Object = z.infer<typeof ObjectSchema>;
export type Client = z.infer<typeof ClientSchema>;

export const BasisNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("team"), node: TeamSchema }),
    z.object({ nodeType: z.literal("object"), node: ObjectSchema }),
    z.object({ nodeType: z.literal("client"), node: ClientSchema }),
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