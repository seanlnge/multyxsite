import { z } from "zod";
import { ParameterValueSchema } from "./parameters/value";
import { ParameterAgentSchema } from "./parameters/agent";

export * from "./parameters/agent";
export * from "./parameters/value";

export const ParameterNodeSchema = z.union([
    ParameterValueSchema,
    ParameterAgentSchema,
]);