import { useCallback, useReducer } from "react";
import { WorkspaceTrigger, WorkspacePluginList, WorkspacePlugin } from "~/lib/templates";
import { WorkspaceNode } from "~/server/db/schema";
import { getAllCodes, randomUUID } from "../utils";
import { EditorAction, EditorState, WorkspaceCode } from "./types";
import { createChange, createServerPayload } from "./changes";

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
        
        case "save":
            return { ...state, saving: true };
        
        case "saved":
            return { ...state, saving: false, success: "Your code was saved successfully" };
        
        case "edit": {
            const { codeUuid, code } = action.payload;
            if (!state.codes[codeUuid]) return state;

            state.codes[codeUuid].code = code;
            
            // Track the change
            const change = createChange("update", "code", codeUuid, { code });
            
            return { 
                ...state,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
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
            
            // Track the deletion
            const nodeChange = createChange("delete", "node", nodeId, {}, nodeToDelete.nodeType);
            const codeChanges = codesToDelete.map(codeUuid => 
                createChange("delete", "code", codeUuid, {})
            );
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                openNodes: updatedOpenNodes,
                openCodes: updatedOpenCodes,
                currentNode: updatedCurrentNode,
                currentCode: updatedCurrentCode,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, nodeChange, ...codeChanges],
                    hasUnsavedChanges: true,
                },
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
            }
            
            // Create the code for the node
            const newCode: WorkspaceCode = {
                code: initialCode,
                initialCode: initialCode,
                url: "",
                uuid: codeUuid,
                fromNode: nodeId,
                persistent: false,
                codeName: "main",
                references: []
            };
            
            // Create the new node based on type
            let newNode: WorkspaceNode;
            
            if (nodeType === "function") {
                newNode = {
                    nodeId,
                    nodeType: "function" as const,
                    nodeName,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    workspaceId: state.gameId,
                    node: {
                        code: { uuid: codeUuid, references: [] },
                        parameters: [],
                        returnType: "void"
                    }
                } as WorkspaceNode<"function">;
            } else if (nodeType === "interactive") {
                newNode = {
                    nodeId,
                    nodeType: "interactive" as const,
                    nodeName,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    workspaceId: state.gameId,
                    node: {
                        code: { uuid: codeUuid, references: [] },
                        events: {}
                    }
                } as WorkspaceNode<"interactive">;
            } else if (nodeType === "trigger") {
                newNode = {
                    nodeId,
                    nodeType: "trigger" as const,
                    nodeName,
                    createdAt: new Date(),
                    updatedAt: new Date(),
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
                } as WorkspaceNode<"trigger">;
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
            
            // Track the creation
            const nodeChange = createChange("create", "node", nodeId, { 
                nodeName, 
                node: newNode.node 
            }, nodeType, nodeId);
            const codeChange = createChange("create", "code", codeUuid, {
                code: initialCode,
                codeName: "main",
                fromNode: nodeId,
                references: []
            }, undefined, codeUuid);
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                openNodes: updatedOpenNodes,
                openCodes: updatedOpenCodes,
                currentNode: newNode,
                currentCode: newCode,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, nodeChange, codeChange],
                    hasUnsavedChanges: true,
                },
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
            
            // Track the change
            const change = createChange("update", "node", nodeId, { 
                node: updatedTrigger 
            }, "trigger");
            
            return { 
                ...state, 
                nodes: updatedNodes,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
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
            
            // Track the change
            const change = createChange("update", "node", nodeId, { 
                node: updatedTrigger 
            }, "trigger");
            
            return { 
                ...state, 
                nodes: updatedNodes,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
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
            
            // Track the change
            const change = createChange("update", "node", nodeId, { 
                node: updatedTrigger 
            }, "trigger");
            
            return { 
                ...state, 
                nodes: updatedNodes,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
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
            
            // Track the change
            const change = createChange("update", "node", nodeId, { 
                node: updatedTrigger 
            }, "trigger");
            
            return { 
                ...state, 
                nodes: updatedNodes,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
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
            
            // Track the change
            const change = createChange("update", "node", nodeId, { 
                node: updatedNode.node 
            }, "function");
            
            return { 
                ...state, 
                nodes: updatedNodes,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
            };
        }
        
        case "updatePluginSettings": {
            const { nodeId, plugin } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "interactive") return state;
            // Deep clone node
            const updatedNode = { ...node, node: { ...node.node, plugin } };
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            
            // Track the change
            const change = createChange("update", "node", nodeId, { 
                node: updatedNode.node 
            }, "interactive");
            
            return { 
                ...state, 
                nodes: updatedNodes,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
            };
        }
        
        case "addInteractiveEvent": {
            const { nodeId, eventName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "interactive") return state;
            
            // Generate a new UUID for the event code
            const eventCodeUuid = randomUUID();
            
            // Create a new code entry for the event
            const newEventCode: WorkspaceCode = {
                code: "// Event handler for " + eventName + "\n// Add your event logic here",
                initialCode: "// Event handler for " + eventName + "\n// Add your event logic here",
                url: "",
                uuid: eventCodeUuid,
                fromNode: nodeId,
                persistent: false,
                codeName: eventName,
                references: []
            };
            
            // Deep clone node and add the new event
            const updatedNode = { ...node };
            const updatedInteractive = { ...updatedNode.node } as any;
            updatedInteractive.events = { ...updatedInteractive.events, [eventName]: eventCodeUuid };
            updatedNode.node = updatedInteractive;
            
            // Update state with new node and code
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            const updatedCodes = { ...state.codes, [eventCodeUuid]: newEventCode };
            
            // Track the changes
            const nodeChange = createChange("update", "node", nodeId, { 
                node: updatedNode.node 
            }, "interactive");
            const codeChange = createChange("create", "code", eventCodeUuid, {
                codeName: eventName,
                fromNode: nodeId,
                references: []
            }, undefined, eventCodeUuid);
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, nodeChange, codeChange],
                    hasUnsavedChanges: true,
                },
            };
        }
        
        case "removeInteractiveEvent": {
            const { nodeId, eventName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "interactive") return state;
            
            // Deep clone node and remove the event
            const updatedNode = { ...node };
            const updatedInteractive = { ...updatedNode.node } as any;
            const eventCodeUuid = updatedInteractive.events[eventName];
            
            if (eventCodeUuid) {
                // Remove the event from the node
                const { [eventName]: removedEvent, ...remainingEvents } = updatedInteractive.events;
                updatedInteractive.events = remainingEvents;
                updatedNode.node = updatedInteractive;
                
                // Remove the associated code
                const updatedCodes = { ...state.codes };
                delete updatedCodes[eventCodeUuid];
                
                // Remove from open codes if it was open
                const updatedOpenCodes = new Set(state.openCodes);
                updatedOpenCodes.delete(eventCodeUuid);
                
                const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
                
                // Track the changes
                const nodeChange = createChange("update", "node", nodeId, { 
                    node: updatedNode.node 
                }, "interactive");
                const codeChange = createChange("delete", "code", eventCodeUuid, {});
                
                return { 
                    ...state, 
                    nodes: updatedNodes, 
                    codes: updatedCodes,
                    openCodes: updatedOpenCodes,
                    changeTracker: {
                        ...state.changeTracker,
                        changes: [...state.changeTracker.changes, nodeChange, codeChange],
                        hasUnsavedChanges: true,
                    },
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
                
                // Track the change
                const change = createChange("update", "code", codeUuid, { 
                    references: updatedCodeObject.references 
                });
                
                return { 
                    ...state, 
                    codes: updatedCodes, 
                    currentCode: updatedCurrentCode,
                    changeTracker: {
                        ...state.changeTracker,
                        changes: [...state.changeTracker.changes, change],
                        hasUnsavedChanges: true,
                    },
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
                
                // Track the change
                const change = createChange("update", "code", codeUuid, { 
                    references: updatedCodeObject.references 
                });
                
                return { 
                    ...state, 
                    codes: updatedCodes, 
                    currentCode: updatedCurrentCode,
                    changeTracker: {
                        ...state.changeTracker,
                        changes: [...state.changeTracker.changes, change],
                        hasUnsavedChanges: true,
                    },
                };
            }
            
            return state;
        }
        
        case "trackNodeChange": {
            const { nodeId, changes, nodeType, clientGeneratedId } = action.payload;
            const change = createChange("update", "node", nodeId, changes, nodeType, clientGeneratedId);
            
            return {
                ...state,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
            };
        }
        
        case "trackCodeChange": {
            const { codeUuid, changes, clientGeneratedId } = action.payload;
            const change = createChange("update", "code", codeUuid, changes, undefined, clientGeneratedId);
            
            return {
                ...state,
                changeTracker: {
                    ...state.changeTracker,
                    changes: [...state.changeTracker.changes, change],
                    hasUnsavedChanges: true,
                },
            };
        }
        
        case "clearChanges": {
            return {
                ...state,
                changeTracker: {
                    changes: [],
                    lastSavedTimestamp: Date.now(),
                    hasUnsavedChanges: false,
                },
            };
        }
        
        case "markSaved": {
            return {
                ...state,
                changeTracker: {
                    ...state.changeTracker,
                    lastSavedTimestamp: Date.now(),
                    hasUnsavedChanges: false,
                },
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
                if (node.node.code.uuid === oldId) {
                    node.node.code.uuid = newId;
                }
                if (node.nodeType === "interactive") {
                    const interactive = node.node as any;
                    Object.keys(interactive.events).forEach(eventName => {
                        if (interactive.events[eventName] === oldId) {
                            interactive.events[eventName] = newId;
                        }
                    });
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
            changes: [],
            lastSavedTimestamp: Date.now(),
            hasUnsavedChanges: false,
        },
    };

    const [state, dispatch] = useReducer(editorReducer, initialState);

    // Class-like API methods
    const editor = {
        // State getters
        getState: useCallback(() => state, [state]),
        getCurrentNode: useCallback(() => state.currentNode, [state.currentNode]),
        getCurrentCode: useCallback(() => state.currentCode, [state.currentCode]),
        
        // Simple actions
        clear: useCallback(() => dispatch({ type: "clear" }), [state, dispatch]),
        error: useCallback((message?: string) => dispatch({ type: "error", payload: message }), [state, dispatch]),
        success: useCallback((message?: string) => dispatch({ type: "success", payload: message }), [state, dispatch]),
        save: useCallback(() => dispatch({ type: "save" }), [state, dispatch]),
        saved: useCallback(() => dispatch({ type: "saved" }), [state, dispatch]),
        collapse: useCallback((value: boolean) => dispatch({ type: "collapse", payload: value }), [state, dispatch]),
        
        // Node actions
        openNode: useCallback((nodeId?: string) => dispatch({ type: "openNode", payload: nodeId }), [state, dispatch]),
        delete: useCallback((nodeId: string) => dispatch({ type: "delete", payload: nodeId }), [state, dispatch]),
        createNode: useCallback((nodeType: "trigger" | "interactive" | "function", nodeName: string) => 
            dispatch({ type: "createNode", payload: { nodeType, nodeName } }), [state, dispatch]),
        
        // Code actions
        edit: useCallback((codeUuid: string, code: string) => 
            dispatch({ type: "edit", payload: { codeUuid, code } }), [state, dispatch]),
        
        openCode: useCallback((codeUuid: string) => {
            editor.load(codeUuid, () => {
                dispatch({ type: "openCode", payload: codeUuid });
            });
        }, [state, dispatch]),
        
        // Load code asynchronously
        load: useCallback(async (codeUuid: string, callback?: () => void): Promise<void> => {
            console.log(codeUuid, state.codes, state.codes[codeUuid]);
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
            dispatch({ type: "setCamera", payload: { x, y, zoom } }), [state, dispatch]),
        
        // View actions
        setNodeView: useCallback((view: "list" | "graph" | "table") => 
            dispatch({ type: "setNodeView", payload: view }), [state, dispatch]),
        setLayoutMode: useCallback((mode: "hierarchical" | "circular" | "grouped" | "random") => 
            dispatch({ type: "setLayoutMode", payload: mode }), [state, dispatch]),
        
        // Trigger actions
        updateTriggerCondition: useCallback((nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => 
            dispatch({ type: "updateTriggerCondition", payload: { nodeId, conditionPath, uuid, state, positive } }), [state, dispatch]),
        toggleTriggerConditionOperator: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "toggleTriggerConditionOperator", payload: { nodeId, conditionPath } }), [state, dispatch]),
        removeTriggerCondition: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "removeTriggerCondition", payload: { nodeId, conditionPath } }), [state, dispatch]),
        addTriggerCondition: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "addTriggerCondition", payload: { nodeId, conditionPath } }), [state, dispatch]),
        
        // Persist actions
        persist: useCallback((codeUuid: string) => dispatch({ type: "persist", payload: codeUuid }), [state, dispatch]),

        // Function actions
        updateFunctionParameters: useCallback((nodeId: string, parameters: { name: string; typeString: string }[]) => {
            dispatch({ type: "updateFunctionParameters", payload: { nodeId, parameters } });
        }, []),
        
        // Interactive actions
        updatePluginSettings: useCallback((nodeId: string, plugin: WorkspacePlugin | undefined) => {
            dispatch({ type: "updatePluginSettings", payload: { nodeId, plugin } });
        }, []),
        addInteractiveEvent: useCallback((nodeId: string, eventName: string) => {
            dispatch({ type: "addInteractiveEvent", payload: { nodeId, eventName } });
        }, []),
        removeInteractiveEvent: useCallback((nodeId: string, eventName: string) => {
            dispatch({ type: "removeInteractiveEvent", payload: { nodeId, eventName } });
        }, []),
        
        // Reference actions
        addCodeReference: useCallback((codeUuid: string, nodeId: string) => {
            dispatch({ type: "addCodeReference", payload: { codeUuid, nodeId } });
        }, [state, dispatch]),
        removeCodeReference: useCallback((codeUuid: string, nodeId: string) => {
            dispatch({ type: "removeCodeReference", payload: { codeUuid, nodeId } });
        }, [state, dispatch]),
        
        // Change tracking methods
        getChanges: useCallback(() => state.changeTracker.changes, [state.changeTracker.changes]),
        hasUnsavedChanges: useCallback(() => state.changeTracker.hasUnsavedChanges, [state.changeTracker.hasUnsavedChanges]),
        clearChanges: useCallback(() => dispatch({ type: "clearChanges" }), [state, dispatch]),
        markSaved: useCallback(() => dispatch({ type: "markSaved" }), [state, dispatch]),
        
        // Save changes to server
        saveChanges: useCallback(async () => {
            if (!state.changeTracker.hasUnsavedChanges) return;
            
            try {
                const payload = createServerPayload(state.changeTracker.changes, state.gameId);
                
                // Use TRPC API
                const response = await fetch('/api/trpc/workspace.saveChanges', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        json: payload
                    }),
                });

                if (response.ok) {
                    const result = await response.json();

                    if (result.result?.data?.json?.success) {
                        const data = result.result.data.json;
                        
                        // Update IDs if server generated new ones
                        if (data.nodeIds) {
                            Object.entries(data.nodeIds).forEach(([clientId, serverId]) => {
                                dispatch({ type: "updateNodeId", payload: { oldId: clientId, newId: serverId as string } });
                            });
                        }
                        
                        // Handle code uploads
                        if (data.codeUploadUrls) {
                            // Upload code files to S3
                            const uploadPromises = Object.entries(data.codeUploadUrls).map(async ([clientId, uploadData]) => {
                                const data = uploadData as { url: string; serverId: string };
                                const codeObject = state.codes[clientId];
                                if (codeObject?.code) {
                                    try {
                                        await fetch(data.url, {
                                            method: 'PUT',
                                            body: codeObject.code,
                                            headers: { 'Content-Type': 'application/x-typescript' }
                                        });
                                        dispatch({ type: "updateCodeId", payload: { oldId: clientId, newId: data.serverId } });
                                    } catch (uploadError) {
                                        throw new Error(`Failed to upload code ${clientId}: ${uploadError}`);
                                    }
                                }
                            });
                            
                            await Promise.all(uploadPromises);
                        }
                        
                        dispatch({ type: "markSaved" });
                        dispatch({ type: "success", payload: "Changes saved successfully" });
                    } else {
                        const errorData = result.result?.data;
                        throw new Error(errorData?.errors?.join(', ') || 'Failed to save changes');
                    }
                } else {
                    throw new Error('Failed to save changes');
                }
            } catch (error) {
                dispatch({ type: "error", payload: "Failed to save changes" });
            }
        }, [state.changeTracker.changes, state.changeTracker.hasUnsavedChanges, state.gameId, state.codes]),
    };

    return {
        state,
        editor
    };
}