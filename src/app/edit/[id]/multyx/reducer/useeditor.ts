import { useCallback, useReducer, useRef } from "react";
import { WorkspaceTrigger, WorkspaceInteractive, WorkspaceFunction, WorkspaceSpace } from "~/lib/templates";
import { WorkspacePluginList, WorkspacePlugin } from "~/lib/types";
import { WorkspaceNode } from "~/server/db/schema";
import { getAllCodes, randomUUID } from "../utils";
import { EditorAction, EditorState, WorkspaceCode } from "./types";
import { addDeletion, createNodeHash, getAllCodesFromNode } from "./changes";
import { api } from "~/trpc/react";

// Internal reducer function
function editorReducer(state: EditorState, action: EditorAction): EditorState {
    console.log(action.type);

    switch (action.type) {
        case "clear":
            return { ...state, error: undefined, success: undefined };
        
        case "error":
            return { ...state, error: action.payload ?? "There was an error with that request" };
        
        case "success":
            return { ...state, success: action.payload ?? "Successfully completed request" };
        
        case "saved":
            return { ...state, saving: false, success: "Your code was saved successfully" };
        
        case "edit": {
            const { codeUuid, code } = action.payload;
            if (!state.codes[codeUuid]) return state;

            state.codes[codeUuid].code = code;
            
            // Add to code updates for new save system
            const updatedCodeUpdates = new Set(state.codeUpdates);
            updatedCodeUpdates.add(codeUuid);
            
            return { 
                ...state,
                codeUpdates: updatedCodeUpdates,
            };
        }
        
        case "loaded": {
            const { codeUuid, code } = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return { ...state, error: "File was not found" };
            
            const updatedCodes = { ...state.codes };
            updatedCodes[codeUuid] = { ...codeObject, code, initialCode: code };
            
            return { ...state, codes: updatedCodes };
        }
        
        case "delete": {
            const nodeId = action.payload;
            if (!(nodeId in state.nodes)) return state;
            
            const nodeToDelete = state.nodes[nodeId];
            if (!nodeToDelete) return state;
            
            const updatedNodes = { ...state.nodes };
            delete updatedNodes[nodeId];
            
            // Get all codes associated with the deleted node
            const codesToDelete = getAllCodes(nodeToDelete).map(code => code.uuid);
            
            // Remove the codes from the codes record
            const updatedCodes = { ...state.codes };
            codesToDelete.forEach(codeUuid => {
                delete updatedCodes[codeUuid];
            });
            
            // Remove the node from openNodes
            const updatedOpenNodes = new Set(state.openNodes);
            updatedOpenNodes.delete(nodeId);
            
            // Remove associated codes from openCodes
            const updatedOpenCodes = new Set(state.openCodes);
            codesToDelete.forEach(codeUuid => {
                updatedOpenCodes.delete(codeUuid);
            });
            
            // Clear currentNode if it was the deleted node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = undefined;
            }
            
            // Clear currentCode if it was one of the deleted codes
            let updatedCurrentCode = state.currentCode;
            if (state.currentCode && codesToDelete.includes(state.currentCode.uuid)) {
                updatedCurrentCode = undefined;
            }
            
            // Track the deletion using the new system
            let updatedChangeTracker = addDeletion(
                state.changeTracker,
                "node",
                nodeId
            );
            
            // Track code deletions
            codesToDelete.forEach(codeUuid => {
                updatedChangeTracker = addDeletion(
                    updatedChangeTracker,
                    "code",
                    codeUuid
                );
            });
            
            // Add to node deletions for new save system
            const updatedNodeDeletions = new Set(state.nodeDeletions);
            updatedNodeDeletions.add(nodeId);
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                openNodes: updatedOpenNodes,
                openCodes: updatedOpenCodes,
                currentNode: updatedCurrentNode,
                currentCode: updatedCurrentCode,
                changeTracker: updatedChangeTracker,
                nodeDeletions: updatedNodeDeletions,
            };
        }
        
        case "createNode": {
            const { nodeType, nodeName } = action.payload;
            const nodeId = randomUUID();
            const codeUuid = randomUUID();
            
            // Create initial code content based on node type
            let initialCode = "";
            if (nodeType === "function") {
                initialCode = `// Function: ${nodeName}\n// Add your function logic here\n\n`;
            } else if (nodeType === "interactive") {
                initialCode = `// Interactive: ${nodeName}\n// Add your interactive logic here\n\n`;
            } else if (nodeType === "trigger") {
                initialCode = `// Trigger: ${nodeName}\n// Add your trigger logic here\n\n`;
            } else if (nodeType === "space") {
                initialCode = `// Space: ${nodeName}\n// Add your frontend code here\n\n`;
            }
            
            // Create the code for the node
            const newCode: WorkspaceCode = {
                code: initialCode,
                initialCode: initialCode,
                url: "",
                uuid: codeUuid,
                fromNode: nodeId,
                persistent: false,
                codeName: nodeType == "interactive" ? "Initialize" : nodeType == "function" ? "Function" : nodeType == "trigger" ? "Trigger" : "JavaScript",
                references: [],
                language: "ts"
            };
            
            // Create the new node based on type
            let newNode: WorkspaceNode;
            
            if (nodeType === "function") {
                newNode = {
                    nodeId,
                    nodeType: "function" as const,
                    nodeName,
                    workspaceId: state.gameId,
                    node: {
                        code: { uuid: codeUuid, references: [] },
                        parameters: [],
                        returnType: "void"
                    }
                } as any;
            } else if (nodeType === "interactive") {
                const initializeCodeUuid = randomUUID();
                const joinCodeUuid = randomUUID();
                const leaveCodeUuid = randomUUID();
                const updateCodeUuid = randomUUID();
                
                // Create the event codes
                const initializeCode: WorkspaceCode = {
                    code: "// Interactive: " + nodeName + "\n// Add your interactive logic here\n\n",
                    initialCode: "// Interactive: " + nodeName + "\n// Add your interactive logic here\n\n",
                    url: "",
                    uuid: initializeCodeUuid,
                    fromNode: nodeId,
                    persistent: false,
                    codeName: "Initialize",
                    references: [],
                    language: "ts"
                };
                
                const joinCode: WorkspaceCode = {
                    code: "// Handle client joining\n// Add your join logic here",
                    initialCode: "// Handle client joining\n// Add your join logic here",
                    url: "",
                    uuid: joinCodeUuid,
                    fromNode: nodeId,
                    persistent: false,
                    codeName: "Join",
                    references: [],
                    language: "ts"
                };
                
                const leaveCode: WorkspaceCode = {
                    code: "// Handle client leaving\n// Add your leave logic here",
                    initialCode: "// Handle client leaving\n// Add your leave logic here",
                    url: "",
                    uuid: leaveCodeUuid,
                    fromNode: nodeId,
                    persistent: false,
                    codeName: "Leave",
                    references: [],
                    language: "ts"
                };
                
                const updateCode: WorkspaceCode = {
                    code: "// Handle updates\n// Add your update logic here",
                    initialCode: "// Handle updates\n// Add your update logic here",
                    url: "",
                    uuid: updateCodeUuid,
                    fromNode: nodeId,
                    persistent: false,
                    codeName: "Update",
                    references: [],
                    language: "ts"
                };
                
                newNode = {
                    nodeId,
                    nodeType: "interactive" as const,
                    nodeName,
                    workspaceId: state.gameId,
                    node: {
                        events: {
                            initialize: { uuid: initializeCodeUuid, references: [] },
                            join: { uuid: joinCodeUuid, references: [] },
                            leave: { uuid: leaveCodeUuid, references: [] },
                            update: { uuid: updateCodeUuid, references: [] }
                        },
                        states: {}
                    }
                } as any;
                
                // Add all the event codes to the codes record
                const updatedCodes = { ...state.codes };
                updatedCodes[initializeCodeUuid] = initializeCode;
                updatedCodes[joinCodeUuid] = joinCode;
                updatedCodes[leaveCodeUuid] = leaveCode;
                updatedCodes[updateCodeUuid] = updateCode;
                
                // Open the initialize code by default
                const updatedOpenCodes = new Set(state.openCodes);
                updatedOpenCodes.add(initializeCodeUuid);
            } else if (nodeType === "trigger") {
                newNode = {
                    nodeId,
                    nodeType: "trigger" as const,
                    nodeName,
                    workspaceId: state.gameId,
                    node: {
                        code: { uuid: codeUuid, references: [] },
                        condition: {
                            positive: true,
                            uuid: "client",
                            state: "join",
                            and: null,
                            or: null
                        }
                    }
                } as any;
            } else if (nodeType === "space") {
                newNode = {
                    nodeId,
                    nodeType: "space" as const,
                    nodeName,
                    workspaceId: state.gameId,
                    node: {
                        code: { uuid: codeUuid, references: [] },
                        html: "<div>\n\t<h1>This is the HTML for my space!</h1>\n</div>",
                        css: "h1 { color: blue; }"
                    }
                } as any;
            } else {
                return state; // Invalid node type
            }
            
            const updatedNodes = { ...state.nodes, [nodeId]: newNode };
            const updatedCodes = { ...state.codes, [codeUuid]: newCode };
            
            // Open the newly created node
            const updatedOpenNodes = new Set(state.openNodes);
            updatedOpenNodes.add(nodeId);
            
            const updatedOpenCodes = new Set(state.openCodes);
            updatedOpenCodes.add(codeUuid);
            
            // No need to track creation - will be calculated at save time
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                openNodes: updatedOpenNodes,
                openCodes: updatedOpenCodes,
                currentNode: newNode,
                currentCode: newCode,
            };
        }
        
        case "openNode": {
            const nodeId = action.payload;
            const node = nodeId 
                ? state.nodes[nodeId]
                : state.nodes[Object.keys(state.nodes)[0] ?? ""];

            if (!node) return { ...state, error: "No nodes found" };

            state.openNodes.add(node.nodeId);

            const openCodes = Array.from(state.openCodes).filter(uuid => state.codes[uuid]!.persistent);
            state.openCodes.clear();
            openCodes.forEach(uuid => state.openCodes.add(uuid));
            getAllCodes(node).forEach(({ uuid }) => state.openCodes.add(uuid));

            return { ...state, currentNode: node };
        }
        
        case "openCode": {
            const codeUuid = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return state;

            state.openCodes.add(codeUuid);

            return { 
                ...state, 
                currentCode: codeObject,
            };
        }
        
        case "closeNode": {
            const nodeId = action.payload;
            if (!state.nodes[nodeId]) return state;
            
            const nodeToClose = state.nodes[nodeId];
            if (!nodeToClose) return state;
            
            // Remove the node from openNodes
            const updatedOpenNodes = new Set(state.openNodes);
            updatedOpenNodes.delete(nodeId);
            
            // Get all codes associated with the closed node
            const codesToClose = getAllCodes(nodeToClose).map(code => code.uuid);
            
            // Remove associated codes from openCodes
            const updatedOpenCodes = new Set(state.openCodes);
            codesToClose.forEach(codeUuid => {
                updatedOpenCodes.delete(codeUuid);
            });
            
            // Clear currentNode if it was the closed node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = undefined;
            }
            
            // Clear currentCode if it was one of the closed codes
            let updatedCurrentCode = state.currentCode;
            if (state.currentCode && codesToClose.includes(state.currentCode.uuid)) {
                updatedCurrentCode = undefined;
            }
            
            return { 
                ...state, 
                openNodes: updatedOpenNodes,
                openCodes: updatedOpenCodes,
                currentNode: updatedCurrentNode,
                currentCode: updatedCurrentCode,
            };
        }
        
        case "collapse":
            return { ...state, modalClosed: action.payload };
        
        case "setCamera":
            return { 
                ...state, 
                cameraX: action.payload.x, 
                cameraY: action.payload.y, 
                cameraZoom: action.payload.zoom 
            };
        
        case "setNodeView":
            return { ...state, nodeView: action.payload };
        
        case "setLayoutMode":
            return { ...state, layoutMode: action.payload };
        
        case "updateTriggerCondition": {
            const { nodeId, conditionPath, uuid, state: newState, positive } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Deep clone the node to avoid mutating state directly
            const updatedNode = { ...node };
            const updatedTrigger = { ...updatedNode.node } as WorkspaceTrigger;
            
            // Navigate to the specific condition using the path
            let currentCondition = updatedTrigger.condition;
            for (let i = 0; i < conditionPath.length - 1; i++) {
                const pathPart = conditionPath[i];
                if (pathPart === "and" && currentCondition.and) {
                    currentCondition = currentCondition.and;
                } else if (pathPart === "or" && currentCondition.or) {
                    currentCondition = currentCondition.or;
                } else {
                    return state; // Invalid path
                }
            }
            
            // Update the condition
            const lastPathPart = conditionPath[conditionPath.length - 1];
            if (lastPathPart === "and" && currentCondition.and) {
                currentCondition.and.uuid = uuid;
                currentCondition.and.state = newState;
                if (positive !== undefined) {
                    currentCondition.and.positive = positive;
                }
            } else if (lastPathPart === "or" && currentCondition.or) {
                currentCondition.or.uuid = uuid;
                currentCondition.or.state = newState;
                if (positive !== undefined) {
                    currentCondition.or.positive = positive;
                }
            } else {
                // Root condition
                currentCondition.uuid = uuid;
                currentCondition.state = newState;
                if (positive !== undefined) {
                    currentCondition.positive = positive;
                }
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            // No need to track updates - will be calculated at save time
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
        }
        
        case "toggleTriggerConditionOperator": {
            const { nodeId, conditionPath } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Deep clone the node to avoid mutating state directly
            const updatedNode = { ...node };
            const updatedTrigger = { ...updatedNode.node } as WorkspaceTrigger;
            
            // Navigate to the specific condition using the path
            let currentCondition = updatedTrigger.condition;
            for (let i = 0; i < conditionPath.length - 1; i++) {
                const pathPart = conditionPath[i];
                if (pathPart === "and" && currentCondition.and) {
                    currentCondition = currentCondition.and;
                } else if (pathPart === "or" && currentCondition.or) {
                    currentCondition = currentCondition.or;
                } else {
                    return state; // Invalid path
                }
            }
            
            // Toggle between and/or
            const lastPathPart = conditionPath[conditionPath.length - 1];
            if (lastPathPart === "and" && currentCondition.and) {
                // Convert and to or
                const andCondition = currentCondition.and;
                currentCondition.or = andCondition;
                currentCondition.and = null;
            } else if (lastPathPart === "or" && currentCondition.or) {
                // Convert or to and
                const orCondition = currentCondition.or;
                currentCondition.and = orCondition;
                currentCondition.or = null;
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            // No need to track updates - will be calculated at save time
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
        }
        
        case "removeTriggerCondition": {
            const { nodeId, conditionPath } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Deep clone the node to avoid mutating state directly
            const updatedNode = { ...node };
            const updatedTrigger = { ...updatedNode.node } as WorkspaceTrigger;
            
            // If it's the root condition, we can't remove it - just reset it
            if (conditionPath.length === 0) {
                updatedTrigger.condition = {
                    uuid: "client",
                    state: "join",
                    positive: true,
                    and: null,
                    or: null
                };
            } else {
                // Navigate to the parent condition using the path
                let currentCondition = updatedTrigger.condition;
                for (let i = 0; i < conditionPath.length - 1; i++) {
                    const pathPart = conditionPath[i];
                    if (pathPart === "and" && currentCondition.and) {
                        currentCondition = currentCondition.and;
                    } else if (pathPart === "or" && currentCondition.or) {
                        currentCondition = currentCondition.or;
                    } else {
                        return state; // Invalid path
                    }
                }
                
                // Remove the condition by setting it to null
                const lastPathPart = conditionPath[conditionPath.length - 1];
                if (lastPathPart === "and") {
                    currentCondition.and = null;
                } else if (lastPathPart === "or") {
                    currentCondition.or = null;
                }
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            // No need to track updates - will be calculated at save time
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
        }
        
        case "addTriggerCondition": {
            const { nodeId, conditionPath } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Deep clone the node to avoid mutating state directly
            const updatedNode = { ...node };
            const updatedTrigger = { ...updatedNode.node } as WorkspaceTrigger;
            
            // Navigate to the specific condition using the path
            let currentCondition = updatedTrigger.condition;
            for (let i = 0; i < conditionPath.length; i++) {
                const pathPart = conditionPath[i];
                if (pathPart === "and" && currentCondition.and) {
                    currentCondition = currentCondition.and;
                } else if (pathPart === "or" && currentCondition.or) {
                    currentCondition = currentCondition.or;
                } else {
                    return state; // Invalid path
                }
            }
            
            // Add a new "and" condition with random node and state
            const availableNodes = Object.keys(state.nodes).filter(uuid => 
                state.nodes[uuid]?.nodeType === "interactive" || uuid === "client" || uuid === "multyx"
            );
            const randomNode = availableNodes[Math.floor(Math.random() * availableNodes.length)] || "client";
            
            const getAvailableStates = (uuid: string) => {
                if(uuid === "client" || uuid === "multyx") {
                    return ["join", "leave", "update"];
                }
                const node = state.nodes[uuid];
                if(node?.nodeType === "interactive") {
                    return (node.node as any).states || ["join"];
                }
                return ["join"];
            };
            
            const availableStates = getAvailableStates(randomNode);
            const randomState = availableStates[Math.floor(Math.random() * availableStates.length)] || "join";
            
            // Create a new condition with random node and state
            const newCondition = {
                uuid: randomNode,
                state: randomState,
                positive: true,
                and: null,
                or: null
            };
            
            // Simply add the new condition as an "and" condition
            if(currentCondition.and) {
                currentCondition.and.and = newCondition;
            } else if(currentCondition.or) {
                currentCondition.or.and = newCondition;
            } else {
                currentCondition.and = newCondition;
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            // No need to track updates - will be calculated at save time
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
        }
        
        case "persist": {
            const codeUuid = action.payload;
            if (!state.codes[codeUuid]) return state;

            state.codes[codeUuid].persistent = !state.codes[codeUuid].persistent;
            return { ...state };
        }
        
        case "updateFunctionParameters": {
            const { nodeId, parameters } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "function") return state;
            // Deep clone node
            const updatedNode = { ...node, node: { ...node.node, parameters } };
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            
            // No need to track updates - will be calculated at save time
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
        }
        
        case "updatePluginSettings": {
            const { nodeId, plugin } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "interactive") return state;
            // Deep clone node
            const updatedNode = { ...node, node: { ...node.node, plugin } };
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            
            // No need to track updates - will be calculated at save time
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
        }
        
        case "addInteractiveState": {
            const { nodeId, stateName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "interactive") return state;
            
            const interactive = node.node as WorkspaceInteractive;

            // Generate a new UUID for the state
            const stateCodeUuid = randomUUID();
            
            // Create the state code
            const newStateCode: WorkspaceCode = {
                code: `// State: ${stateName}\n// Add your state logic here\n\n`,
                initialCode: `// State: ${stateName}\n// Add your state logic here\n\n`,
                url: "",
                uuid: stateCodeUuid,
                fromNode: nodeId,
                persistent: false,
                codeName: stateName,
                references: [],
                language: "ts"
            };

            interactive.states[stateName] = newStateCode;
            state.openCodes.add(stateCodeUuid);
            state.codes[stateCodeUuid] = newStateCode;
            
            return { ...state };
        }
        
        case "deleteInteractiveState": {
            const { nodeId, stateName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "interactive") return state;

            const interactive = node.node as WorkspaceInteractive;

            const stateToDelete = interactive.states[stateName];
            if (!stateToDelete) return state;

            delete interactive.states[stateName];
            delete state.codes[stateToDelete.uuid];
            state.openCodes.delete(stateToDelete.uuid);
            
            return { ...state };
        }
        
        case "renameInteractiveState": {
            const { nodeId, oldStateName, newStateName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "interactive") return state;

            const interactive = node.node as WorkspaceInteractive;

            const stateToRename = interactive.states[oldStateName];
            if (!stateToRename) return state;

            // Check if new name already exists
            if (interactive.states[newStateName]) return { ...state, error: "There is already a state with this name" };

            // Rename the state
            interactive.states[newStateName] = stateToRename;
            delete interactive.states[oldStateName];

            const codeToUpdate = state.codes[stateToRename.uuid];
            if (codeToUpdate) {
                const updatedCodes = { ...state.codes };
                updatedCodes[stateToRename.uuid] = {
                    ...codeToUpdate,
                    codeName: newStateName
                };
                
                // Update currentCode if it's the same code
                const updatedCurrentCode = state.currentCode?.uuid === stateToRename.uuid ? updatedCodes[stateToRename.uuid] : state.currentCode;
                
                return { 
                    ...state, 
                    codes: updatedCodes,
                    currentCode: updatedCurrentCode
                };
            }
            return state;
        }
        
        case "addCodeReference": {
            const { codeUuid, nodeId } = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return state;
            
            // Add the node reference if it's not already there
            if (!codeObject.references.includes(nodeId)) {
                const updatedCodes = { ...state.codes };
                const updatedCodeObject = {
                    ...codeObject,
                    references: [...codeObject.references, nodeId]
                };
                updatedCodes[codeUuid] = updatedCodeObject;
                
                // Update currentCode if it's the same code
                const updatedCurrentCode = state.currentCode?.uuid === codeUuid ? updatedCodeObject : state.currentCode;
                
                // No need to track updates - will be calculated at save time
                
                return { 
                    ...state, 
                    codes: updatedCodes, 
                    currentCode: updatedCurrentCode,
                };
            }
            
            return state;
        }
        
        case "removeCodeReference": {
            const { codeUuid, nodeId } = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return state;
            
            // Remove the node reference if it exists
            if (codeObject.references.includes(nodeId)) {
                const updatedCodes = { ...state.codes };
                const updatedCodeObject = {
                    ...codeObject,
                    references: codeObject.references.filter(ref => ref !== nodeId)
                };
                updatedCodes[codeUuid] = updatedCodeObject;
                
                // Update currentCode if it's the same code
                const updatedCurrentCode = state.currentCode?.uuid === codeUuid ? updatedCodeObject : state.currentCode;
                
                // No need to track updates - will be calculated at save time
                
                return { 
                    ...state, 
                    codes: updatedCodes, 
                    currentCode: updatedCurrentCode,
                };
            }
            
            return state;
        }
        
        case "clearChanges": {
            return {
                ...state,
                changeTracker: {
                    nodeDeletions: new Set(),
                    codeDeletions: new Set(),
                    hasUnsavedChanges: false,
                },
            };
        }
        
        case "markSaved": {
            return {
                ...state,
                changeTracker: {
                    ...state.changeTracker,
                    hasUnsavedChanges: false,
                },
            };
        }
        
        case "initializeNodeHashes": {
            const nodeHashes = new Map<string, string>();
            Object.values(state.nodes).forEach(node => {
                const nodeData = JSON.stringify(node);
                const hash = createNodeHash(nodeData);
                nodeHashes.set(node.nodeId, hash);
            });
            
            return {
                ...state,
                nodeHashes,
            };
        }
        
        case "addCodeUpdate": {
            const updatedCodeUpdates = new Set(state.codeUpdates);
            updatedCodeUpdates.add(action.payload);
            
            return {
                ...state,
                codeUpdates: updatedCodeUpdates,
            };
        }
        
        case "clearCodeUpdates": {
            return {
                ...state,
                codeUpdates: new Set<string>(),
            };
        }
        
        case "updateNodeName": {
            const { nodeId, nodeName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;
            
            // Deep clone the node and update the name
            const updatedNode = { ...node, nodeName };
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            
            // Update currentNode if it's the same node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = updatedNode;
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                currentNode: updatedCurrentNode,
            };
        }
        
        case "updateNodeId": {
            const { oldId, newId } = action.payload;
            
            // Update nodes
            const updatedNodes = { ...state.nodes };
            if (updatedNodes[oldId]) {
                updatedNodes[newId] = { ...updatedNodes[oldId], nodeId: newId };
                delete updatedNodes[oldId];
            }
            
            // Update codes that reference this node
            const updatedCodes = { ...state.codes };
            Object.values(updatedCodes).forEach(code => {
                if (code.fromNode === oldId) {
                    code.fromNode = newId;
                }
                if (code.references.includes(oldId)) {
                    code.references = code.references.map(ref => ref === oldId ? newId : ref);
                }
            });
            
            // Update openNodes
            const updatedOpenNodes = new Set(state.openNodes);
            if (updatedOpenNodes.has(oldId)) {
                updatedOpenNodes.delete(oldId);
                updatedOpenNodes.add(newId);
            }
            
            // Update currentNode
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === oldId) {
                updatedCurrentNode = { ...state.currentNode, nodeId: newId };
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
                openNodes: updatedOpenNodes,
                currentNode: updatedCurrentNode,
            };
        }
        
        case "updateCodeId": {
            const { oldId, newId } = action.payload;
            
            // Update codes
            const updatedCodes = { ...state.codes };
            if (updatedCodes[oldId]) {
                updatedCodes[newId] = { ...updatedCodes[oldId], uuid: newId };
                delete updatedCodes[oldId];
            }
            
            // Update nodes that reference this code
            const updatedNodes = { ...state.nodes };
            Object.values(updatedNodes).forEach(node => {
                if (node.nodeType === "trigger") {
                    const trigger = node.node as WorkspaceTrigger;
                    if (trigger.code.uuid === oldId) {
                        trigger.code.uuid = newId;
                    }
                } else if (node.nodeType === "interactive") {
                    const interactive = node.node as WorkspaceInteractive;
                    Object.keys(interactive.events).forEach(eventName => {
                        const eventCode = interactive.events[eventName as keyof typeof interactive.events];
                        if (eventCode.uuid === oldId) {
                            eventCode.uuid = newId;
                        }
                    });
                } else if (node.nodeType === "function") {
                    const functionNode = node.node as WorkspaceFunction;
                    if (functionNode.code.uuid === oldId) {
                        functionNode.code.uuid = newId;
                    }
                } else if (node.nodeType === "space") {
                    const spaceNode = node.node as WorkspaceSpace;
                    if (spaceNode.code.uuid === oldId) {
                        spaceNode.code.uuid = newId;
                    }
                    if (spaceNode.html.uuid === oldId) {
                        spaceNode.html.uuid = newId;
                    }
                    if (spaceNode.css.uuid === oldId) {
                        spaceNode.css.uuid = newId;
                    }
                }
            });
            
            // Update openCodes
            const updatedOpenCodes = new Set(state.openCodes);
            if (updatedOpenCodes.has(oldId)) {
                updatedOpenCodes.delete(oldId);
                updatedOpenCodes.add(newId);
            }
            
            // Update currentCode
            let updatedCurrentCode = state.currentCode;
            if (state.currentCode?.uuid === oldId) {
                updatedCurrentCode = { ...state.currentCode, uuid: newId };
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
                openCodes: updatedOpenCodes,
                currentCode: updatedCurrentCode,
            };
        }
        
        default:
            return state;
    }
}

// Custom hook that provides class-like API
export function useEditorState(
    parsedNodes: Record<string, WorkspaceNode>,
    parsedCodes: Record<string, WorkspaceCode>,
    gameId: number
) {
    const initialState: EditorState = {
        gameId,
        nodes: parsedNodes,
        codes: parsedCodes,
        openCodes: new Set<string>(),
        openNodes: new Set<string>(),
        currentCode: undefined,
        currentNode: undefined,
        saving: false,
        opening: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        nodeView: "graph" as const,
        layoutMode: "hierarchical" as const,
        error: undefined,
        success: undefined,
        modalClosed: false,
        changeTracker: {
            nodeDeletions: new Set(),
            codeDeletions: new Set(),
            hasUnsavedChanges: false,
        },
        nodeHashes: new Map<string, string>(),
        codeUpdates: new Set<string>(),
        nodeDeletions: new Set<string>(),
    };

    const [state, dispatch] = useReducer(editorReducer, initialState);

    // Initialize node hashes on first load
    const initializedRef = useRef(false);
    if (!initializedRef.current) {
        dispatch({ type: "initializeNodeHashes" });
        initializedRef.current = true;
    }

    // tRPC mutation hook
    const saveChangesMutation = api.workspace.saveChanges.useMutation();

    // Class-like API methods
    const editor = {
        // State getters
        getState: useCallback(() => state, [state]),
        getCurrentNode: useCallback(() => state.currentNode, [state.currentNode]),
        getCurrentCode: useCallback(() => state.currentCode, [state.currentCode]),
        
        // Simple actions
        clear: useCallback(() => dispatch({ type: "clear" }), [dispatch]),
        error: useCallback((message?: string) => dispatch({ type: "error", payload: message }), [dispatch]),
        success: useCallback((message?: string) => dispatch({ type: "success", payload: message }), [dispatch]),
        saved: useCallback(() => dispatch({ type: "saved" }), [dispatch]),
        collapse: useCallback((value: boolean) => dispatch({ type: "collapse", payload: value }), [dispatch]),
        
        // Node actions
        openNode: useCallback((nodeId?: string) => dispatch({ type: "openNode", payload: nodeId }), [state.nodes, dispatch]),
        delete: useCallback((nodeId: string) => dispatch({ type: "delete", payload: nodeId }), [dispatch]),
        closeNode: useCallback((nodeId: string) => {
            dispatch({ type: "closeNode", payload: nodeId });
            if (state.currentNode?.nodeId === nodeId) {
                const nodes = state.openNodes.values();
                const node1 = nodes.next().value;
                const node2 = nodes.next().value;
                if (node1 && node1 !== nodeId) dispatch({ type: "openNode", payload: node1 });
                else if (node2) dispatch({ type: "openNode", payload: node2 });
            }
        }, [state.nodes, state.openNodes, state, dispatch]),
        createNode: useCallback((nodeType: "trigger" | "interactive" | "function" | "space", nodeName: string) => 
            dispatch({ type: "createNode", payload: { nodeType, nodeName } }), [dispatch]),
        updateNodeName: useCallback((nodeId: string, nodeName: string) => 
            dispatch({ type: "updateNodeName", payload: { nodeId, nodeName } }), [dispatch]),
        
        // Code actions
        edit: useCallback((codeUuid: string, code: string) => 
            dispatch({ type: "edit", payload: { codeUuid, code } }), [state, dispatch]),
        
        openCode: useCallback((codeUuid: string) => {
            editor.load(codeUuid, () => {
                dispatch({ type: "openCode", payload: codeUuid });
            });
        }, [state.codes, dispatch]),
        
        // Load code asynchronously
        load: useCallback(async (codeUuid: string, callback?: () => void): Promise<void> => {
            const codeObject = state.codes[codeUuid];
            if (!codeObject) {
                dispatch({ type: "error", payload: "File was not found" });
                return;
            }
            
            if (codeObject.code) {
                callback?.();
                return;
            }
            
            try {
                const response = await fetch(codeObject.url);
                const code = await response.text();
                dispatch({ type: "loaded", payload: { codeUuid, code } });
                callback?.();
            } catch (error) {
                dispatch({ type: "error", payload: "Failed to load file" });
            }
        }, [dispatch, state.codes]),
        
        // Camera actions
        setCamera: useCallback((x: number, y: number, zoom: number) => 
            dispatch({ type: "setCamera", payload: { x, y, zoom } }), [dispatch]),
        
        // View actions
        setNodeView: useCallback((view: "list" | "graph" | "table") => 
            dispatch({ type: "setNodeView", payload: view }), [dispatch]),
        setLayoutMode: useCallback((mode: "hierarchical" | "circular" | "grouped" | "random") => 
            dispatch({ type: "setLayoutMode", payload: mode }), [dispatch]),
        
        // Trigger actions
        updateTriggerCondition: useCallback((nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => 
            dispatch({ type: "updateTriggerCondition", payload: { nodeId, conditionPath, uuid, state, positive } }), [dispatch]),
        toggleTriggerConditionOperator: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "toggleTriggerConditionOperator", payload: { nodeId, conditionPath } }), [dispatch]),
        removeTriggerCondition: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "removeTriggerCondition", payload: { nodeId, conditionPath } }), [dispatch]),
        addTriggerCondition: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "addTriggerCondition", payload: { nodeId, conditionPath } }), [dispatch]),
        
        // Persist actions
        persist: useCallback((codeUuid: string) => dispatch({ type: "persist", payload: codeUuid }), [dispatch]),

        // Function actions
        updateFunctionParameters: useCallback((nodeId: string, parameters: { name: string; typeString: string }[]) => {
            dispatch({ type: "updateFunctionParameters", payload: { nodeId, parameters } });
        }, []),
        
        // Interactive actions
        updatePluginSettings: useCallback((nodeId: string, plugin: WorkspacePlugin | undefined) => {
            dispatch({ type: "updatePluginSettings", payload: { nodeId, plugin } });
        }, []),
        addInteractiveState: useCallback((nodeId: string, stateName: string) => {
            dispatch({ type: "addInteractiveState", payload: { nodeId, stateName } });
        }, [dispatch]),
        deleteInteractiveState: useCallback((nodeId: string, stateName: string) => {
            dispatch({ type: "deleteInteractiveState", payload: { nodeId, stateName } });
        }, [dispatch]),
        renameInteractiveState: useCallback((nodeId: string, oldStateName: string, newStateName: string) => {
            dispatch({ type: "renameInteractiveState", payload: { nodeId, oldStateName, newStateName } });
        }, [dispatch]),
        
        // Reference actions
        addCodeReference: useCallback((codeUuid: string, nodeId: string) => {
            dispatch({ type: "addCodeReference", payload: { codeUuid, nodeId } });
        }, [dispatch]),
        removeCodeReference: useCallback((codeUuid: string, nodeId: string) => {
            dispatch({ type: "removeCodeReference", payload: { codeUuid, nodeId } });
        }, [dispatch]),
        
        // Change tracking methods
        getChanges: useCallback(() => {
            // No longer needed - changes are calculated at save time
            return [];
        }, []),
        hasUnsavedChanges: useCallback(() => {
            // Check if there are any real changes by comparing current state with original hashes
            // or if there are code updates or node deletions
            if (state.codeUpdates.size > 0 || state.nodeDeletions.size > 0) {
                return true;
            }
            
            // Check if any nodes have changed by comparing hashes
            for (const [nodeId, node] of Object.entries(state.nodes)) {
                const nodeData = JSON.stringify(node);
                const currentHash = createNodeHash(nodeData);
                const originalHash = state.nodeHashes.get(nodeId);
                
                if (!originalHash || originalHash !== currentHash) {
                    return true;
                }
            }
            
            // Check if any nodes were deleted
            for (const [nodeId] of state.nodeHashes) {
                if (!state.nodes[nodeId]) {
                    return true;
                }
            }
            
            return false;
        }, [state.nodes, state.nodeHashes, state.codeUpdates, state.nodeDeletions, dispatch]),
        clearChanges: useCallback(() => dispatch({ type: "clearChanges" }), [dispatch]),
        markSaved: useCallback(() => dispatch({ type: "markSaved" }), [dispatch]),
        
        // Save changes to server
        saveChanges: useCallback(async () => {
            // Calculate which nodes have changed
            const changedNodes: any[] = [];
            const currentHashes = new Map<string, string>();
            
            // Create current hashes
            Object.values(state.nodes).forEach(node => {
                const nodeData = JSON.stringify(node);
                const hash = createNodeHash(nodeData);
                currentHashes.set(node.nodeId, hash);
                
                // Check if node has changed
                const originalHash = state.nodeHashes.get(node.nodeId);
                if (!originalHash || originalHash !== hash) {
                    changedNodes.push(node);
                }
            });
            
            // Get deletions (nodes that were in original hashes but not in current nodes)
            const deletions: string[] = [];
            state.nodeHashes.forEach((hash, nodeId) => {
                if (!state.nodes[nodeId]) {
                    deletions.push(nodeId);
                }
            });
            
            // Get code updates
            const codeUpdates = Array.from(state.codeUpdates);
            
            if (changedNodes.length === 0 && deletions.length === 0 && codeUpdates.length === 0) {
                return; // Nothing to save
            }
            
            try {
                const result = await saveChangesMutation.mutateAsync({
                    workspaceId: state.gameId,
                    additions: changedNodes,
                    deletions: deletions,
                    codeUpdates: codeUpdates,
                });

                if (result.success) {
                    // Handle code uploads
                    if (result.codeUploadUrls) {
                        // Upload code files to S3
                        const uploadPromises = Object.entries(result.codeUploadUrls).map(async ([codeUuid, presignedUrl]) => {
                            const codeObject = state.codes[codeUuid];
                            if (codeObject?.code) {
                                const response = await fetch(presignedUrl as string, {
                                    method: 'PUT',
                                    body: codeObject.code,
                                    headers: { 'Content-Type': 'application/x-typescript' }
                                });

                                console.log(response);
                                if (!response.ok) {
                                    throw new Error(`Failed to upload code ${codeUuid}: ${response.statusText}`);
                                }
                            }
                        });
                        
                        await Promise.all(uploadPromises);
                    }
                    
                    // Update node hashes with current hashes
                    dispatch({ type: "initializeNodeHashes" });
                    dispatch({ type: "clearCodeUpdates" });
                    dispatch({ type: "markSaved" });
                    dispatch({ type: "success", payload: "Changes saved successfully" });
                } else {
                    throw new Error(result.errors?.join(', ') || 'Failed to save changes');
                }
            } catch (error) {
                dispatch({ type: "error", payload: "Failed to save changes" });
            }
        }, [state.nodes, state.nodeHashes, state.codeUpdates, state.gameId, state.codes, saveChangesMutation]),
    };

    return {
        state,
        editor
    };
}