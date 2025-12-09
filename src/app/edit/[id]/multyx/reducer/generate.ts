import { randomUUID, variableName } from "../utils";
import type { BasisNodeType, WorkflowNodeType, DisplayNodeType, WorkspaceCode, WorkspaceNode } from "./types";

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

export function createDisplayActionCode(
    nodeId: string,
    nodeName: string,
    actionName: string,
    codeUuid: string
): WorkspaceCode {
    const defaultCode = `// ${nodeName}.${actionName}\n// Add your ${actionName} handler here\n\n`;
    return {
        code: defaultCode,
        initialCode: defaultCode,
        url: "",
        uuid: codeUuid,
        fromNode: nodeId,
        persistent: false,
        codeName: `${nodeName}.${actionName}`,
        references: [],
        language: "js",
        async: false
    };
}

export function createBasisNode(nodeType: BasisNodeType, nodeName: string, workspaceId: number, nodeId?: string): { node: WorkspaceNode<BasisNodeType> | undefined, codes: WorkspaceCode[] } {
    switch(nodeType) {
        case "function": {
            const actualNodeId = nodeId ?? randomUUID();
            const codeUuid = randomUUID();
            const initCode = "// Function: " + nodeName + "\n// Add your function logic here\n\n";

            return {
                node: {
                    nodeId: actualNodeId,
                    nodeType: "function" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        code: { uuid: codeUuid, references: [], language: "ts", async: false },
                        parameters: [],
                        returnType: "void"
                    }
                },
                codes: [GenerateCode(initCode, actualNodeId, codeUuid, "Function", "ts")]
            }
        }

        case "team": {
            const actualNodeId = nodeId ?? randomUUID();

            // Generate interface name from node name
            const interfaceName = variableName(nodeName, true);

            return {
                node: {
                    nodeId: actualNodeId,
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
            const actualNodeId = nodeId ?? randomUUID();
            const codeUuid = randomUUID();

            return {
                node: {
                    nodeId: actualNodeId,
                    nodeType: "state" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        code: { uuid: codeUuid, references: [], language: "ts", async: false },
                        perClient: false
                    }
                },
                codes: [
                    GenerateCode("// Add your state logic for " + nodeName + " here\n\nreturn true;", actualNodeId, codeUuid, "State")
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
        nodeName: nodeName ?? "RaceCase",
        workspaceId,
        node: {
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
        nodeName: nodeName ?? "SwitchCase",
        workspaceId,
        node: {
            parentSwitchId,
            caseValue,
            isDefault,
            body: undefined,
            then: undefined,
        }
    };
}

export function createWorkflowNode<T extends WorkflowNodeType>(nodeType: T, workspaceId: number, then?: string, nodeName?: string, config?: Partial<WorkspaceNode<T>["node"]>, nodeIdParam?: string): WorkspaceNode<T> | undefined {
    const nodeId = nodeIdParam ?? randomUUID();
    
    switch(nodeType) {
        case "call": {
            const callConfig = config as Partial<WorkspaceNode<"call">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Call",
                workspaceId,
                node: {
                    functionUuid: callConfig?.functionUuid ?? (config as any)?.functionUuid ?? "",
                    arguments: [],
                    context: callConfig?.context ?? { type: "any", name: "Return" },
                    then: then
                }
            } as WorkspaceNode<T>;
        }

        case "switch": {
            const switchConfig = config as Partial<WorkspaceNode<"switch">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Switch",
                workspaceId,
                node: {
                    expression: switchConfig?.expression ?? "",
                    cases: []
                }
            } as WorkspaceNode<T>;
        }

        case "race": {
            const raceConfig = config as Partial<WorkspaceNode<"race">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Race",
                workspaceId,
                node: {
                    context: raceConfig?.context ?? { type: "number", name: "Time" },
                    cases: []
                }
            } as WorkspaceNode<T>;
        }

        case "trigger": {
            const triggerConfig = config as Partial<WorkspaceNode<"trigger">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Trigger",
                workspaceId,
                node: {
                    condition: triggerConfig?.condition ?? {
                        uuid: "multyx",
                        state: "update",
                        positive: true,
                        and: null,
                        or: null
                    },
                    triggerOn: triggerConfig?.triggerOn ?? "frame",
                    then: then,
                    workflowNodes: [],
                    context: triggerConfig?.context
                }
            } as WorkspaceNode<T>;
        }

        case "receiver": {
            const receiverConfig = config as Partial<WorkspaceNode<"receiver">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Receiver",
                workspaceId,
                node: {
                    signalName: receiverConfig?.signalName ?? "",
                    clientContext: receiverConfig?.clientContext ?? { name: "Client", type: "Client" },
                    context: receiverConfig?.context ?? { type: "any", name: "Signal" },
                    then: then,
                    workflowNodes: []
                }
            } as WorkspaceNode<T>;
        }

        case "random": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Random",
            workspaceId,
            node: {
                weight: then ? [1] : [],
                cases: then ? [then] : []
            }
        } as WorkspaceNode<T>;

        case "loop": {
            const loopConfig = config as Partial<WorkspaceNode<"loop">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Loop",
                workspaceId,
                node: {
                    iterableExpression: loopConfig?.iterableExpression ?? "",
                    context: loopConfig?.context ?? { name: "element", type: "any" },
                    body: loopConfig?.body,
                    then: then,
                }
            } as WorkspaceNode<T>;
        }

        case "if": {
            const ifConfig = config as Partial<WorkspaceNode<"if">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "If",
                workspaceId,
                node: {
                    expression: ifConfig?.expression ?? "",
                    body: ifConfig?.body,
                    then: then,
                }
            } as WorkspaceNode<T>;
        }

        case "director": {
            const directorConfig = config as Partial<WorkspaceNode<"director">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Director",
                workspaceId,
                node: {
                    displayId: directorConfig?.displayId ?? "",
                    sendExpression: directorConfig?.sendExpression ?? "",
                    then: then,
                }
            } as WorkspaceNode<T>;
        }

        case "script": {
            const codeUuid = randomUUID();
            const scriptConfig = config as Partial<WorkspaceNode<"script">["node"]> | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Script",
                workspaceId,
                node: {
                    code: { uuid: codeUuid, references: [], language: "ts", async: false },
                    context: scriptConfig?.context ?? { name: "Result", type: "any" },
                    then: then,
                }
            } as WorkspaceNode<T>;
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
    config?: Partial<WorkspaceNode<"action">["node"]>,
    then?: string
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
                action: {
                    basisType,
                    basisNode: basisNodeId,
                    actionType,
                    arguments: [],
                },
                then: then,
                context,
            }
        },
        codes: []
    };
}

// Helper functions to create default display node structures
const createDefaultPosition = () => ({
    anchor: 'center' as const,
    x: "0px",
    y: "0px",
    width: "100px",
    height: "100px",
    zIndex: 0,
    rotation: 0,
    parent: undefined,
});

const createDefaultStyle = () => ({
    background: {
        color: '#ffffff',
        opacity: 1,
    },
    border: {
        color: '#000000',
        width: "0px",
        radius: "0px",
    },
    opacity: 1,
    zIndex: 0,
    tailwind: '',
});

const createDefaultActions = () => ({
    onClick: undefined,
    onHover: undefined,
    onFocus: undefined,
    onBlur: undefined,
    onMouseEnter: undefined,
    onMouseLeave: undefined,
    onMouseMove: undefined,
    onMouseDown: undefined,
    onMouseUp: undefined,
});

export function createDisplayNode<T extends DisplayNodeType>(nodeType: T, workspaceId: number, nodeName?: string, nodeId?: string): WorkspaceNode<T> {
    const actualNodeId = nodeId ?? randomUUID();
    switch(nodeType) {
        case "display": return {
            nodeId: actualNodeId,
            nodeType,
            nodeName: nodeName ?? "Display",
            workspaceId,
            node: {
                children: [],
                style: createDefaultStyle(),
                actions: createDefaultActions(),
            }
        } as WorkspaceNode<T>;
        case "canvas": return {
            nodeId: actualNodeId,
            nodeType,
            nodeName: nodeName ?? "Canvas",
            workspaceId,
            node: {
                position: createDefaultPosition(),
                style: createDefaultStyle(),
                actions: createDefaultActions(),
            }
        } as WorkspaceNode<T>;
        case "text": return {
            nodeId: actualNodeId,
            nodeType,
            nodeName: nodeName ?? "Text",
            workspaceId,
            node: {
                text: "Text",
                position: createDefaultPosition(),
                style: {
                    ...createDefaultStyle(),
                    text: {
                        color: '#000000',
                        size: "16px",
                        weight: 400,
                        family: 'sans-serif',
                        align: 'left' as const,
                        decoration: 'none' as const,
                        transform: 'none' as const,
                        overflow: 'clip' as const,
                        wrap: 'wrap' as const,
                    }
                },
                actions: createDefaultActions(),
            }
        } as WorkspaceNode<T>;
        case "button": return {
            nodeId: actualNodeId,
            nodeType,
            nodeName: nodeName ?? "Button",
            workspaceId,
            node: {
                text: "Button",
                children: [],
                position: createDefaultPosition(),
                style: {
                    ...createDefaultStyle(),
                    text: {
                        color: '#000000',
                        size: "16px",
                        weight: 400,
                    }
                },
                actions: createDefaultActions(),
            }
        } as WorkspaceNode<T>;
        case "image": return {
            nodeId: actualNodeId,
            nodeType,
            nodeName: nodeName ?? "Image",
            workspaceId,
            node: {
                src: "",
                children: [],
                position: createDefaultPosition(),
                style: {
                    ...createDefaultStyle(),
                    image: {
                        fit: 'cover' as const,
                    }
                },
                actions: createDefaultActions(),
            }
        } as WorkspaceNode<T>;
        case "box": return {
            nodeId: actualNodeId,
            nodeType,
            nodeName: nodeName ?? "Box",
            workspaceId,
            node: {
                children: [],
                position: createDefaultPosition(),
                style: createDefaultStyle(),
                actions: createDefaultActions(),
            }
        } as WorkspaceNode<T>;
        case "input": return {
            nodeId: actualNodeId,
            nodeType,
            nodeName: nodeName ?? "Input",
            workspaceId,
            node: {
                value: null,
                placeholder: null,
                disabled: false,
                position: createDefaultPosition(),
                type: 'text' as const,
                style: createDefaultStyle(),
                actions: createDefaultActions(),
            }
        } as WorkspaceNode<T>;
    }
}