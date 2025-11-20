import { BasisNodeType, DisplayNodeType, isBasisNodeType, isDisplayNodeType, isWorkflowNodeType, WorkflowNodeType, WorkspaceNode, WorkspaceState, WorkspaceTriggerCondition } from '~/app/edit/[id]/multyx/reducer/types';
import { VERIFY_FUNCTION, DISPLAY_LIFECYCLE, BrowserWebsocketObject, SERVER_CONSOLE_LOG_HANDLER, CLIENT_CONSOLE_LOG_HANDLER, CONTINUE_HANDLER, RUNTIME_ERROR_HANDLER } from './consts';
import { WorkflowTab, DisplayTab, isNodeType } from './types';
import { variableName, wrap } from './utils';
import ts from "typescript";

export class BuilderSuite {
    private frontend: {
        spaces: Record<string, string>;
        styles: Record<string, string>;
        scripts: Record<string, string>;
    }

    private nodes: Map<string, WorkspaceNode>;
    private codes: Map<string, string>;
    private gameId: number;

    private buildData: Partial<{
        parse: {
            basisNodes: Map<string, WorkspaceNode<BasisNodeType>>;
            workflowTabs: Map<string, WorkflowTab>;
            displayTabs: Map<string, DisplayTab>;
            clientUuid: string | undefined;
        };
        buildBasisNodes: {
            code: string;
        };
        buildWorkflowNodes: {
            code: string;
        };
        buildDisplayNodes: {
            code: string;
        };
    }>;

    constructor(nodes: WorkspaceNode[], codes: Map<string, string>, gameId: number) {
        this.frontend = {
            spaces: {},
            styles: {},
            scripts: {}
        };
        this.nodes = new Map(nodes.map(node => [node.nodeId, node]));
        this.codes = codes;
        this.buildData = {};
        this.gameId = gameId;
    }

    Parse() {
        const basisNodes = new Map<string, WorkspaceNode<BasisNodeType>>();
        const workflowNodes = new Map<string, WorkspaceNode<WorkflowNodeType>>();
        const displayNodes = new Map<string, WorkspaceNode<DisplayNodeType>>();

        const workflowInitiators = new Set<string>();
        const displayMainNodes = new Set<string>();

        let clientUuid: string | undefined;
        for(const [uuid, node] of this.nodes.entries()) {
            if(isBasisNodeType(node.nodeType)) {
                basisNodes.set(uuid, node as WorkspaceNode<BasisNodeType>);
                if(node.nodeType == "client") clientUuid = uuid;
                continue;
            }
            
            if(isWorkflowNodeType(node.nodeType)) {
                if(isNodeType(node, "trigger") || isNodeType(node, "receiver")) {
                    workflowInitiators.add(uuid);
                }
                workflowNodes.set(uuid, node as WorkspaceNode<WorkflowNodeType>);
                continue;
            }
            
            if(isDisplayNodeType(node.nodeType)) {
                if(isNodeType(node, "display")) {
                    displayMainNodes.add(uuid);
                }
                displayNodes.set(uuid, node as WorkspaceNode<DisplayNodeType>);
            }
        }

        const workflowTabs = new Map<string, WorkflowTab>();

        function getNodesInWorkflow(parentUuid: string, nodes: Map<string, WorkspaceNode<WorkflowNodeType>>) {
            const node = workflowNodes.get(parentUuid);
            if(!node) return [];
            nodes.set(parentUuid, node);

            if(isNodeType(node, "switch") || isNodeType(node, "race") || isNodeType(node, "random")) {
                for(const caseUuid of node.node.cases) getNodesInWorkflow(caseUuid, nodes);
            } else if(isNodeType(node, "sequential")) {
                for(const thenUuid of node.node.then) getNodesInWorkflow(thenUuid, nodes);
            } else if(!isNodeType(node, "signal")){
                if("then" in node.node && typeof node.node.then === "string") getNodesInWorkflow(node.node.then, nodes);
            }
        }
        
        for(const uuid of workflowInitiators) {
            const nodesInWorkflow = new Map<string, WorkspaceNode<WorkflowNodeType>>();
            getNodesInWorkflow(uuid, nodesInWorkflow);

            workflowTabs.set(uuid, {
                initiatorNode: workflowNodes.get(uuid)! as WorkspaceNode<"trigger" | "receiver">,
                nodes: nodesInWorkflow
            });
        }

        function getNodesInDisplay(parentUuid: string, nodes: Map<string, WorkspaceNode<DisplayNodeType>>) {
            const node = displayNodes.get(parentUuid);
            if(!node) return [];
            nodes.set(parentUuid, node);

            if(isNodeType(node, "display") || isNodeType(node, "box")) {
                for(const childUuid of node.node.children) getNodesInDisplay(childUuid, nodes);
            }
        }

        const displayTabs = new Map<string, DisplayTab>();
        for(const uuid of displayMainNodes) {
            const nodesInDisplay = new Map<string, WorkspaceNode<DisplayNodeType>>();
            getNodesInDisplay(uuid, nodesInDisplay);

            displayTabs.set(uuid, {
                mainNode: displayNodes.get(uuid)! as WorkspaceNode<"display">,
                nodes: nodesInDisplay
            });
        }

        this.buildData.parse = {
            basisNodes,
            workflowTabs,
            displayTabs,
            clientUuid
        };
    }

    GenerateBasisNodes() {
        if(!this.buildData.parse) {
            throw new Error("Parse data not found");
        }

        function developTeam(this: BuilderSuite, team: WorkspaceNode<"team">) {
            const teamCreate = `const ${team.nodeName} = new Multyx.MultyxTeam("${team.nodeName}");`;
            const refNode = `_multyx.nodes["${team.nodeId}"] = { type: "team", reference: ${team.nodeName} };`;
            const addBind = `const original = ${team.nodeName}.addClient.bind(${team.nodeName}); ${team.nodeName}.addClient = (...args) => { original(...args); _multyx.events["${team.nodeId}"].push({ state: "join", client: args[0] }); };`;
            const removeBind = `const original2 = ${team.nodeName}.removeClient.bind(${team.nodeName}); ${team.nodeName}.removeClient = (...args) => { original2(...args); _multyx.events["${team.nodeId}"].push({ state: "leave", client: args[0] }); };`;
            return `${teamCreate}\n(() => {\n\t${refNode}\n\t${addBind}\n\t${removeBind}\n})();`;
        }

        function developFunction(this: BuilderSuite, functionNode: WorkspaceNode<"function">) {
            const functionCreate = `${functionNode.node.code.async ? "async " : ""}function ${functionNode.nodeName}(${functionNode.node.parameters.map(p => p.name).join(", ")}) {`;
            const code = this.codes.get(functionNode.node.code.uuid) ?? "";
            const refNode = `_multyx.nodes["${functionNode.nodeId}"] = { type: "function", reference: ${functionNode.nodeName} };`;
            const refCode = `_multyx.codes["${functionNode.node.code.uuid}"] = ${functionNode.nodeName};`;
            return `${functionCreate}\n${wrap(code)}\n}\n${refNode}\n${refCode}`;
        }

        function developState(this: BuilderSuite, state: WorkspaceNode<"state">) {
            const codeString = this.codes.get(state.node.code.uuid) ?? "";
            const isAsync = state.node.code.async ? "async " : "";
            const stateFn = `_multyx.codes["${state.node.code.uuid}"] = ${isAsync}(${state.node.perClient ? "Client" : ""}) => {\n${wrap(codeString)}\n}`;
    
            const code = `_multyx.codes["${state.node.code.uuid}"]`;
            const baseChecker = `const v = ${isAsync ? "await " : ""}${code}(); if(v)_multyx.events["${state.nodeId}"].push({ state: v });`;
            const updater = state.node.perClient
                ? `multyx.all.clients.map(c => ({ state: ${code}(c), client: c })).filter(c => !!c.state).forEach(d => _multyx.events["${state.nodeId}"].push(d))`
                : baseChecker;
            const initializer = state.node.perClient
                ? ""
                : baseChecker;
    
            const parts = [
                `type: "state"`,
                `reference: _multyx.codes["${state.node.code.uuid}"]`,
                `update: () => {\n${wrap(updater)}\n}`,
                `initialize: () => {\n${wrap(initializer)}\n}`
            ];
    
            return `${stateFn}\n_multyx.nodes["${state.nodeId}"] = {\n${parts.join(",\n\t")}\n};`;
        }

        function developClient(this: BuilderSuite, client: WorkspaceNode<"client">) {
            const controller = client.node.controller.map(input =>
                `client.controller.listenTo("${input}", () => _multyx.events["${client.nodeId}"].push({ state: "${input}", client }));`
            );
    
            const initialization = [`() => {`,
                `\tmultyx.on(Multyx.Events.Connect, (client) => {`,
                `\t\t_multyx.events["${client.nodeId}"].push({ state: "join", client });`,
                `\t\t${controller.join("\n\t\t")}`,
                `\t});`,
                `\tmultyx.on(Multyx.Events.Disconnect, (client) => {`,
                `\t\t_multyx.events["${client.nodeId}"].push({ state: "leave", client });`,
                `\t});`,
                `}`
            ].join("\n");
    
            const parts = [
                `type: "client"`,
                `reference: "${client.nodeId}"`,
                `initialize: ${initialization}`,
            ];

            return `_multyx.nodes["${client.nodeId}"] = { ${parts.join(", ")} };`
        }

        const codeStrings: string[] = [];
        const nodes = this.buildData.parse!.basisNodes;
        for(const node of nodes.values()) {
            if(isNodeType(node, "team")) codeStrings.push(developTeam.call(this, node));
            else if(isNodeType(node, "function")) codeStrings.push(developFunction.call(this, node));
            else if(isNodeType(node, "state")) codeStrings.push(developState.call(this, node));
            else if(isNodeType(node, "client")) codeStrings.push(developClient.call(this, node));
        }

        this.buildData.buildBasisNodes = {
            code: codeStrings.join("\n")
        };
    }

    private GenerateWorkflowBody(tab: WorkflowTab) {
        const nodes = tab.nodes;
        function recurseWorkflow(this: BuilderSuite, node: WorkspaceNode<WorkflowNodeType> | undefined, triggerId: string, parentId: string, depth: number = 1): string {
            if(!node) return "";
            const first = `await _multyx.continue("${node.nodeId}", "${triggerId}", "${parentId}", ${depth});\n`;
            
            /**
             * Run each next in order
             */
            if(isNodeType(node, "sequential")) return first + node.node.then.reduce((a, c) => {
                const next = recurseWorkflow.call(this, nodes.get(c), triggerId, node.nodeId, depth + 1);
                return a + "\n" +next;
            }, "");

            /**
             * Generate switch statement with cases, call next on the case that matches the expression
             */
            if(isNodeType(node, "switch")) {
                const cases = first + node.node.cases.reduce((a, c) => {
                    const next = recurseWorkflow.call(this, nodes.get(c), triggerId, node.nodeId, depth + 1);
                    return a + "\n" + next;
                }, "");
                return `switch(${node.node.expression}) {\n${wrap(cases)}\n}`;
            }

            /**
             * Generate random number between 0 and total weight, loop through cases
             * and subtract the weight from the random number, if the random number is less than 0,
             * call next on that case
             */
            if(isNodeType(node, "random")) {
                const totalWeight = node.node.weight.reduce((a, c) => a + c, 0);
                const cases = first + node.node.cases.map((c, i) => {
                    const next = recurseWorkflow.call(this, nodes.get(c), triggerId, node.nodeId, depth + 1);
                    const weight = node.node.weight[i];
                    return `random -= ${weight}; if(random < 0) {\n${wrap(next)}\n}`;
                }).join("\n");
                return `(() => {\n\tconst random = Math.random() * ${totalWeight};\n${wrap(cases)}\n})();`;
            }

            /**
             * Store all cases into array with promise and next, call Promise.race on wrapped
             * promises that return the index of the resolved promise, call next on the resolved promise index
             */
            if(isNodeType(node, "race")) {
                const cases = first + '[' + node.node.cases.map(c => {
                    const next = recurseWorkflow.call(this, nodes.get(c), triggerId, node.nodeId, depth + 1);
                    return '\t' + next + ',';
                }).join("\n") + ']';
                return `(() => {\n\tconst promises = ${cases};\n\tconst index = await Promise.race(promises.map((p, i) => (async () => {\n\t\tawait p.fn();\n\t\treturn i; }) ));\n\tpromises[index].next();\n})();`;
            }

            const next = "then" in node.node && typeof node.node.then === "string" ? recurseWorkflow.call(this, nodes.get(node.node.then), triggerId, node.nodeId, isNodeType(node, "loop") || isNodeType(node, "if") ? depth + 1 : depth) : "";
            const ctx = "context" in node.node && node.node.context ? `const ${node.node.context.name} = ` : "";
            if(isNodeType(node, "if")) return first + `if(${node.node.expression}) {\n${wrap(next)}\n}`;
            if(isNodeType(node, "director")) return first + `(() => {\n\tconst c = ${node.node.sendExpression};\n\tif(Array.isArray(c)) c.forEach(cli => cli.setSpace("${node.node.displayId}"));\n\telse c.setSpace("${node.node.displayId}");\n})();\n${next}`;
            if(isNodeType(node, "switchCase")) return first + `case ${node.node.caseValue}: {\n${wrap(next)}\n\tbreak;\n}`;
            if(isNodeType(node, "raceCase")) return first + `{\n\tfn: _multyx.nodes["${node.node.functionUuid}"].reference,\n\tnext: (() => {\n${wrap(wrap(next))}\n\t}) }`;
            if(isNodeType(node, "call")) return first + `${ctx}await Promise.resolve(_multyx.nodes["${node.node.functionUuid}"].reference(${node.node.arguments.map(a => a.value).join(", ")}));\n${next}`;
            if(isNodeType(node, "loop")) return first + `for(const ${node.node.context.name} of ${node.node.iterableExpression}) {\n${wrap(next)}\n}`;
            if(isNodeType(node, "script")) return first + `${ctx}await Promise.resolve((() => {\n${wrap(this.codes.get(node.node.code.uuid) ?? "")}\n})());\n${next}`;
            
            if(isNodeType(node, "action")) {
                const action = node.node.action;
                const actionType = action.actionType;
                const args = action.arguments.map(a => a.value).join(", ");
                return first + `${ctx}await Promise.resolve(_multyx.nodes["${action.basisNode}"].reference["${actionType}"](${args}));\n${next}`;
            }

            return first;
        }
        
        return recurseWorkflow.call(this, tab.nodes.get(tab.initiatorNode.node.then ?? ""), tab.initiatorNode.nodeId, tab.initiatorNode.nodeId, 1);
    }

    GenerateWorkflowNodes() {
        if(!this.buildData.parse) {
            throw new Error("Parse data not found");
        }

        const codeStrings: string[] = [];
        const workflowTabs = this.buildData.parse.workflowTabs;
        for(const tab of workflowTabs.values()) {
            const nodeId = tab.initiatorNode.nodeId;

            if(isNodeType(tab.initiatorNode, "trigger")) {
                const trigger = tab.initiatorNode.node;

                // Get client from multyxData uuid or false if no client
                const involvesClient = (condition: WorkspaceTriggerCondition): string | undefined => {
                    const node = this.nodes.get(condition.uuid);
                    if(!node) return;

                    // Add client if necessary or signal to signals set
                    if(node.nodeType == "client") return condition.uuid;

                    // Add client if node is state and perClient is true
                    if(node.nodeType == "state" && (node.node as WorkspaceState).perClient) return condition.uuid;

                    return (condition.or && involvesClient(condition.or)) ?? (condition.and && involvesClient(condition.and)) ?? undefined;
                }
                const clientUuid = involvesClient(trigger.condition);

                const extraCode = clientUuid && trigger.context ? `const ${trigger.context.name} = _multyxData["${clientUuid}"].client;` : "";
                const triggerFn = `_multyx.codes["${nodeId}"] = async (_multyxData) => {\n${wrap(extraCode)}\n${wrap(this.GenerateWorkflowBody(tab))}\n}`;
        
                const parts = [
                    `reference: _multyx.codes["${nodeId}"]`,
                    `type: "trigger"`
                ];

                // If initialization trigger, call the trigger function before update loop
                if(trigger.condition.uuid === "multyx" && trigger.condition.state === "initialize") {
                    parts.push(`initialize: () => { _multyx.codes["${nodeId}"](); }`);
                } else {
                    parts.push(`update: () => { _multyx.verify(${JSON.stringify(trigger.condition)}).forEach(async data => { await _multyx.continue("${nodeId}", "${nodeId}", "multyx", 0); _multyx.codes["${nodeId}"](data) }); }`);
                }
        
                codeStrings.push(triggerFn, `_multyx.nodes["${nodeId}"] = { ${parts.join(", ")} }`);
            } else if(tab.initiatorNode.nodeType == "receiver") {
                const node = tab.initiatorNode.node as WorkspaceNode<"receiver">["node"];
                codeStrings.push(`multyx.on("${node.signalName}", async (${node.clientContext.name ?? "Client"}, ${node.context?.name ?? "Signal"}) => { await _multyx.continue("${nodeId}", "${nodeId}", "multyx", 0);\n${wrap(this.GenerateWorkflowBody(tab))}\n})`);
            }
        }

        this.buildData.buildWorkflowNodes = {
            code: codeStrings.join("\n")
        };
    }

    GenerateDisplayNodes() {
        if(!this.buildData.parse) {
            throw new Error("Parse data not found");
        }

        const displayTabs = this.buildData.parse.displayTabs;
        
        for(const [displayId, tab] of displayTabs.entries()) {
            const css: string[] = [];
            const js: string[] = [];
            
            // Build parent-child map based on position.parent
            const childrenMap = new Map<string, WorkspaceNode<DisplayNodeType>[]>();
            for(const [nodeId, node] of tab.nodes.entries()) {
                if(node.nodeType === 'display') continue; // Skip root display
                
                const position = (node.node as any).position;
                const parentId = position?.parent || displayId; // If no parent, it's a direct child of display
                
                if(!childrenMap.has(parentId)) {
                    childrenMap.set(parentId, []);
                }
                childrenMap.get(parentId)!.push(node);
            }
            
            // Generate HTML only for the root display node (it recursively includes children)
            const rootDisplayHtml = this.generateNodeHTML(tab.mainNode, childrenMap);
            
            // Generate CSS and JS for ALL nodes in the display
            for(const [nodeId, node] of tab.nodes.entries()) {
                const nodeCSS = this.generateNodeCSS(node);
                const nodeJS = this.generateNodeJS(node, displayId);
                
                if(nodeCSS) css.push(nodeCSS);
                if(nodeJS) js.push(nodeJS);
            }
            
            this.frontend.spaces[displayId] = rootDisplayHtml;
            this.frontend.styles[displayId] = css.join('\n');
            this.frontend.scripts[displayId] = js.join('\n');
        }
    }

    private generateNodeHTML(node: WorkspaceNode<DisplayNodeType>, childrenMap: Map<string, WorkspaceNode<DisplayNodeType>[]>): string {
        const id = `id="multyx-${node.nodeId}"`;
        const dataName = `data-node-name="${node.nodeName}"`;
        
        // Get children from the map based on this node's ID
        const children = childrenMap.get(node.nodeId) || [];
        const childrenHtml = children
            .sort((a, b) => {
                // Sort by zIndex for proper rendering order
                const aPos = (a.node as any).position;
                const bPos = (b.node as any).position;
                return (aPos?.zIndex || 0) - (bPos?.zIndex || 0);
            })
            .map(child => this.generateNodeHTML(child, childrenMap))
            .join('\n');
        
        if(isNodeType(node, "display")) {
            return `<div ${id} ${dataName} data-multyx-space="${node.nodeId}">\n${wrap(childrenHtml)}\n</div>`;
        }
        
        if(isNodeType(node, "box")) {
            return `<div ${id} ${dataName}>\n${wrap(childrenHtml)}\n</div>`;
        }
        
        if(isNodeType(node, "text")) {
            return `<span ${id} ${dataName}>${node.node.text}</span>`;
        }
        
        if(isNodeType(node, "button")) {
            const content = childrenHtml ? `\n${wrap(childrenHtml)}\n` : node.node.text;
            return `<button ${id} ${dataName}>${content}</button>`;
        }
        
        if(isNodeType(node, "input")) {
            const type = `type="${node.node.type}"`;
            const placeholder = node.node.placeholder ? `placeholder="${node.node.placeholder}"` : '';
            const value = node.node.value ? `value="${node.node.value}"` : '';
            const disabled = node.node.disabled ? 'disabled' : '';
            return `<input ${id} ${dataName} ${type} ${placeholder} ${value} ${disabled} />`;
        }
        
        if(isNodeType(node, "image")) {
            return `<img ${id} ${dataName} src="${node.node.src}" />${childrenHtml ? '\n' + childrenHtml : ''}`;
        }
        
        if(isNodeType(node, "canvas")) {
            return `<canvas ${id} ${dataName}></canvas>`;
        }
        
        return '';
    }

    private generateNodeCSS(node: WorkspaceNode<DisplayNodeType>): string {
        if(isNodeType(node, "display")) {
            return this.generateStyleCSS(node.nodeId, { style: node.node.style });
        }
        
        if(isNodeType(node, "box") || isNodeType(node, "text") || isNodeType(node, "button") || 
           isNodeType(node, "input") || isNodeType(node, "image") || isNodeType(node, "canvas")) {
            // Combine style and position CSS into a single selector
            return this.generateStyleCSS(node.nodeId, { style: node.node.style, position: node.node.position });
        }
        
        return '';
    }

    private generateStyleCSS(nodeId: string, options: {
        style: WorkspaceNode<DisplayNodeType>['node']['style'],
        position?: WorkspaceNode<Exclude<DisplayNodeType, 'display'>>['node']['position']
    }): string {
        let css = `#multyx-${nodeId} { `;
        
        // Add positioning if provided
        if(options.position) {
            const { anchor, x, y, width, height, zIndex, rotation } = options.position;
            
            // Calculate transform based on anchor
            const anchorTransforms: Record<string, string> = {
                'center': 'translate(-50%, -50%)',
                'left': 'translate(0, -50%)',
                'right': 'translate(-100%, -50%)',
                'top': 'translate(-50%, 0)',
                'bottom': 'translate(-50%, -100%)',
                'topleft': 'translate(0, 0)',
                'topright': 'translate(-100%, 0)',
                'bottomleft': 'translate(0, -100%)',
                'bottomright': 'translate(-100%, -100%)'
            };
            
            // Determine if we add or subtract offsets based on anchor
            // Right-aligned: subtract x offset, Bottom-aligned: subtract y offset
            const rightAligned = anchor.includes('right');
            const bottomAligned = anchor.includes('bottom');
            const xOperator = rightAligned ? '-' : '+';
            const yOperator = bottomAligned ? '-' : '+';
            
            const anchorPositions: Record<string, { left: string, top: string }> = {
                'center': { left: '50%', top: '50%' },
                'left': { left: '0%', top: '50%' },
                'right': { left: '100%', top: '50%' },
                'top': { left: '50%', top: '0%' },
                'bottom': { left: '50%', top: '100%' },
                'topleft': { left: '0%', top: '0%' },
                'topright': { left: '100%', top: '0%' },
                'bottomleft': { left: '0%', top: '100%' },
                'bottomright': { left: '100%', top: '100%' }
            };
            
            const pos = anchorPositions[anchor] ?? anchorPositions['center'];
            const transform = anchorTransforms[anchor] ?? anchorTransforms['center'];
            
            css += `position: absolute; `;
            css += `left: calc(${pos!.left} ${xOperator} ${x}); `;
            css += `top: calc(${pos!.top} ${yOperator} ${y}); `;
            css += `width: ${width}; `;
            css += `height: ${height}; `;
            
            if(rotation !== 0) {
                css += `transform: ${transform} rotate(${rotation}deg); `;
            } else {
                css += `transform: ${transform}; `;
            }
        }
        
        // Background
        const { background, border, opacity, zIndex, tailwind } = options.style;

        if(background) {
            css += `background-color: ${background.color}; `;
            if(background.opacity !== undefined && background.opacity !== 1) {
                // Convert hex to rgba if needed
                const bgOpacity = background.opacity;
                css += `background-color: ${this.hexToRgba(background.color, bgOpacity)}; `;
            }
        }
    
        // Border
        if(border) {
            css += `border: ${border.width} solid ${border.color}; `;
            css += `border-radius: ${border.radius}; `;
        }
        
        // Opacity
        if(opacity !== undefined && opacity !== 1) {
            css += `opacity: ${opacity}; `;
        }
        
        // Z-index
        if(zIndex !== undefined) {
            css += `z-index: ${zIndex}; `;
        }

        // Text styles (for text, button)
        if("text" in options.style && options.style.text) {
            const text = options.style.text;
            css += `color: ${text.color}; `;
            css += `font-size: ${text.size}; `;
            css += `font-weight: ${text.weight}; `;
            
            if("family" in text) css += `font-family: ${text.family}; `;
            if("align" in text) css += `text-align: ${text.align}; `;
            if("decoration" in text) css += `text-decoration: ${text.decoration}; `;
            if("transform" in text) css += `text-transform: ${text.transform}; `;
            if("overflow" in text) css += `text-overflow: ${text.overflow}; `;
            if("wrap" in text) css += `white-space: ${text.wrap === 'nowrap' ? 'nowrap' : 'normal'}; `;
        }
        
        // Image styles
        if("image" in options.style) css += `object-fit: ${options.style.image.fit}; `;
        
        // Tailwind (append as-is)
        if("tailwind" in options.style) css += options.style.tailwind + ' ';
        
        css += `}`;
        return css;
    }

    private hexToRgba(hex: string, alpha: number): string {
        // Simple hex to rgba converter
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    private generateNodeJS(node: WorkspaceNode<DisplayNodeType>, displayId: string): string {
        const jsLines: string[] = [];
        
        // Create node reference with sanitized variable name
        const varName = variableName(node.nodeName);
        jsLines.push(`const ${varName} = document.getElementById('multyx-${node.nodeId}');`);
        
        // For canvas, also create context reference
        if(isNodeType(node, "canvas")) {
            jsLines.push(`const ${varName}Ctx = ${varName}.getContext('2d');`);
        }
        
        // Generate initialize code
        if('initialize' in node.node && node.node.initialize) {
            const initCode = this.codes.get(node.node.initialize.uuid) ?? '';
            if(initCode) {
                jsLines.push(`// Initialize ${varName}`);
                jsLines.push(`_displayLifecycle.registerInitializer('${displayId}', () => {\n${wrap(initCode)}\n});`);
            }
        }
        
        // Generate update code with lifecycle registration
        if('update' in node.node && node.node.update) {
            const updateCode = this.codes.get(node.node.update.uuid) ?? '';
            if(updateCode) {
                jsLines.push(`// Update ${varName}`);
                jsLines.push(`_displayLifecycle.registerUpdate('${displayId}', () => {\n${wrap(updateCode)}\n});`);
            }
        }
        
        // Generate action event listeners
        if('actions' in node.node && node.node.actions) {
            const actions = node.node.actions as any;
            const actionMap: Record<string, string> = {
                'onClick': 'click',
                'onHover': 'mouseenter',
                'onFocus': 'focus',
                'onBlur': 'blur',
                'onMouseEnter': 'mouseenter',
                'onMouseLeave': 'mouseleave',
                'onMouseMove': 'mousemove',
                'onMouseDown': 'mousedown',
                'onMouseUp': 'mouseup'
            };
            
            for(const [actionName, eventName] of Object.entries(actionMap)) {
                const actionCodeRef = actions[actionName];
                if(actionCodeRef && actionCodeRef.uuid) {
                    const actionCode = this.codes.get(actionCodeRef.uuid) ?? '';
                    if(actionCode) {
                        jsLines.push(`${varName}.addEventListener('${eventName}', (event) => {\n${wrap(actionCode)}\n});`);
                    }
                }
            }
        }
        
        return jsLines.join('\n');
    }

    /**
     * Transpiles TypeScript code to JavaScript code
     * @param code The TypeScript code to transpile
     * @returns The JavaScript code
     */
    private transpileTsToJs(code: string): string {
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

    GenerateFrontendCodeForBrowser() {
        // Generate main index.html
        const htmlParts: string[] = [];
        htmlParts.push('<!DOCTYPE html>');
        htmlParts.push('<html lang="en">');
        htmlParts.push('<head>');
        htmlParts.push('    <meta charset="UTF-8">');
        htmlParts.push('    <meta name="viewport" content="width=device-width, initial-scale=1.0">');
        htmlParts.push('    <title>Multyx Game</title>');
        
        // CRITICAL: BrowserWebsocketObject must load FIRST to override WebSocket before multyx library loads
        htmlParts.push('    <script>');
        htmlParts.push(BrowserWebsocketObject);
        htmlParts.push('    </script>');
        
        // Now load multyx client library
        htmlParts.push('    <script src="/multyx/client.js"></script>');
        htmlParts.push('    <script>');
        htmlParts.push(CLIENT_CONSOLE_LOG_HANDLER);
        htmlParts.push('    </script>');
        
        htmlParts.push('    <style>');
        htmlParts.push('        body { margin: 0; padding: 0; overflow: hidden; }');
        htmlParts.push('        [data-multyx-space] { width: 100vw; height: 100vh; position: relative; }');
        
        // Include all CSS inline
        Object.values(this.frontend.styles).forEach(css => htmlParts.push(css));
        htmlParts.push('    </style>');

        htmlParts.push('</head>');
        htmlParts.push('<body>');
        
        // Include all display spaces
        Object.values(this.frontend.spaces).forEach(space => htmlParts.push(space));
        
        htmlParts.push('    <script>');
        htmlParts.push(`        const multyx = new Multyx({ port: 696969, secure: true, uri: "ongurt" });`);
        htmlParts.push('    </script>');
        htmlParts.push('    <script>');
        htmlParts.push(wrap(wrap(DISPLAY_LIFECYCLE)));
        htmlParts.push('    </script>');
        
        // Include all JS inline (transpiled)
        Object.values(this.frontend.scripts).forEach(js => {
            htmlParts.push('    <script>');
            htmlParts.push(this.transpileTsToJs(js).replaceAll("</script>", "<\\/script>"));
            htmlParts.push('    </script>');
        });
        
        htmlParts.push('</body>');
        htmlParts.push('</html>');
        
        const frontendCode = htmlParts.join('\n');
        return frontendCode;
    }

    /**
     * Generates the iframe code for the browser-emulated server code
     * @requires Previous build stages completed (parse, buildBasisNodes, buildWorkflowNodes)
     * @returns The iframe code to run the server
     */
    GenerateBackendCodeForBrowser() {
        if(!this.buildData.buildBasisNodes || !this.buildData.buildWorkflowNodes) {
            throw new Error("Build data not found");
        }

        // Backend
        const precode = [
            /* Intercept console.log to send messages to parent */SERVER_CONSOLE_LOG_HANDLER,
            /* Create server */`const multyx = new Multyx.MultyxServer(() => console.log("Game ${this.gameId} started at " + new Date().toISOString()));`,
            /* MultyxCreate native object container */`const _multyx:{codes:Record<string,Function>,nodes:Record<string,any>,events:Record<string, any[]>,verify:Function,continue:Function,getFrame:Function,breakpoints:Set<string>,paused:boolean,pauseNext:boolean}={codes:{},nodes:{},events:{},verify:() => {},continue:() => {},getFrame:() => multyx.lastFrame, breakpoints:new Set(), paused: false, pauseNext: false}`,
            /* Verify fn */VERIFY_FUNCTION,
            /* Continue handler */CONTINUE_HANDLER
        ];

        const loop = `multyx.on(Multyx.Events.Update,async _=>{\n\tif(_multyx.paused) return;\n\t_multyx.activeEvents={};\n\tObject.entries(_multyx.events).forEach(([key,events])=>{\n\t\t_multyx.activeEvents[key]=[...events];\n\t\tevents.length=0\n\t});\n\tfor(const n of Object.values(_multyx.nodes)) {\n\t\tawait n.update?.();\n\t}\n});`;

        const postcode = [
            `Object.keys(_multyx.nodes).forEach(k=>_multyx.events[k] = []);`,
            `Object.values(_multyx.nodes).forEach(n=>n.initialize?.());`,
        ];

        const backendCodeTS = [...precode, this.buildData.buildBasisNodes.code, this.buildData.buildWorkflowNodes.code, loop, ...postcode].join("\n");
        const backendCodeJS = this.transpileTsToJs(backendCodeTS).replaceAll("</script>", "<\\/script>");
        const iframeCode = `<html><body><script src="/multyx/server.js"></script><script>${RUNTIME_ERROR_HANDLER}</script><script>${backendCodeJS}</script></body></html>`;
        return iframeCode;
    }
}