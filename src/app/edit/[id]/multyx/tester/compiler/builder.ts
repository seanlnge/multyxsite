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
                return "_EntitySchema";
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
                if (param.type === "vector") {
                    const val = param.value as { x: number; y: number };
                    return `_operations.vector.vector(${val.x}, ${val.y})`;
                }
                if (param.type === "string") {
                    return `"${param.value as string}"`;
                }
                if (param.type === "entity") {
                    const entityNode = this.nodes.find(n => n.id === param.value && isBasisNodeType(n.nodeType)) as WorkspaceNode<BasisNodeType> | undefined;
                    if (entityNode) {
                        return variableName(entityNode.node.name || "Entity");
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
                    const varName = metadata.variables.get(prefix)!;
                    const suffix = parts.slice(i).join(".");
                    return suffix ? `${varName}.${suffix}` : varName;
                }
            }
            return "unknownVar";
        } else if (param.nodeType === "list") {
            if (param.isLiteral) {
                const items = param.values.map(v => this.resolveParameter(v as Parameter, metadata)).join(", ");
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
            for(const [id, info] of Object.entries(node.variables)) {
                if(!metadata.variables.has(id)) {
                    metadata.variables.set(id, info.name);
                }
            }
        }

        // Decorator node head, defines a function and maps input variables to function parameters
        if(node.type === "describe") {
            const funcVarId = node.parameters[0]?.nodeType === "variable" ? node.parameters[0].variableId : null;
            const funcName = funcVarId ? variableName(node.variables[funcVarId]?.name ?? "func") : "anonymous";
            
            if(funcVarId) {
                metadata.variables.set(funcVarId, funcName);
            }

            const inputs: string[] = [];
            if(node.schema) {
                for (const schemaInfo of node.schema) {
                    if (schemaInfo.isInput) {
                        inputs.push(variableName(schemaInfo.name));
                    }
                }
            }

            // Body for function definition: maps "fieldName" to "fieldName" and "funcId.fieldName" to "fieldName"
            const defMetadata: BuildMetadata = { variables: new Map(metadata.variables) };
            if(funcVarId) {
                for(const input of inputs) {
                    defMetadata.variables.set(input, input);
                    defMetadata.variables.set(`${funcVarId}.${input}`, `${funcName}.${input}`);
                }
            }
            const defBody = node.body ? node.body.map(child => this.buildNodeIR(child, defMetadata)).join("\n") : "";
            const setVars = inputs.map((input) => `const ${input} = args["${input}"]; ${funcName}.${input} = ${input};`).join("\n");
            
            const definition = `async function ${funcName}(args: { [key: string]: any }, ${funcName}: { [key: string]: any } = {}) {\n${wrap(`const _engine = listenerProxy(_baseEngine);\n${setVars}\n${defBody}\nreturn {\n\tstop: () => _engine.stop()\n};`)}\n}`;
            
            return `${definition}`;
        }

        // Resolved parameters for node
        const params = node.parameters.map(p => this.resolveParameter(p, metadata));

        if(node.type === "create") {
            const spawnVar = node.parameters[0] as Variable;
            const setterPrefix = spawnVar.isSpawn ? "let " : "";
            const spawnName = params[0];
            const entityId = node.metadata;
            
            // Resolve entity variable name if possible
            const entityNode = entityId ? this.nodes.find(n => n.id === entityId && isBasisNodeType(n.nodeType)) as WorkspaceNode<BasisNodeType> | undefined : undefined;
            const entityVarName = entityNode ? variableName(entityNode.node.name || "Entity") : "undefined";

            // Build parameters object
            const schema = node.schema ?? [];
            const objProps = schema.map((field, i) => {
                const paramIdx = i + 1;
                const paramValue = params[paramIdx];
                return `"${field.name}": ${paramValue}`;
            }).join(", ");

            return `${setterPrefix}${spawnName} = _engine.create(${entityVarName}, { ${objProps} });`;
        }
        
        if(node.type === "start") {
            const spawnVar = node.parameters[0] as Variable;
            const setterPrefix = spawnVar.isSpawn ? "let " : "";
            const spawnName = params[0];
            const funcId = node.metadata;
            
            // Resolve function variable name
            const funcNode = funcId ? this.nodes.find(n => n.id === funcId && n.nodeType === "workflow" && n.type === "describe") as WorkflowNode | undefined : undefined;
            let funcVarName = "anonymous";
            if (funcNode) {
                const funcVar = funcNode.parameters[0] as Variable;
                funcVarName = variableName(funcNode.variables[funcVar.variableId]?.name ?? "func");
            }

            // Build parameters object
            const schema = node.schema ?? [];
            const objProps = schema.map((field, i) => {
                const paramIdx = i + 1;
                const paramValue = params[paramIdx];
                return `"${field.name}": ${paramValue}`;
            }).join(", ");

            return `${setterPrefix}${spawnName} = await ${funcVarName}({ ${objProps} });`;
        }
        
        if(node.type === "stop") return `${params[0]}.stop();`;
        if(node.type === "set") return `${params[0]} = ${params[1]};`;
        if(node.type === "addTo") return `${params[1]} += ${params[0]};`;
        if(node.type === "subtractFrom") return `${params[1]} -= ${params[0]};`;
        if(node.type === "multiplyBy") return `${params[1]} *= ${params[0]};`;
        if(node.type === "divideBy") return `${params[1]} /= ${params[0]};`;
        if(node.type === "setRemainder") return `${params[1]} %= ${params[0]};`;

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
            const spawnParams = node.parameters
                .filter(p => {
                    if(p.nodeType != "variable") return false;
                    if(p.isSpawn) return true;
                    if(p.ownerNodeId == node.id) return true;
                    return false;
                })
                .map(p => this.resolveParameter(p, metadata));
            
            const bodyCode = node.body.map(child => this.buildNodeIR(child, metadata)).join("\n");
            resolvedParams.push(`async (${spawnParams.join(", ")}) => {\n${wrap(bodyCode)}\n}`);
        }

        // Call _engine method with resolved parameters
        const isAsync = ["waitForSeconds", "waitForMilliseconds", "waitUntil"].includes(node.type);
        return `${isAsync ? "await " : ""}_engine.${node.type}(${resolvedParams.join(", ")});`;
    }

    GenerateBasisNodes() {
        const basisNodes = this.nodes.filter(node => isBasisNodeType(node.nodeType));
        const codeLines: string[] = [];

        for(const node of basisNodes) {
            const basisNode = node as WorkspaceNode<BasisNodeType>;
            const varName = variableName(basisNode.node.name || basisNode.nodeType);

            if(node.nodeType == "entity") {
                codeLines.push(`const ${varName} = _engine.registerEntity("${basisNode.id}");`);
            } else if(node.nodeType == "team") {
                codeLines.push(`const ${varName} = _engine.registerTeam("${basisNode.id}");`);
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
                const funcName = funcVarId ? variableName(node.variables[funcVarId]?.name ?? "func") : "anonymous";
                
                if(funcVarId) metadata.variables.set(funcVarId, funcName);
            } else {
                const basisNode = node as WorkspaceNode<BasisNodeType>;
                metadata.variables.set(basisNode.id, variableName(basisNode.node.name || basisNode.nodeType));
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

        const backendCode = [...precode, this.buildData.buildBasisNodes.code, this.buildData.buildWorkflowNodes.code].join("\n");
        files.push(new File(backendCode, "index.ts", "server"));
        files.push(new File(PACKAGE_JSON, "package.json", "server"));
        files.push(new File(TSCONFIG_JSON, "tsconfig.json", "server"));
        files.push(new File(DOCKERFILE, "Dockerfile", "server"));
        files.push(new File(DOCKER_IGNORE, ".dockerignore", "server"));
        files.push(new File(buildspec, "buildspec.yml", "server"));

        return files;
    }
}