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

export function createBasisNode(nodeType: BasisNodeType, nodeName: string, workspaceId: number): { node: WorkspaceNode<BasisNodeType> | undefined, codes: WorkspaceCode[] } {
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
            parentSwitchId,
            caseValue,
            isDefault,
            then: undefined,
        }
    };
}

export function createWorkflowNode<T extends WorkflowNodeType>(nodeType: T, workspaceId: number, then?: string, nodeName?: string, config?: any): WorkspaceNode<T> | undefined {
    const nodeId = randomUUID();
    
    switch(nodeType) {
        case "call": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Call",
            workspaceId,
            node: {
                functionUuid: config?.functionUuid ?? "",
                arguments: [],
                context: config?.context !== undefined ? config.context : { type: "any", name: "Return" },
                then: then
            }
        } as WorkspaceNode<T>;

        case "switch": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Switch",
            workspaceId,
            node: {
                expression: config?.expression ?? "",
                cases: []
            }
        } as WorkspaceNode<T>;

        case "race": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Race",
            workspaceId,
            node: {
                context: config?.context ?? { type: "number", name: "Time" },
                cases: []
            }
        } as WorkspaceNode<T>;

        case "trigger": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Trigger",
            workspaceId,
            node: {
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
        } as WorkspaceNode<T>;

        case "receiver": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Receiver",
            workspaceId,
            node: {
                signalName: config?.signalName ?? "",
                clientContext: { name: config?.clientContext?.name ?? "Client", type: "Client" },
                context: { type: config?.context?.type ?? "any", name: config?.context?.name ?? "Signal" },
                then: then,
                workflowNodes: []
            }
        } as WorkspaceNode<T>;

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

        case "sequential": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Sequential",
            workspaceId,
            node: {
                then: then ? [then] : []
            }
        } as WorkspaceNode<T>;

        case "loop": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Loop",
            workspaceId,
            node: {
                iterableExpression: config?.iterableExpression ?? "",
                context: config?.context ?? { name: "element", type: "any" },
                then: then,
            }
        } as WorkspaceNode<T>;

        case "if": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "If",
            workspaceId,
            node: {
                expression: config?.expression ?? "",
                then: then,
            }
        } as WorkspaceNode<T>;

        case "director": return {
            nodeId,
            nodeType,
            nodeName: nodeName ?? "Director",
            workspaceId,
            node: {
                displayId: config?.displayId ?? "",
                then: then,
            }
        } as WorkspaceNode<T>;

        case "script": {
            const codeUuid = randomUUID();
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Script",
                workspaceId,
                node: {
                    code: { uuid: codeUuid, references: [], language: "ts", async: false },
                    context: config?.context !== undefined ? config.context : { name: "Result", type: "any" },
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
    config?: any,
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

export function createDisplayNode<T extends DisplayNodeType>(nodeType: T, workspaceId: number, nodeName?: string): WorkspaceNode<T> {
    const nodeId = randomUUID();
    switch(nodeType) {
        case "display": return {
            nodeId,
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
            nodeId,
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
            nodeId,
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
            nodeId,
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
            nodeId,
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
            nodeId,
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
            nodeId,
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