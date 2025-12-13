import { randomUUID, variableName } from "../utils";
import type { BasisNodeType, WorkflowNodeType, WorkspaceCode, WorkspaceNode, Value } from "./types";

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

const defaultValueParam = (): Value => ({
    nodeType: "value",
    type: "number",
    isLiteral: true,
    value: 0
});

const makeCodeRef = (fromNode: string, codeName: string, language: "ts" | "js" | "html" | "css" = "ts") => {
    const uuid = randomUUID();
    return {
        ref: { uuid, references: [], language, async: false },
        code: GenerateCode(`// ${codeName}\n`, fromNode, uuid, codeName, language),
    };
};

export function createBasisNode(nodeType: BasisNodeType, nodeName: string, workspaceId: number, nodeId?: string): { node: WorkspaceNode<BasisNodeType> | undefined, codes: WorkspaceCode[] } {
    const actualNodeId = nodeId ?? randomUUID();

    switch(nodeType) {
        case "team": {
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
            };
        }
        case "object": {
            const createCode = makeCodeRef(actualNodeId, `${nodeName}.create`);
            const updateCode = makeCodeRef(actualNodeId, `${nodeName}.update`);
            const destroyCode = makeCodeRef(actualNodeId, `${nodeName}.destroy`);
            return {
                node: {
                    nodeId: actualNodeId,
                    nodeType: "object" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        name: nodeName,
                        fields: [],
                        display: { type: "shape", shape: "square", color: "#888888" },
                        lifecycle: {
                            create: createCode.ref,
                            update: updateCode.ref,
                            destroy: destroyCode.ref,
                        },
                        methods: {},
                    }
                },
                codes: [createCode.code, updateCode.code, destroyCode.code],
            };
        }
        case "client": {
            return {
                node: {
                    nodeId: actualNodeId,
                    nodeType: "client" as const,
                    nodeName,
                    workspaceId,
                    node: {
                        controller: [],
                        schema: undefined,
                    }
                },
                codes: []
            };
        }
        default:
            return { node: undefined, codes: [] };
    }
}

export function createWorkflowNode<T extends WorkflowNodeType>(nodeType: T, workspaceId: number, then?: string, nodeName?: string, config?: Partial<WorkspaceNode<T>["node"]>, nodeIdParam?: string): WorkspaceNode<T> | undefined {
    const nodeId = nodeIdParam ?? randomUUID();

    switch(nodeType) {
        case "trigger": {
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Trigger",
                workspaceId,
                node: {
                    condition: (config as any)?.condition ?? defaultValueParam(),
                    then,
                }
            } as WorkspaceNode<T>;
        }
        case "loop": {
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Loop",
                workspaceId,
                node: {
                    iterateCount: (config as any)?.iterateCount ?? defaultValueParam(),
                    body: (config as any)?.body,
                    then,
                }
            } as WorkspaceNode<T>;
        }
        case "if": {
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "If",
                workspaceId,
                node: {
                    expression: (config as any)?.expression ?? defaultValueParam(),
                    body: (config as any)?.body,
                    then,
                }
            } as WorkspaceNode<T>;
        }
        case "script": {
            const { ref } = makeCodeRef(nodeId, nodeName ?? "Script", "ts");
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Script",
                workspaceId,
                node: {
                    code: ref,
                    then,
                }
            } as WorkspaceNode<T>;
        }
        case "action": {
            const actionConfig = (config as any)?.action as { basisType: "team" | "object" | "client"; basisNode: string; actionType: string; arguments: Value[] } | undefined;
            return {
                nodeId,
                nodeType,
                nodeName: nodeName ?? "Action",
                workspaceId,
                node: {
                    action: actionConfig ?? {
                        basisType: "team",
                        basisNode: "",
                        actionType: "",
                        arguments: [],
                    },
                    then,
                }
            } as WorkspaceNode<T>;
        }
        default:
            return undefined;
    }
}

export function createActionNode(
    basisType: "team" | "object" | "client",
    basisNodeId: string,
    basisNodeName: string,
    actionType: string,
    workspaceId: number,
    nodeName?: string,
    config?: Partial<WorkspaceNode<"action">["node"]>,
    then?: string
): { node: WorkspaceNode<"action"> | undefined, codes: WorkspaceCode[] } {
    const nodeId = randomUUID();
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
                    arguments: config?.action?.arguments ?? [],
                },
                then,
            }
        },
        codes: []
    };
}