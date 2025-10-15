import { randomUUID, variableName } from "../utils";
import type { WorkspaceCode, WorkspaceNode } from "./types";

const GenerateCode = (code: string, fromNode: string, uuid: string, codeName: string, language: "ts" | "js" | "html" | "css" = "ts") => ({
    code,
    initialCode: code,
    url: "",
    uuid,
    fromNode,
    persistent: false,
    codeName,
    references: [],
    language,
    async: false
});

export function createNode(nodeType: "team" | "state" | "function" | "trigger" | "display" | "signal" | "group", nodeName: string, workspaceId: number): { node: WorkspaceNode | undefined, codes: WorkspaceCode[] } {
    switch(nodeType) {
        case "function": {
            const nodeId = randomUUID();
            const codeUuid = randomUUID();
            const initCode = "// Function: " + nodeName + "\n// Add your function logic here\n\n";

            return {
                node: {
                    nodeId,
                    nodeType: "function" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        code: { uuid: codeUuid, references: [], language: "ts", async: false },
                        parameters: [],
                        returnType: "void"
                    }
                },
                codes: [GenerateCode(initCode, nodeId, codeUuid, "Function", "ts")]
            }
        }

        case "team": {
            const nodeId = randomUUID();
            const initializeCodeUuid = randomUUID();
            const joinCodeUuid = randomUUID();
            const leaveCodeUuid = randomUUID();
            const updateCodeUuid = randomUUID();

            // Generate interface name from node name
            const interfaceName = variableName(nodeName, true);

            return {
                node: {
                    nodeId,
                    nodeType: "team" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        events: {
                            initialize: { uuid: initializeCodeUuid, references: [], language: "ts", async: false },
                            join: { uuid: joinCodeUuid, references: [], language: "ts", async: false },
                            leave: { uuid: leaveCodeUuid, references: [], language: "ts", async: false },
                            update: { uuid: updateCodeUuid, references: [], language: "ts", async: false }
                        },
                        schema: `interface ${interfaceName}Schema {\n\tself: {\n\t\t// Define the schema for ${nodeName}.self\n\t};\n}`
                    }
                },
                codes: [
                    GenerateCode("// This code runs at the beginning\n// Add your initialization logic here", nodeId, initializeCodeUuid, "Initialize"),
                    GenerateCode("// This code runs when a client joins the team\n// Add your join logic here", nodeId, joinCodeUuid, "Join"),
                    GenerateCode("// This code runs when a client leaves the team\n// Add your leave logic here", nodeId, leaveCodeUuid, "Leave"),
                    GenerateCode("// This code runs every frame\n// Add your update logic here", nodeId, updateCodeUuid, "Update")
                ]
            }
        }

        case "state": {
            const nodeId = randomUUID();
            const codeUuid = randomUUID();

            return {
                node: {
                    nodeId,
                    nodeType: "state" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        code: { uuid: codeUuid, references: [], language: "ts", async: false },
                        perClient: false
                    }
                },
                codes: [
                    GenerateCode("// Add your state logic for " + nodeName + " here\n\nreturn true;", nodeId, codeUuid, "State")
                ]
            }
        }

        case "trigger": {
            const nodeId = randomUUID();
            const triggerCodeUuid = randomUUID();

            return {
                node: {
                    nodeId,
                    nodeType: "trigger" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        code: {uuid: triggerCodeUuid, references: [], language: "ts", async: false },
                        condition: {
                            positive: true,
                            and: null,
                            or: null,
                            uuid: "multyx",
                            state: "update"
                        },
                        triggerOn: "frame"
                    }
                },
                codes: [
                    GenerateCode("// Trigger: " + nodeName + "\n// Add your trigger logic here\n\n", nodeId, triggerCodeUuid, "Trigger")
                ]
            }
        }

        case "display": {
            const nodeId = randomUUID();
            const jsUuid = randomUUID();
            const htmlUuid = randomUUID();
            const cssUuid = randomUUID();

            return {
                node: {
                    nodeId,
                    nodeType: "display" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        code: { uuid: jsUuid, references: [], language: "js", async: false },
                        html: { uuid: htmlUuid, references: [], language: "html", async: false },
                        css: { uuid: cssUuid, references: [], language: "css", async: false }
                    }
                },
                codes: [
                    GenerateCode("// This code runs when the display is active\n// Add your frontend logic here\n\n", nodeId, jsUuid, "JavaScript", "js"),
                    GenerateCode("<div>\n\t<h1>This is the HTML displayed for this display!</h1>\n</div>", nodeId, htmlUuid, "HTML", "html"),
                    GenerateCode("h1 { color: blue; }", nodeId, cssUuid, "CSS", "css")
                ]
            }
        }
        
        case "signal": {
            const nodeId = randomUUID();
            return {
                node: {
                    nodeId,
                    nodeType: "signal" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        typeString: "string"
                    }
                },
                codes: [] // Signal nodes don't have code
            }
        }
        
        case "group": {
            const nodeId = randomUUID();
            return {
                node: {
                    nodeId,
                    nodeType: "group" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        title: nodeName,
                        description: undefined,
                        references: [] // Empty by default
                    }
                },
                codes: [] // Group nodes don't have code
            }
        }

        default: {
            return { node: undefined, codes: [] }
        }
    }
}