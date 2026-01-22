import { BuilderSuite } from "./builder";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import ts from "typescript";
import { CLIENT_CONSOLE_LOG_HANDLER, CLIENT_WEBSOCKET_STUB, RUNTIME_ERROR_HANDLER, SERVER_CONSOLE_LOG_HANDLER } from "./stubs";

function transpileTsToJs(code: string): string {
    const result = ts.transpileModule(code, {
        compilerOptions: {
            target: ts.ScriptTarget.ES2020,
            module: ts.ModuleKind.ESNext,
            strict: true,
        },
        reportDiagnostics: true,
    });
    return result.outputText;
}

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
} | null {
    const builder = new BuilderSuite(
        workspaceNodes.map(node => ({ node: node })),
        {
            gameId,
            version: "compiler",
            vCPU: "1",
            gbRAM: "1",
            terminationMinutes: 10,
            maxPlayers: 10,
            forceSignIn: false
        }
    );
    console.log(JSON.stringify(workspaceNodes.map(node => ({ workspaceId: 69, nodeId: node.id, node, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })), null, 4));

    const frontendFiles = builder.GenerateFrontendFiles();
    const backendFiles = builder.GenerateBackendFiles();

    const generatedBackendCode = backendFiles.find(file => file.name === "index.ts")?.content;
    if(!generatedBackendCode) return null;

    const serverStubs = [
        RUNTIME_ERROR_HANDLER,
        SERVER_CONSOLE_LOG_HANDLER,
        "const _Multyx = Multyx;"
    ].join("\n");
    const backendCodeJS = transpileTsToJs(serverStubs + "\n" + (generatedBackendCode.replaceAll(/^import .*$/gm, "")));
    const backendCode = `<html><body><script src="/multyx/server.js"></script><script>${backendCodeJS}</script></body></html>`;

    const generatedFrontendCode = frontendFiles.find(file => file.name === "index.html")?.content;
    if(!generatedFrontendCode) return null;
    
    const multyxScript = `<script src="https://cdn.jsdelivr.net/npm/multyx-client@latest/multyx.js"></script>`;

    const clientStubs = [
        `<script>${CLIENT_WEBSOCKET_STUB}</script>`,
        `<script src="/multyx/client.js"></script>`,
        `<script>\n${CLIENT_CONSOLE_LOG_HANDLER}\n</script>`,
        `<script>const ENTITY_IMAGE_URL_MAP = JSON.parse(\`${JSON.stringify(entityImageUrls)}\`);</script>`
    ].join("\n");
    const frontendCode = generatedFrontendCode
        // Take out multyx-client CDN script and replace with client stubs
        .replaceAll(multyxScript, clientStubs)

        // Replaces image CDN URL with local entity image URL
        .replaceAll(/image\.src\s*=\s*"https:\/\/d35vyw9s0rf6pr\.cloudfront\.net\/.*?"\s*\+\s*id\s*\+\s*"\.png";/g, "image.src = ENTITY_IMAGE_URL_MAP[id];");

    return { frontendCode, backendCode };
};