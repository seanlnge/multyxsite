import { z } from "zod";

export const CodeSchema = z.object({
    uuid: z.string(),
    references: z.array(z.string()),
    language: z.enum(["ts", "js", "html", "css"]),
    async: z.boolean().default(false),
});

export type Code = z.infer<typeof CodeSchema>;