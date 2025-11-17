import { BuilderSuite } from "./builder";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";

/**
 * Compiles the workspace nodes and codes into a frontend and backend code
 * Follows the same logic as buildNodeflow lambda function, but with browser-stubs
 * @param workspaceNodes 
 * @param codes Map between code UUID and code content
 * @param gameId The game ID
 */
export default function compile(workspaceNodes: WorkspaceNode[], codes: Map<string, string>, gameId: number): {
    frontendCode: string;
    backendCode: string;
} {
    const builder = new BuilderSuite(workspaceNodes, codes, gameId);
    builder.Parse();
    builder.GenerateBasisNodes();
    builder.GenerateWorkflowNodes();
    builder.GenerateDisplayNodes();
    
    const backendCode = builder.GenerateBackendCodeForBrowser();
    const frontendCode = builder.GenerateFrontendCodeForBrowser();

    return { frontendCode, backendCode };
};