import { z } from "zod";
import { WorkspaceCodeSchema } from "../code";


/**
 * ARE YOU CREATING A NEW DISPLAY NODE?
 * 
 * 
 * To create a new display node, craete the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the DisplayNodeSchemaUnion export.
 */

const PositionSchema = z.object({
    anchor: z.enum(['center', 'left', 'right', 'top', 'bottom', 'topleft', 'topright', 'bottomleft', 'bottomright']),
    x: z.string().regex(/^-?\d+(\.\d+)?(px|%)$/),
    y: z.string().regex(/^-?\d+(\.\d+)?(px|%)$/),
    width: z.string().regex(/^\d+(\.\d+)?(px|%)$/),
    height: z.string().regex(/^\d+(\.\d+)?(px|%)$/),
    zIndex: z.number(),
    rotation: z.number(),
    parent: z.string().uuid().optional(),
});

const StyleSchema = z.object({
    background: z.object({
        color: z.string(),
        opacity: z.number(),
    }),
    border: z.object({
        color: z.string(),
        width: z.string().regex(/^\d+(\.\d+)?(px|%)$/),
        radius: z.string().regex(/^\d+(\.\d+)?(px|%)$/),
    }),
    opacity: z.number(),
    zIndex: z.number(),
    tailwind: z.string(),
});

const ActionSchema = z.object({
    onClick: WorkspaceCodeSchema.optional(),
    onHover: WorkspaceCodeSchema.optional(),
    onFocus: WorkspaceCodeSchema.optional(),
    onBlur: WorkspaceCodeSchema.optional(),
    onMouseEnter: WorkspaceCodeSchema.optional(),
    onMouseLeave: WorkspaceCodeSchema.optional(),
    onMouseMove: WorkspaceCodeSchema.optional(),
    onMouseDown: WorkspaceCodeSchema.optional(),
    onMouseUp: WorkspaceCodeSchema.optional(),
});

export const WorkspaceDisplaySchema = z.object({
    children: z.array(z.string()).default([]),
    style: StyleSchema,
    actions: ActionSchema,
    initialize: WorkspaceCodeSchema.optional(),
    update: WorkspaceCodeSchema.optional(),
});

export const WorkspaceCanvasSchema = z.object({
    position: PositionSchema,
    style: StyleSchema,
    actions: ActionSchema,
    initialize: WorkspaceCodeSchema.optional(),
    update: WorkspaceCodeSchema.optional(),
});

export const WorkspaceTextSchema = z.object({
    text: z.string(),
    position: PositionSchema,
    style: StyleSchema.extend({
        text: z.object({
            color: z.string(),
            size: z.string().regex(/^\d+(\.\d+)?(px|%)$/),
            weight: z.number(),
            family: z.string(),
            align: z.enum(['left', 'center', 'right']),
            decoration: z.enum(['none', 'underline', 'overline', 'line-through']),
            transform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']),
            overflow: z.enum(['clip', 'ellipsis', 'string']),
            wrap: z.enum(['wrap', 'nowrap', 'wrap-reverse']),
        }),
    }),
    actions: ActionSchema,
    initialize: WorkspaceCodeSchema.optional(),
    update: WorkspaceCodeSchema.optional(),
});

export const WorkspaceButtonSchema = z.object({
    text: z.string(),
    children: z.array(z.string()).default([]),
    position: PositionSchema,
    style: StyleSchema.extend({
        text: z.object({
            color: z.string(),
            size: z.string().regex(/^\d+(\.\d+)?(px|%)$/),
            weight: z.number(),
        }),
    }),
    actions: ActionSchema,
    initialize: WorkspaceCodeSchema.optional(),
    update: WorkspaceCodeSchema.optional(),
});

export const WorkspaceImageSchema = z.object({
    src: z.string(),
    children: z.array(z.string()).default([]),
    position: PositionSchema,
    style: StyleSchema.extend({
        image: z.object({
            fit: z.enum(['cover', 'contain', 'fill', 'none', 'scale-down']),
        }),
    }),
    actions: ActionSchema,
    initialize: WorkspaceCodeSchema.optional(),
    update: WorkspaceCodeSchema.optional(),
});

export const WorkspaceBoxSchema = z.object({
    children: z.array(z.string()).default([]),
    position: PositionSchema,
    style: StyleSchema,
    actions: ActionSchema,
    initialize: WorkspaceCodeSchema.optional(),
    update: WorkspaceCodeSchema.optional(),
});

export const WorkspaceInputSchema = z.object({
    value: z.any(),
    placeholder: z.any(),
    disabled: z.boolean(),

    position: PositionSchema,
    type: z.enum(['text', 'number', 'email', 'password', 'tel', 'url', 'search', 'date', 'time', 'datetime-local', 'month', 'week']),
    style: StyleSchema,
    actions: ActionSchema,
    initialize: WorkspaceCodeSchema.optional(),
    update: WorkspaceCodeSchema.optional(),
});

export type WorkspaceDisplay = z.infer<typeof WorkspaceDisplaySchema>;
export type WorkspaceCanvas = z.infer<typeof WorkspaceCanvasSchema>;
export type WorkspaceText = z.infer<typeof WorkspaceTextSchema>;
export type WorkspaceButton = z.infer<typeof WorkspaceButtonSchema>;
export type WorkspaceImage = z.infer<typeof WorkspaceImageSchema>;
export type WorkspaceBox = z.infer<typeof WorkspaceBoxSchema>;
export type WorkspaceInput = z.infer<typeof WorkspaceInputSchema>;

export const DisplayNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("display"), node: WorkspaceDisplaySchema }),
    z.object({ nodeType: z.literal("canvas"), node: WorkspaceCanvasSchema }),
    z.object({ nodeType: z.literal("text"), node: WorkspaceTextSchema }),
    z.object({ nodeType: z.literal("button"), node: WorkspaceButtonSchema }),
    z.object({ nodeType: z.literal("image"), node: WorkspaceImageSchema }),
    z.object({ nodeType: z.literal("box"), node: WorkspaceBoxSchema }),
    z.object({ nodeType: z.literal("input"), node: WorkspaceInputSchema }),
]);

export const DisplayNodeTypes = ["display", "canvas", "text", "button", "image", "box", "input"] as const;
export type DisplayNodeType = z.infer<typeof DisplayNodeSchemaUnion>["nodeType"];
export type StyleSchema = z.infer<typeof StyleSchema>;
export type ActionSchema = z.infer<typeof ActionSchema>;
export type PositionSchema = z.infer<typeof PositionSchema>;

/**
 * Type guard function that checks if a string is a valid DisplayNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid DisplayNodeType
 */
export function isDisplayNodeType(value: string): value is DisplayNodeType {
    return DisplayNodeTypes.includes(value as DisplayNodeType);
}