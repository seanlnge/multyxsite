import { z } from "zod";

export const WorkspaceCodeSchema = z.object({
    uuid: z.string(),
    references: z.array(z.string()),
    language: z.enum(["ts", "js", "html", "css"]),
    async: z.boolean().default(false),
});

export type WorkspaceCode = z.infer<typeof WorkspaceCodeSchema>;