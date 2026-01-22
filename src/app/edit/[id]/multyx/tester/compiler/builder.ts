/* eslint-disable @typescript-eslint/restrict-template-expressions */
import { type BasisNodeType, isBasisNodeType, type WorkflowNode, type WorkspaceNode, type Parameter, WorkflowNodeInfo, type Variable, type ParameterType } from '@edit/reducer/types';
import { PACKAGE_JSON, TSCONFIG_JSON, DOCKERFILE, DOCKER_IGNORE, BUILDSPEC, ENGINE_INIT, HTML_ENTITY } from './consts';
import { type DeploymentConfiguration, File } from './types';
import { variableName, wrap } from './utils';

export interface BuildMetadata {
    variables: Map<string, string>; // Maps variableId to generated variable name
}

export class BuilderSuite {
    private frontend: {
        spaces: Record<string, string>;
        scripts: Record<string, string>;
    }

    private nodes: WorkspaceNode[];
    private config: DeploymentConfiguration;

    private buildData: {
        buildBasisNodes?: { code: string };
        buildWorkflowNodes?: { code: string };
    };

    constructor(nodes: { node: WorkspaceNode }[], config: DeploymentConfiguration) {
        this.frontend = {
            spaces: {},
            scripts: {}
        };
        this.nodes = nodes.map(node => node.node);
        this.config = config;
        this.buildData = {};
    }

    Parse() {
        // Initial parse if needed, currently workflow nodes are handled in GenerateWorkflowNodes
    }

    getBuildData() {
        return this.buildData;
    }

    private resolveTypeToCode(type: ParameterType): string {
        if (typeof type == "object") {
            return `${this.resolveTypeToCode(type.itemType)}[]`;
        }

        switch(type) {
            case "vector":
                return "{ x: number, y: number }";
            case "string":
                return "string";
            case "boolean":
                return "boolean";
            case "number":
                return "number";
            case "entity":
				return "_EntityRef";
            case "ui":
                return "_UiLike";
            case "team":
                return "_BaseTeamSchema";
            case "player":
                return "_PlayerSchema";
            case "agent":
                return "(_PlayerSchema | _BaseTeamSchema)";
            case "function":
                return "() => void";
            case "any":
                return "any";
            default:
                throw new Error(`Unknown type: ${type}`);
        }
    }

    private resolveParameter(param: Parameter, metadata: BuildMetadata): string {
        if (param.nodeType === "value") {
            if (param.isLiteral) {
                if (param.type === "string") {
                    return `"${param.value as string}"`;
                }
                if (param.type === "entity" || param.type === "ui") {
                    const entityNode = this.nodes.find(n => n.id === param.value && isBasisNodeType(n.nodeType)) as WorkspaceNode<BasisNodeType> | undefined;
                    if (entityNode) {
                        return `_engine.variables["${entityNode.id}"]`;
                    }
                }
                return String(param.value as number | boolean);
            } else {
                const params = param.parameters.map(p => this.resolveParameter(p, metadata)).join(", ");
                return `_operations.${param.type}.${param.operation}(${params})`;
            }
        } else if (param.nodeType === "variable") {
            const parts = param.variableId.split(".");
            for (let i = parts.length; i > 0; i--) {
                const prefix = parts.slice(0, i).join(".");
                if (metadata.variables.has(prefix)) {
                    const suffix = parts.slice(i);
                    const varCode = `_engine.variables["${prefix}"]`;
                    if (!suffix.length) return varCode;
                    const chain = suffix.map(part => `?.${part}`).join("");
                    return `${varCode}${chain}`;
                }
            }
            const uuid = parts[0];
            const suffix = parts.slice(1);
            const varCode = `_engine.variables["${uuid}"]`;
            if (!suffix.length) return varCode;
            const chain = suffix.map(part => `?.${part}`).join("");
            return `${varCode}${chain}`;
        } else if (param.nodeType === "list") {
            if (param.isLiteral) {
                const items = param.values.map(v => this.resolveParameter(v, metadata)).join(", ");
                return `[${items}]`;
            } else {
                const params = param.parameters.map(p => this.resolveParameter(p, metadata)).join(", ");
                return `_operations.list.${param.operation}(${params})`;
            }
        }
        return "undefined";
    }

    private buildNodeIR(node: WorkflowNode, metadata: BuildMetadata): string {
        // Register variables defined in this node
        if(node.variables) {
            for(const [id] of Object.entries(node.variables)) {
                if(!metadata.variables.has(id)) {
                    metadata.variables.set(id, id);
                }
            }
        }

        // Decorator node head, defines a function and maps input variables to function parameters
        if(node.type === "describe") {
            const funcVarId = node.parameters[0]?.nodeType === "variable" ? node.parameters[0].variableId : null;
            const funcName = funcVarId ? variableName(node.variables[funcVarId]?.name ?? "func") : "anonymous";
            
            if(funcVarId) {
                metadata.variables.set(funcVarId, funcVarId);
            }

            const inputVariableIds: string[] = [];
            if(node.schema) {
                let inputIdx = 0;
                for (const schemaInfo of node.schema) {
                    if (schemaInfo.isInput) {
                        const param = node.parameters[inputIdx + 1];
                        if (param && param.nodeType === "variable") {
                            inputVariableIds.push(param.variableId);
                        }
                        inputIdx++;
                    }
                }
            }

            // Body for function definition: maps "varId" to "varId" and "funcId.varId" to "varId"
            const defMetadata: BuildMetadata = { variables: new Map(metadata.variables) };
            if(funcVarId) {
                for(const varId of inputVariableIds) {
                    defMetadata.variables.set(varId, varId);
                    defMetadata.variables.set(`${funcVarId}.${varId}`, `${funcVarId}.${varId}`);
                }
            }
            const defBody = node.body ? node.body.map(child => this.buildNodeIR(child, defMetadata)).join("\n") : "";
            const setVars = inputVariableIds.map((varId) => `_engine.variables["${varId}"] = args["${varId}"];`).join("\n");
            
            const definition = `_engine.variables["${node.id}"] = async function ${funcName}(args: { [key: string]: any }, ${funcName}: { [key: string]: any } = {}) {\n${wrap(`const _engine = listenerProxy(_baseEngine);\n${setVars}\n${defBody}\nreturn {\n\tstop: () => _engine.stop()\n};`)}\n}`;
            
            return `${definition}`;
        }

        // Resolved parameters for node
        const params = node.parameters.map(p => this.resolveParameter(p, metadata));

        if(node.type === "create") {
            const spawnName = params[0];
            const entityId = node.metadata;
            
            // Resolve entity variable name if possible
            const entityNode = entityId ? this.nodes.find(n => n.id === entityId && isBasisNodeType(n.nodeType)) as WorkspaceNode<BasisNodeType> | undefined : undefined;
            const entityVarName = entityNode ? `_engine.variables["${entityNode.id}"]` : "undefined";

            // Build parameters object
            const schema = node.schema ?? [];
            const objProps = schema.map((field, i) => {
                const paramIdx = i + 1;
                const paramValue = params[paramIdx];
                return `"${field.name}": ${paramValue}`;
            }).join(", ");

            return `${spawnName} = _engine.create(${entityVarName}, { ${objProps} });`;
        }

        if (node.type === "createUi") {
            const spawnName = params[0];
            const uiTemplateId = node.metadata;
            const uiTemplateNode = uiTemplateId ? this.nodes.find(n => n.id === uiTemplateId && n.nodeType === "ui") as WorkspaceNode<"ui"> | undefined : undefined;
            const templateVarName = uiTemplateNode ? `_engine.variables["${uiTemplateNode.id}"]` : "undefined";
            return `${spawnName} = _engine.createUi(${templateVarName});`;
        }
        
        if(node.type === "start") {
            const spawnName = params[0];
            const funcNodeId = node.metadata;
            const funcNode = funcNodeId ? this.nodes.find(n => n.id === funcNodeId) as WorkflowNode | undefined : undefined;
            
            // Resolve function variable name
            const funcCall = funcNodeId ? `_engine.variables["${funcNodeId}"]` : "anonymous";

            // Build parameters object
            const schema = node.schema ?? [];
            const objProps = schema.map((field, i) => {
                const paramIdx = i + 1;
                const paramValue = params[paramIdx];

                // Use the variableId from the target describe node if available
                let key = field.id;
                if (funcNode && funcNode.parameters[i + 1]?.nodeType === "variable") {
                    key = (funcNode.parameters[i + 1] as Variable).variableId;
                }

                return `"${key}": ${paramValue}`;
            }).join(", ");

            return `${spawnName} = await ${funcCall}({ ${objProps} });`;
        }
        
        if(node.type === "stop") return `${params[0]}.stop();`;
        if(node.type === "set") return `${params[0]?.replaceAll("?", "")} = ${params[1]};`;
        if(node.type === "createVariable") {
            const spawnName = params[0];
            const initialValue = params[1] ?? "undefined";
            return `${spawnName} = ${initialValue};`;
        }
        if(node.type === "linkVariables") {
            return `_engine.gameUpdate(() => { ${params[0]} = ${params[1]}; });`;
        }
        if(node.type === "linkUiText") {
            return `_engine.gameUpdate(() => { _engine.setUiText(${params[0]}, ${params[1]}); });`;
        }
        
        if(node.type === "addTo") return `${params[1]?.replaceAll("?", "")} += ${params[0]};`;
        if(node.type === "subtractFrom") return `${params[1]?.replaceAll("?", "")} -= ${params[0]};`;
        if(node.type === "multiplyBy") return `${params[1]?.replaceAll("?", "")} *= ${params[0]};`;

        const info = WorkflowNodeInfo[node.type];

        // Make body spawn variables undefined
        const resolvedParams = node.parameters.map((p, i) => {
            // If the parameter is only used in body of the node
            if(info.parameters[i] && ("onlyBody" in info.parameters[i])) {
                // If it is a spawn variable, don't include it
                if((p as Variable)?.isSpawn) return "undefined";
            }

            let code = this.resolveParameter(p, metadata);

            // Wrap boolean conditions in an arrow function for reactivity
            if (i === 0 && ["trigger", "loopWhile", "if", "waitUntil"].includes(node.type)) {
                code = `() => ${code}`;
            }

            return code;
        });

        // If node has a body, add callback function to end of parameter list
        if(info.hasBody && node.body) {
            const spawnVars = node.parameters
                .filter((p): p is Variable => {
                    if(p.nodeType != "variable") return false;
                    if(p.isSpawn) return true;
                    if(p.ownerNodeId == node.id) return true;
                    return false;
                });
            
            const spawnParamNames = spawnVars.map(p => variableName(metadata.variables.get(p.variableId) ?? "item"));
            const spawnAssignments = spawnVars.map((p, i) => `_engine.variables["${p.variableId}"] = ${spawnParamNames[i]};`).join("\n");
            
            const bodyCode = node.body.map(child => this.buildNodeIR(child, metadata)).join("\n");
            resolvedParams.push(`async (${spawnParamNames.join(", ")}) => {\n${wrap(spawnAssignments + "\n" + bodyCode)}\n}`);
        }

        // Call _engine method with resolved parameters
        const isAsync = ["waitForSeconds", "waitForMilliseconds", "waitUntil", "loopFor", "loopWhile", "loopOverList", "loopForIndex", "loopOverPlayers", "if", "ifTouching"].includes(node.type);
        return `${isAsync ? "await " : ""}_engine.${node.type}(${resolvedParams.join(", ")});`;
    }

    GenerateBasisNodes() {
        const basisNodes = this.nodes.filter(node => isBasisNodeType(node.nodeType));
        const codeLines: string[] = [];

        for(const node of basisNodes) {
            const basisNode = node as WorkspaceNode<BasisNodeType>;

            if(node.nodeType == "entity") {
                codeLines.push(`_engine.variables["${basisNode.id}"] = _engine.registerEntity("${basisNode.id}");`);
            } else if (node.nodeType === "ui") {
                const uiTemplate = (basisNode as WorkspaceNode<"ui">).node;
                const uiPayload = {
                    id: basisNode.id,
                    type: uiTemplate.type ?? "text",
                    text: uiTemplate.text ?? "Text",
                    fontFamily: uiTemplate.fontFamily ?? "Inter",
                    fontSize: uiTemplate.fontSize ?? 24,
                    color: uiTemplate.color ?? "#ffffff",
                    backgroundColor: uiTemplate.backgroundColor ?? "#1e293b",
                    width: uiTemplate.width ?? 240,
                    height: uiTemplate.height ?? 80,
                    borderRadius: uiTemplate.borderRadius ?? 8,
                    padding: uiTemplate.padding ?? 8,
                    position: uiTemplate.position ?? { x: 0, y: 0 },
                    anchoredEntityId: uiTemplate.anchoredEntityId ?? undefined,
                };
                codeLines.push(`_engine.variables["${basisNode.id}"] = _engine.registerUi(${JSON.stringify(uiPayload)});`);
            } else if(node.nodeType == "team") {
                codeLines.push(`_engine.variables["${basisNode.id}"] = _engine.registerTeam("${basisNode.id}");`);
            } else if(node.nodeType == "player") {
                const schemaText = Object.entries(node.node.schema ?? {}).map(([name, type]) => `"${name}": ${this.resolveTypeToCode(type.type)}`).join(", ") ?? "";
                codeLines.push(`type _PlayerSchema = _BasePlayerSchema & Partial<{ ${schemaText} }>;`);
            }
        }

        this.buildData.buildBasisNodes = {
            code: codeLines.join("\n")
        };
    }

    GenerateWorkflowNodes() {
        const workflowNodes = this.nodes.filter((node): node is WorkflowNode => node.nodeType == "workflow");
        const metadata: BuildMetadata = {
            variables: new Map()
        };

        // Pre-register basis nodes in metadata
        const basisNodes = this.nodes.filter(node => isBasisNodeType(node.nodeType) || (node.nodeType == "workflow" && node.type =="describe"));
        for(const node of basisNodes) {
            if(node.nodeType == "workflow") {
                const funcVarId = node.parameters[0]?.nodeType === "variable" ? node.parameters[0].variableId : null;
                
                if(funcVarId) metadata.variables.set(funcVarId, funcVarId);
                metadata.variables.set(node.id, node.id);
            } else {
                const basisNode = node as WorkspaceNode<BasisNodeType>;
                metadata.variables.set(basisNode.id, basisNode.id);
            }
        }

        this.buildData.buildWorkflowNodes = {
            code: workflowNodes.map(node => this.buildNodeIR(node, metadata)).join("\n")
        };
    }

    GenerateFrontendFiles() {
        const files: File[] = [];

        const entityMapStr = this.nodes
            .filter(node => node.nodeType == "entity")
            .map(node => `"${node.id}"`)
            .join(",\n\t\t\t");
            
        const html = HTML_ENTITY
            .replaceAll("%ENTITY_LIST%", entityMapStr)
            .replaceAll("%GAME_ID%", this.config.gameId.toString())
            .replaceAll("%VERSION%", this.config.version);

        files.push(new File(html, "index.html", "client"));
        
        return files;
    }

    getEntityIds() {
        return this.nodes.filter(node => node.nodeType == "entity").map(node => node.id);
    }

    GenerateBackendFiles() {
        this.GenerateBasisNodes();
        this.GenerateWorkflowNodes();

        if(!this.buildData.buildBasisNodes || !this.buildData.buildWorkflowNodes) {
            throw new Error("Build data not found");
        }
        
        const buildspec = BUILDSPEC
            .replaceAll("$BUILD_NAME", "build-" + this.config.gameId)
            .replaceAll("$AWS_DEFAULT_REGION", "us-east-2")
            .replaceAll("$AWS_ACCOUNT_ID", "152767833004");

        const files: File[] = [];

        // Backend
        const precode = [
            ENGINE_INIT
        ];
        const postcode = [
            `_engine._startCallbacks();`
        ]

        const backendCode = [...precode, this.buildData.buildBasisNodes.code, this.buildData.buildWorkflowNodes.code, ...postcode].join("\n");
        files.push(new File(backendCode, "index.ts", "server"));
        files.push(new File(PACKAGE_JSON, "package.json", "server"));
        files.push(new File(TSCONFIG_JSON, "tsconfig.json", "server"));
        files.push(new File(DOCKERFILE, "Dockerfile", "server"));
        files.push(new File(DOCKER_IGNORE, ".dockerignore", "server"));
        files.push(new File(buildspec, "buildspec.yml", "server"));

        return files;
    }
}