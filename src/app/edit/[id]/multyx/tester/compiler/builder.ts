import { BasisNodeType, isBasisNodeType, WorkflowNode, WorkspaceNode, Parameter, WorkflowNodeInfo, Variable, ParameterType } from '~/server/workspace/nodes';
import { PACKAGE_JSON, TSCONFIG_JSON, DOCKERFILE, DOCKER_IGNORE, BUILDSPEC, ENGINE_INIT, HTML_ENTITY } from './consts';
import { DeploymentConfiguration, File } from './types';
import { variableName, wrap } from './utils';

export interface BuildMetadata {
    variables: Map<string, string>; // Maps variableId to generated variable name
}

export class GameBuilderSuite {
    private nodes: WorkspaceNode[];
    private gameId: number;
    private entityImageUrls: Record<string, string>;

    private buildData: {
        buildBasisNodes?: { code: string };
        buildWorkflowNodes?: { code: string };
        buildDisplayNodes?: { code: string };
    };

    constructor(options: { nodes: WorkspaceNode[], gameId: number, entityImageUrls?: Record<string, string> }) {
        this.nodes = options.nodes;
        this.gameId = options.gameId;
        this.entityImageUrls = options.entityImageUrls ?? {};
        this.buildData = {};
    }

    Parse() {
        // Initial parse if needed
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
                    return `"${param.value}"`;
                }
                if (param.type === "entity") {
                    const entityNode = this.nodes.find(n => n.id === param.value && isBasisNodeType(n.nodeType)) as WorkspaceNode<BasisNodeType> | undefined;
                    if (entityNode) {
                        return variableName((entityNode.node as any).name || "Entity");
                    }
                }
                return String(param.value);
            } else {
                const params = param.parameters.map((p: Parameter) => this.resolveParameter(p, metadata)).join(", ");
                return `_operations.${param.type}.${param.operation}(${params})`;
            }
        } else if (param.nodeType === "variable") {
            // Check for explicit full ID mapping first (e.g. "funcVarId.fieldName")
            if (metadata.variables.has(param.variableId)) {
                return metadata.variables.get(param.variableId)!;
            }

            const parts = param.variableId.split(".");
            const baseId = parts[0]!;
            const field = parts[1];
            const varName = metadata.variables.get(baseId);
            return field ? `${varName}.${field}` : varName ?? "unknownVar";
        } else if (param.nodeType === "list") {
            if (param.isLiteral) {
                const items = param.values.map((v: any) => this.resolveParameter(v as Parameter, metadata)).join(", ");
                return `[${items}]`;
            } else {
                const params = param.parameters.map((p: Parameter) => this.resolveParameter(p, metadata)).join(", ");
                return `_operations.list.${param.operation}(${params})`;
            }
        }
        return "undefined";
    }

    private buildNodeIR(node: WorkflowNode, metadata: BuildMetadata, depth = 0): string {
        if (depth > 100) throw new Error("Maximum recursion depth exceeded in compiler");

        // Register variables defined in this node
        if(node.variables) {
            for(const [id, info] of Object.entries(node.variables) as [string, { name: string }][]) {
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

            // Body for function definition: maps "funcId.fieldName" to "fieldName"
            const defMetadata: BuildMetadata = { variables: new Map(metadata.variables) };
            if(funcVarId) {
                for(const input of inputs) {
                    defMetadata.variables.set(`${funcVarId}.${input}`, `${funcName}.${input}`);
                }
            }
            const defBody = node.body ? node.body.map((child: WorkflowNode) => this.buildNodeIR(child, defMetadata, depth + 1)).join("\n") : "";
            const setVars = inputs.map((input, index) => `${funcName}.${input} = args[${index}];`).join("\n");
            
            const definition = `async function ${funcName}(args: any[], ${funcName}: { [key: string]: any } = {}) {\n${wrap(`const _engine = listenerProxy(_baseEngine);\n${setVars}\n${defBody}\nreturn {\n\tstop: () => _engine.stop()\n};`)}\n}`;
            
            return `${definition}`;
        }

        // Resolved parameters for node
        const params = node.parameters.map((p: Parameter) => this.resolveParameter(p, metadata));

        if(node.type === "create") {
            const setterPrefix = (node.parameters[1]! as Variable).isSpawn ? "let " : "";
            return `${setterPrefix}${params[1]} = _engine.create(${params[0]}, ${params[2]});`;
        }
        
        // Nodes that do not utilize _engine methods
        if(node.type === "start") return `await ${params[0]}([${params.slice(1).join(", ")}]);`;
        if(node.type === "startAs") return `const ${params[1]} = await ${params[0]}([${params.slice(2).join(", ")}]);`;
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

            return this.resolveParameter(p, metadata);
        });

        // If node has a body, add callback function to end of parameter list
        if(info.hasBody && node.body) {
            const spawnParams = node.parameters
                .filter((p: Parameter) => {
                    if(p.nodeType != "variable") return false;
                    if(p.isSpawn) return true;
                    if(p.ownerNodeId == node.id) return true;
                    return false;
                })
                .map((p: Parameter) => this.resolveParameter(p, metadata));
            
            const bodyCode = node.body.map((child: WorkflowNode) => this.buildNodeIR(child, metadata, depth + 1)).join("\n");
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
            const varName = variableName((basisNode.node as any).name || basisNode.nodeType);

            if(node.nodeType == "entity") {
                codeLines.push(`const ${varName} = _engine.registerEntity("${basisNode.id}");`);
            } else if(node.nodeType == "team") {
                codeLines.push(`const ${varName} = _engine.registerTeam("${basisNode.id}");`);
            } else if(node.nodeType == "player") {
                const schemaText = Object.entries((basisNode.node as any).schema ?? {}).map(([name, type]: [string, any]) => `"${name}": ${this.resolveTypeToCode(type.type)}`).join(", ") ?? "";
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
                metadata.variables.set(basisNode.id, variableName((basisNode.node as any).name || basisNode.nodeType));
            }
        }

        this.buildData.buildWorkflowNodes = {
            code: workflowNodes.map(node => this.buildNodeIR(node, metadata)).join("\n")
        };
    }

    GenerateDisplayNodes() {
        this.buildData.buildDisplayNodes = { code: "" };
    }

    GenerateBackendCodeForBrowser(): string {
        if (!this.buildData.buildBasisNodes) this.GenerateBasisNodes();
        if (!this.buildData.buildWorkflowNodes) this.GenerateWorkflowNodes();

        const basisCode = this.buildData.buildBasisNodes?.code ?? "";
        const workflowCode = this.buildData.buildWorkflowNodes?.code ?? "";

        const browserEngineInit = ENGINE_INIT
            .replace('import _Multyx from "multyx";', 'const _Multyx = (window as any).Multyx;');

        const fullJsCode = [browserEngineInit, basisCode, workflowCode].join("\n");

        return `
<!DOCTYPE html>
<html>
<head>
    <title>Multyx Server Tester</title>
    <script src="/multyx/server.js"></script>
    <script>
        const originalLog = console.log;
        console.log = (...args) => {
            originalLog(...args);
            window.parent.postMessage({
                type: 'SERVER_CONSOLE_LOG',
                payload: args.map(arg => {
                    try { return typeof arg === 'object' ? JSON.stringify(arg) : String(arg); }
                    catch { return String(arg); }
                }).join(' ')
            }, '*');
        };

        window.onerror = (message, source, lineno, colno, error) => {
            window.parent.postMessage({
                type: 'IFRAME_RUNTIME_ERROR',
                message: message,
                stack: error?.stack,
                source: source,
                lineno: lineno,
                colno: colno
            }, '*');
            return true;
        };
    </script>
</head>
<body>
    <script>
        try {
            ${fullJsCode}
        } catch (err) {
            console.log("Runtime Error: " + (err as any).message);
            window.parent.postMessage({ type: 'IFRAME_RUNTIME_ERROR', message: (err as any).message, stack: (err as any).stack }, '*');
        }
    </script>
</body>
</html>`;
    }

    GenerateFrontendCodeForBrowser(): string {
        const entityMapStr = this.nodes
            .filter(node => node.nodeType == "entity")
            .map(node => `"${node.id}"`)
            .join(", ");

        const imageUrlsStr = JSON.stringify(this.entityImageUrls);

        let html = HTML_ENTITY
            .replaceAll("%ENTITY_LIST%", entityMapStr)
            .replaceAll("%GAME_ID%", this.gameId.toString())
            .replaceAll("%VERSION%", "tester");

        const injection = `
    <script>
        const originalLog = console.log;
        console.log = (...args) => {
            originalLog(...args);
            window.parent.postMessage({
                type: 'CLIENT_CONSOLE_LOG',
                payload: args.map(arg => {
                    try { return typeof arg === 'object' ? JSON.stringify(arg) : String(arg); }
                    catch { return String(arg); }
                }).join(' ')
            }, '*');
        };

        const entityImageUrls = ${imageUrlsStr};
        const checkEntities = setInterval(() => {
            if (typeof entities !== 'undefined') {
                clearInterval(checkEntities);
                for (const id in entities) {
                    if (entityImageUrls[id]) {
                        entities[id].src = entityImageUrls[id];
                    }
                }
            }
        }, 10);
    </script>`;

        return html.replace('</head>', injection + '\n</head>');
    }

    GenerateFrontendFiles(config: DeploymentConfiguration) {
        const files: File[] = [];

        const entityMapStr = this.nodes
            .filter(node => node.nodeType == "entity")
            .map(node => `"${node.id}"`)
            .join(",\n\t\t\t");
            
        const html = HTML_ENTITY
            .replaceAll("%ENTITY_LIST%", entityMapStr)
            .replaceAll("%GAME_ID%", config.gameId.toString())
            .replaceAll("%VERSION%", config.version);

        files.push(new File(html, "index.html", "client"));
        
        return files;
    }

    getEntityIds() {
        return this.nodes.filter(node => node.nodeType == "entity").map(node => node.id);
    }

    GenerateBackendFiles(config: DeploymentConfiguration) {
        this.GenerateBasisNodes();
        this.GenerateWorkflowNodes();

        if(!this.buildData.buildBasisNodes || !this.buildData.buildWorkflowNodes) {
            throw new Error("Build data not found");
        }
        
        const buildspec = BUILDSPEC
            .replaceAll("$BUILD_NAME", "build-" + config.gameId)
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