import { GameBuilderSuite } from "./game_builder";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";

/**
 * Compiles the workspace nodes into a frontend and backend code
 * Follows the same logic as buildNodeflow lambda function, but with browser-stubs
 * @param workspaceNodes 
 * @param gameId The game ID
 * @param entityImageUrls Map between entity nodeId and image URL
 */
export default function compile(workspaceNodes: WorkspaceNode[], gameId: number, entityImageUrls: Record<string, string>): {
    frontendCode: string;
    backendCode: string;
} {
    const builder = new GameBuilderSuite({ nodes: workspaceNodes, gameId, entityImageUrls });
    builder.Parse();
    builder.GenerateBasisNodes();
    builder.GenerateWorkflowNodes();
    builder.GenerateDisplayNodes();
    
    const backendCode = builder.GenerateBackendCodeForBrowser();
    const frontendCode = builder.GenerateFrontendCodeForBrowser();

    return { frontendCode, backendCode };
};