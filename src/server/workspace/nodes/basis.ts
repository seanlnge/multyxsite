import { z } from "zod";
import { type ParameterType, ParameterTypeSchema } from "./value";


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
        type: ParameterTypeSchema,
        id: z.string().nullish(),
        description: z.string().optional(),
    })),
});

export const TeamSchema = z.object({
    id: z.string(),
    name: z.string().default("Team"),
    schema: z.record(z.object({
        type: ParameterTypeSchema,
        id: z.string().nullish(),
        description: z.string().optional(),
    })),
});

export const EntitySchema = z.object({
    id: z.string(),
    name: z.string().default("Entity"),
})

export const GlobalVariableSchema = z.object({
    id: z.string(),
    name: z.string().default("Variable"),
    type: ParameterTypeSchema.default("number"),
});

export type Team = z.infer<typeof TeamSchema>;
export type Entity = z.infer<typeof EntitySchema>;
export type Player = z.infer<typeof PlayerSchema>;
export type GlobalVariable = z.infer<typeof GlobalVariableSchema>;

export const BasisNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("team"), node: TeamSchema, id: z.string() }),
    z.object({ nodeType: z.literal("entity"), node: EntitySchema, id: z.string() }),
    z.object({ nodeType: z.literal("player"), node: PlayerSchema, id: z.string() }),
    z.object({ nodeType: z.literal("variable"), node: GlobalVariableSchema, id: z.string() }),
]);

export const BasisNodeTypes = ["team", "entity", "player", "variable"] as const;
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
    "entity": {
        "id": "string",
        "position": "vector",
        "forces": "vector",
        "width": "number",
        "height": "number",
        "angle": "number",
    },
    "variable": {},
} as const satisfies Record<BasisNodeType, Record<string, ParameterType>>;

/**
 * Type guard function that checks if a string is a valid BasisNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid BasisNodeType
 */
export function isBasisNodeType(value: string): value is BasisNodeType {
    return BasisNodeTypes.includes(value as BasisNodeType);
}