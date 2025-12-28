import { z } from "zod";
import { CodeSchema } from "../code";
import { ParameterType, ValueSchema, ValueType } from "./value";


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

export const TemplateSchema = z.object({
    id: z.string(),
    name: z.string().default("Template"),
})

export type Team = z.infer<typeof TeamSchema>;
export type Template = z.infer<typeof TemplateSchema>;
export type Player = z.infer<typeof PlayerSchema>;

export const BasisNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("team"), node: TeamSchema, id: z.string() }),
    z.object({ nodeType: z.literal("template"), node: TemplateSchema, id: z.string() }),
    z.object({ nodeType: z.literal("player"), node: PlayerSchema, id: z.string() }),
]);

export const BasisNodeTypes = ["team", "template", "player"] as const;
export type BasisNodeType = z.infer<typeof BasisNodeSchemaUnion>["nodeType"];

export const BasisFields = {
    "player": {
        "id": "string",
        "name": "string",
        "cameraPosition": "vector",
        "cameraRotation": "number",
        "cameraWidth": "number",
        "cameraHeight": "number",
        "mousePosition": "vector",
        "mouseDown": "boolean"
    },
    "team": {
        "id": "string",
        "name": "string",
        "players": { nodeType: "list", itemType: "player" },
    },
    "template": {
        "id": "string",
        "position": "vector",
        "width": "number",
        "height": "number",
        "angle": "number",
    },
} as const satisfies Record<BasisNodeType, Record<string, ParameterType>>;

/**
 * Type guard function that checks if a string is a valid BasisNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid BasisNodeType
 */
export function isBasisNodeType(value: string): value is BasisNodeType {
    return BasisNodeTypes.includes(value as BasisNodeType);
}