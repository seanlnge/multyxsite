import { z, type ZodType } from "zod";
import { ParameterValueSchema, ParameterValue } from "./value";

// Recursive value node types used by workflow parameter expressions
export type ParameterAgent = (
    | { name: "agentFromId"; parameters: [ParameterValue]; }
    | { name: "agentLiteral"; parameters: [string]; }
) & { nodeType: "agent" };

export const ParameterAgentSchema: ZodType<ParameterAgent> = z.lazy(() => z.discriminatedUnion("name", [
    z.object({
        name: z.literal("agentFromId"),
        parameters: z.tuple([ParameterValueSchema]),
    }),
    z.object({
        name: z.literal("agentLiteral"),
        parameters: z.tuple([z.string()])
    })
]).and(z.object({ nodeType: z.literal("agent") })));

export type ParameterAgentFromId = Extract<ParameterAgent, { name: "agentFromId" }>;
export type ParameterAgentLiteral = Extract<ParameterAgent, { name: "agentLiteral" }>;