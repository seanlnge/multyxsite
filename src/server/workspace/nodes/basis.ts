import { z } from "zod";
import { CodeSchema } from "../code";
import { ValueSchema, ValueType } from "./value";


/**
 * ARE YOU CREATING A NEW BASIS NODE?
 * 
 * 
 * To create a new basis node, create the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the BasisNodeSchemaUnion export.
 */

export const PlayerSchema = z.object({
    id: z.string(),
    name: z.string().default("Player"),
    schema: z.record(z.object({
        type: z.enum(ValueType),
        id: z.string().nullish(),
    })),
});

export const TeamSchema = z.object({
    id: z.string(),
    name: z.string().default("Team"),
    schema: z.record(z.object({
        type: z.enum(ValueType),
        id: z.string().nullish(),
    })),
});

export const FunctionSchema = z.object({
    id: z.string(),
    name: z.string(),
    requiredParameters: z.array(z.object({
        name: z.string(),
        type: z.enum(ValueType),
    })),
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
    requiredParameters: z.array(z.object({
        name: z.string(),
        type: z.enum(ValueType),
    })),
    fields: z.array(ObjectFieldSchema),
    display: ObjectDisplaySchema,
    lifecycle: ObjectLifecycleSchema,
    methods: z.record(ObjectMethodSchema),
});

export type Team = z.infer<typeof TeamSchema>;
export type Object = z.infer<typeof ObjectSchema>;
export type Player = z.infer<typeof PlayerSchema>;
export type Function = z.infer<typeof FunctionSchema>;

export const BasisNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("team"), node: TeamSchema, id: z.string() }),
    z.object({ nodeType: z.literal("object"), node: ObjectSchema, id: z.string() }),
    z.object({ nodeType: z.literal("player"), node: PlayerSchema, id: z.string() }),
    z.object({ nodeType: z.literal("function"), node: FunctionSchema, id: z.string() }),
]);

export const BasisNodeTypes = ["team", "object", "player", "function"] as const;
export type BasisNodeType = z.infer<typeof BasisNodeSchemaUnion>["nodeType"];

/**
 * Type guard function that checks if a string is a valid BasisNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid BasisNodeType
 */
export function isBasisNodeType(value: string): value is BasisNodeType {
    return BasisNodeTypes.includes(value as BasisNodeType);
}