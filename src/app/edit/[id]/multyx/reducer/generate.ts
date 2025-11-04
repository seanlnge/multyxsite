import { randomUUID, variableName } from "../utils";
import type { BasisNode, BasisNodeType, WorkflowNode, WorkflowNodeType, WorkspaceCode, WorkspaceNode } from "./types";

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

export function createBasisNode(nodeType: BasisNodeType, nodeName: string, workspaceId: number): { node: BasisNode | undefined, codes: WorkspaceCode[] } {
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

            // Generate interface name from node name
            const interfaceName = variableName(nodeName, true);

            return {
                node: {
                    nodeId,
                    nodeType: "team" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        schema: `interface ${interfaceName}Schema {\n\tself: {\n\t\t// Define the schema for ${nodeName}.self\n\t};\n}`
                    }
                },
                codes: []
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

        case "display": {
            const nodeId = randomUUID();
            const codeUuid = randomUUID();
            const htmlUuid = randomUUID();
            const cssUuid = randomUUID();
            const initCode = "// Display code for " + nodeName + "\n";
            const initHtml = "<div id=\"" + variableName(nodeName, false) + "\"></div>";
            const initCss = "#" + variableName(nodeName, false) + " { width: 100%; height: 100%; }";

            return {
                node: {
                    nodeId,
                    nodeType: "display" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        code: { uuid: codeUuid, references: [], language: "js", async: false },
                        html: { uuid: htmlUuid, references: [], language: "html", async: false },
                        css: { uuid: cssUuid, references: [], language: "css", async: false }
                    }
                },
                codes: [
                    GenerateCode(initCode, nodeId, codeUuid, "Display", "js"),
                    GenerateCode(initHtml, nodeId, htmlUuid, "HTML", "html"),
                    GenerateCode(initCss, nodeId, cssUuid, "CSS", "css")
                ]
            }
        }

        default: {
            return { node: undefined, codes: [] }
        }
    }
}

export function createRaceCaseNode(
    parentRaceId: string,
    functionUuid: string,
    isDefault: boolean,
    workspaceId: number,
    nodeName?: string
): WorkspaceNode<"raceCase"> {
    return {
        nodeId: randomUUID(),
        nodeType: "raceCase",
        nodeName: nodeName || "RaceCase",
        workspaceId,
        node: {
            nodeName: nodeName || "RaceCase",
            parentRaceId,
            isDefault,
            functionUuid,
            then: undefined,
        }
    };
}

export function createSwitchCaseNode(
    parentSwitchId: string,
    caseValue: string | undefined,
    isDefault: boolean,
    workspaceId: number,
    nodeName?: string
): WorkspaceNode<"switchCase"> {
    return {
        nodeId: randomUUID(),
        nodeType: "switchCase",
        nodeName: nodeName || "SwitchCase",
        workspaceId,
        node: {
            nodeName: nodeName || "SwitchCase",
            parentSwitchId,
            caseValue,
            isDefault,
            then: undefined,
        }
    };
}

export function createWorkflowNode(nodeType: WorkflowNodeType, workspaceId: number, then?: string, nodeName?: string, config?: any): WorkflowNode | undefined {
    const nodeId = randomUUID();
    
    switch(nodeType) {
        case "call": return {
            nodeId,
            nodeType: "call" as const,
            nodeName: nodeName ?? "Call",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Call",
                functionUuid: config?.functionUuid ?? "",
                arguments: [],
                context: config?.context !== undefined ? config.context : { type: "any", name: "Return" },
                then: then
            }
        } as WorkflowNode<"call">;

        case "switch": return {
            nodeId,
            nodeType: "switch" as const,
            nodeName: nodeName ?? "Switch",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Switch",
                expression: config?.expression ?? "",
                cases: []
            }
        } as WorkflowNode<"switch">;

        case "race": return {
            nodeId,
            nodeType: "race" as const,
            nodeName: nodeName ?? "Race",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Race",
                context: config?.context ?? { type: "number", name: "Time" },
                cases: []
            }
        } as WorkflowNode<"race">;

        case "trigger": return {
            nodeId,
            nodeType: "trigger" as const,
            nodeName: nodeName ?? "Trigger",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Trigger",
                condition: {
                    uuid: "multyx",
                    state: "update",
                    positive: true,
                    and: null,
                    or: null
                },
                triggerOn: "frame" as const,
                then: then,
                workflowNodes: []
            }
        } as WorkflowNode<"trigger">;

        case "receiver": return {
            nodeId,
            nodeType: "receiver" as const,
            nodeName: nodeName ?? "Receiver",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Receiver",
                context: { type: "any", name: "Signal" },
                then: then,
                workflowNodes: []
            }
        } as WorkflowNode<"receiver">;

        case "random": return {
            nodeId,
            nodeType: "random" as const,
            nodeName: nodeName ?? "Random",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Random",
                weight: [],
                cases: []
            }
        } as WorkflowNode<"random">

        case "loop": return {
            nodeId,
            nodeType: "loop" as const,
            nodeName: nodeName ?? "Loop",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Loop",
                iterableExpression: config?.iterableExpression ?? "",
                context: config?.context ?? { name: "element", type: "any" },
                body: undefined,
                then: undefined,
            }
        } as WorkflowNode<"loop">;

        case "if": return {
            nodeId,
            nodeType: "if" as const,
            nodeName: nodeName ?? "If",
            workspaceId,
            node: {
                nodeName: nodeName ?? "If",
                expression: config?.expression ?? "",
                then: undefined,
            }
        } as WorkflowNode<"if">;

        case "director": return {
            nodeId,
            nodeType: "director" as const,
            nodeName: nodeName ?? "Director",
            workspaceId,
            node: {
                nodeName: nodeName ?? "Director",
                displayId: config?.displayId ?? "",
                then: undefined,
            }
        } as WorkflowNode<"director">;

        case "script": {
            const codeUuid = randomUUID();
            return {
                nodeId,
                nodeType: "script" as const,
                nodeName: nodeName ?? "Script",
                workspaceId,
                node: {
                    nodeName: nodeName ?? "Script",
                    code: { uuid: codeUuid, references: [], language: "ts", async: false },
                    context: config?.context !== undefined ? config.context : { name: "Result", type: "any" },
                    then: then,
                }
            } as WorkflowNode<"script">;
        }

        default: return undefined;
    }
}

export function createActionNode(
    basisType: "team" | "display" | "function" | "signal",
    basisNodeId: string,
    basisNodeName: string,
    actionType: string,
    workspaceId: number,
    nodeName?: string,
    config?: any
): { node: WorkspaceNode<"action"> | undefined, codes: WorkspaceCode[] } {
    const nodeId = randomUUID();
    
    // Determine context type based on action type
    let contextType = "void";
    if (actionType === "getClient") {
        contextType = "Client";
    }
    
    // Create default context if needed, or use config if provided
    let context: { name: string; type: string } | undefined;
    if (config?.context !== undefined) {
        context = config.context;
    } else if (contextType !== "void") {
        context = { name: "result", type: contextType };
    }
    
    return {
        node: {
            nodeId,
            nodeType: "action" as const,
            nodeName: nodeName ?? `${basisNodeName}.${actionType}`,
            workspaceId,
            node: {
                nodeName: nodeName ?? `${basisNodeName}.${actionType}`,
                action: {
                    basisType,
                    basisNode: basisNodeId,
                    actionType,
                    arguments: [],
                },
                then: undefined,
                context,
            }
        },
        codes: []
    };
}