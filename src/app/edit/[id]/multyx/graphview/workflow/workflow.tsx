import { ReactFlow, Background, BackgroundVariant, useReactFlow } from '@xyflow/react';
import { CustomControls } from '../controls';
import { useEditor } from '../../reducer/provider';
import { useEffect, useState } from 'react';
import { getVerticalWorkflowLayout } from './graphlayout';
import { nodeTypes } from './nodes';
import { CreateMenu } from "./createmenu";
import { extractWorkflowEdges } from './edges';
import { CustomEdge } from './customedge';
import { TooltipProvider } from "~/app/components/ui/tooltip";
import { NodeContextMenu } from './nodecontextmenu';
import { isNodeType } from '../../utils';
import { useDarkMode } from '~/app/components/hooks/use-darkmode';
import type { WorkspaceNode } from '../../reducer/types';
import { useTutorialContext } from '../../tutorial/provider';

const edgeTypes = {
    custom: CustomEdge,
};

interface WorkflowNodeflowProps {
    groupId: string;
}

export default function WorkflowNodeflow({ groupId }: WorkflowNodeflowProps) {
    const { state, editor } = useEditor();
    const { fitView, setViewport } = useReactFlow();
    const isDarkMode = useDarkMode();
    const { onMovePrevious, addTutorialEnforcement } = useTutorialContext();
    const [dragOffset, setDragOffset] = useState<{ headId: string | null; start: { x: number; y: number }; delta: { x: number; y: number } }>({
        headId: null,
        start: { x: 0, y: 0 },
        delta: { x: 0, y: 0 },
    });
    
    // Create menu state
    const [createMenuState, setCreateMenuState] = useState<{
        visible: boolean;
        sourceNodeId: string | null;
        targetNodeId: string | null;
        targetField: "then" | "body";
    }>({
        visible: false,
        sourceNodeId: null,
        targetNodeId: null,
        targetField: "then",
    });
    
    const openCreateMenu = (sourceNodeId: string, targetNodeId?: string, targetField: "then" | "body" = "then") => {
        setCreateMenuState({ 
            visible: true,
            sourceNodeId: sourceNodeId,
            targetNodeId: targetNodeId ?? null,
            targetField,
        });
    };
    
    const closeCreateMenu = () => {
        setCreateMenuState({ visible: false, sourceNodeId: null, targetNodeId: null, targetField: "then" });
    };
    
    onMovePrevious("create-menu-node", () => {
        setCreateMenuState({ visible: false, sourceNodeId: null, targetNodeId: null, targetField: "then" });
    });

    addTutorialEnforcement("create-menu-node", () => {
        return createMenuState.visible;
    }, [createMenuState.visible]);

    addTutorialEnforcement("create-menu-node-director", () => {
        return createMenuState.visible;
    }, [createMenuState.visible]);

    // Context menu state
    const [contextMenuState, setContextMenuState] = useState<{
        nodeId: string | null;
        position: { x: number; y: number } | null;
    }>({
        nodeId: null,
        position: null,
    });
    
    const closeContextMenu = () => {
        setContextMenuState({ nodeId: null, position: null });
    };
    
    // Resolve workflow group tab and heads
    const tab = state.tabs[groupId];
    const headNodes = tab?.type === "workflowGroup"
        ? tab.headIds.map(id => state.nodes[id]).filter((n): n is WorkspaceNode<"trigger" | "receiver"> => Boolean(n))
        : [];
    
    // Set camera position when component mounts or camera changes 
    useEffect(() => {
        void setViewport({
            x: state.cameraX,
            y: state.cameraY,
            zoom: state.cameraZoom ?? 1,
        });
    }, [state.cameraX, state.cameraY, state.cameraZoom, setViewport]);
    
    // Fit view on mount and when nodes change
    useEffect(() => {
        // Use a small delay to ensure nodes are rendered
        const timer = setTimeout(() => {
            void fitView({ padding: 0.2, duration: 600 });
        }, 0);
        
        return () => clearTimeout(timer);
    }, [fitView, state.activeTab]);
    
    // Reload viewport when nodes/edges are added or removed
    useEffect(() => {
        const timer = setTimeout(() => {
            void fitView({ padding: 0.2, duration: 400 });
        }, 100);
        
        return () => clearTimeout(timer);
    }, [state.nodes, state.codes, fitView]);
    
    if (!tab || tab.type !== "workflowGroup") {
        return <div className="flex items-center justify-center h-full">Workflow group not found</div>;
    }
    if (headNodes.length === 0) {
        return <div className="flex items-center justify-center h-full">Add a workflow head to this group</div>;
    }
        
    // Get workflow nodes from each head's workflowNodes array
    const workflowNodes = headNodes.flatMap(head =>
        head.node.workflowNodes.map(id => state.nodes[id]).filter((n): n is WorkspaceNode => Boolean(n))
    );
    
    // Get all case nodes for race and switch nodes
    const caseNodes = Object.values(state.nodes).filter(x => 
        x.nodeType === 'raceCase' || x.nodeType === 'switchCase'
    );
    
    // Include the head nodes at the top
    const allWorkflowNodes = [...headNodes, ...workflowNodes, ...caseNodes];
    
    // Create node data for layout algorithm
    const nodeData: Record<string, {
        node: typeof allWorkflowNodes[number];
        onNodeClick: (nodeId: string) => void;
        allNodes: typeof state.nodes;
        openCreateMenu: typeof openCreateMenu;
        edges: unknown[];
    }> = {};
    allWorkflowNodes.forEach(node => {
        nodeData[node.nodeId] = {
            node,
            onNodeClick: (nodeId: string) => {
                // Open the node modal for all workflow nodes
                editor.openNode(nodeId);
            },
            allNodes: state.nodes,
            openCreateMenu,
            edges: [], // Will be populated by extractWorkflowEdges
        };
    });
    
    // Use vertical layout algorithm with head position seeds
    let nodes = getVerticalWorkflowLayout(allWorkflowNodes, nodeData, state.codes, tab.headPositions);
    if (dragOffset.headId) {
        nodes = nodes.map(n => ({
            ...n,
            position: {
                x: n.position.x + dragOffset.delta.x,
                y: n.position.y + dragOffset.delta.y,
            }
        }));
    }
    
    // Generate edges for workflow
    const edges = extractWorkflowEdges(allWorkflowNodes, openCreateMenu, isDarkMode);
    
    // Update node data with edges for case nodes
    allWorkflowNodes.forEach(node => {
        if (isNodeType(node, "raceCase") || isNodeType(node, "switchCase")) {
            nodeData[node.nodeId]!.edges = edges;
        }
    });

    // Handle node connections
    const onConnect = (params: { source?: string | null; target?: string | null; sourceHandle?: string | null; targetHandle?: string | null }) => {
        const { source, target, sourceHandle } = params;
        if (!source || !target) return;
        const sourceNode = state.nodes[source];
        const targetNode = state.nodes[target];
        
        // Prevent race/switch parent nodes from connecting directly
        if (sourceNode && (isNodeType(sourceNode, "race") || isNodeType(sourceNode, "switch"))) {
            console.error("Cannot connect from parent race/switch node. Connect from case nodes instead.");
            return;
        }
        
        // Validate case node connections
        if (targetNode) {
            if(isNodeType(targetNode, "raceCase")) {
                if (source !== targetNode.node.parentRaceId) {
                    console.error("Case nodes can only receive connections from their parent node.");
                    return;
                }
            } else if(isNodeType(targetNode, "switchCase")) {
                if (source !== targetNode.node.parentSwitchId) {
                    console.error("Case nodes can only receive connections from their parent node.");
                    return;
                }
            }
        }
        
        // Handle regular connections
        if (sourceNode) {
            // Body connections for structured nodes
            if (sourceHandle === "body" && (isNodeType(sourceNode, "loop") || isNodeType(sourceNode, "if") || isNodeType(sourceNode, "switchCase"))) {
                editor.updateNode(source, { node: { body: target } });
                return;
            }
            
            // For random nodes, push to the array
            if (isNodeType(sourceNode, "random")) {
                editor.updateNode(source, { node: { cases: [...sourceNode.node.cases, target], weight: [...sourceNode.node.weight, 1] } });
            } else {
                // For regular nodes, set then as a string
                editor.updateNode(source, { node: { then: target } });
            }
        }
    };
    
    // Handle node context menu
    const onNodeContextMenu = (event: React.MouseEvent, node: { id: string; type?: string }) => {
        event.preventDefault();
        
        // Use screen coordinates for fixed positioning
        setContextMenuState({
            nodeId: node.id,
            position: {
                x: event.clientX,
                y: event.clientY,
            },
        });
    };

    return (<>
        <TooltipProvider>
        <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onConnect={onConnect}
            onNodeContextMenu={onNodeContextMenu}
            onPaneContextMenu={(e) => {
                e.preventDefault();
                closeContextMenu();
            }}
            onPaneClick={closeContextMenu}
            onNodeDragStop={(event, node) => {
                if (tab.headIds.includes(node.id)) {
                    editor.updateHeadPosition(groupId, node.id, node.position.x, node.position.y);
                    setDragOffset({ headId: null, start: { x: 0, y: 0 }, delta: { x: 0, y: 0 } });
                    window.dispatchEvent(new CustomEvent("head-drag-end"));

                    const element = document.elementFromPoint(event.clientX, event.clientY);
                    const targetTab = element?.closest("[data-tab-id]") as HTMLElement | null;
                    const targetTabId = targetTab?.dataset.tabId;
                    if (targetTabId && targetTabId !== groupId) {
                        editor.removeHeadFromGroup(groupId, node.id);
                        editor.addHeadToGroup(targetTabId, node.id);
                        editor.updateHeadPosition(targetTabId, node.id, node.position.x, node.position.y);
                        editor.setActiveTab(targetTabId);
                    }
                } else {
                    setDragOffset({ headId: null, start: { x: 0, y: 0 }, delta: { x: 0, y: 0 } });
                }
            }}
            onNodeDragStart={(evt, node) => {
                if (tab.headIds.includes(node.id)) {
                    setDragOffset({ headId: node.id, start: { x: node.position.x, y: node.position.y }, delta: { x: 0, y: 0 } });
                }
            }}
            onNodeDrag={(evt, node) => {
                if (tab.headIds.includes(node.id) && dragOffset.headId === node.id) {
                    const delta = {
                        x: node.position.x - dragOffset.start.x,
                        y: node.position.y - dragOffset.start.y,
                    };
                    setDragOffset({ headId: node.id, start: dragOffset.start, delta });

                    const target = document.elementFromPoint(evt.clientX ?? 0, evt.clientY ?? 0);
                    const targetTab = target?.closest("[data-tab-id]") as HTMLElement | null;
                    const targetTabId = targetTab?.dataset.tabId ?? null;
                    window.dispatchEvent(new CustomEvent("head-drag-hover", { detail: { tabId: targetTabId } }));
                }
            }}
            className="bg-gray-50 dark:bg-gray-900"
            proOptions={{ hideAttribution: true }}
            defaultViewport={{ x: 0, y: 0, zoom: 1 }}
            id="graphview-reactflow"
        >
            <Background 
                variant={BackgroundVariant.Dots} 
                gap={20} 
                size={1}
                color="#e5e7eb"
                className="dark:opacity-30"
            />
            <CustomControls />
        </ReactFlow>
        </TooltipProvider>
        
        {/* Create Menu */}
        <CreateMenu
            initiatorId={headNodes[0]?.nodeId ?? ""}
            sourceNodeId={createMenuState.sourceNodeId ?? ""}
            targetNodeId={createMenuState.targetNodeId}
            targetField={createMenuState.targetField}
            onClose={closeCreateMenu}
            open={createMenuState.visible && !!createMenuState.sourceNodeId}
        />
        
        {/* Context Menu */}
        <NodeContextMenu
            nodeId={contextMenuState.nodeId}
            position={contextMenuState.position}
            onClose={closeContextMenu}
        />
    </>
    );
}