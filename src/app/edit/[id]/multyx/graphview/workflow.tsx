import { ReactFlow, Background, BackgroundVariant, useReactFlow, type NodeChange } from '@xyflow/react';
import { CustomControls } from './controls';
import { useEditor } from '@edit/reducer/provider';
import { useCallback, useEffect, useState } from 'react';
import { getVerticalWorkflowLayout } from './graphlayout';
import { nodeTypes } from './nodes/workflow/nodes';
import { extractWorkflowEdges } from './edges';
import { CustomEdge } from './customedge';
import { TooltipProvider } from "~/app/components/ui/tooltip";
import { ContextMenu } from './contextmenu';
import { isNodeType } from '@edit/utils';
import { useDarkMode } from '~/app/components/hooks/use-darkmode';
import type { WorkspaceNode } from '@edit/reducer/types';
//import { useTutorialContext } from '@edit/tutorial/provider';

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
    //const { onMovePrevious, addTutorialEnforcement } = useTutorialContext();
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
    
    //onMovePrevious("create-menu-node", () => {
    //    setCreateMenuState({ visible: false, sourceNodeId: null, targetNodeId: null, targetField: "then" });
    //});

    //addTutorialEnforcement("create-menu-node", () => {
    //    return createMenuState.visible;
    //}, [createMenuState.visible]);

    //addTutorialEnforcement("create-menu-node-director", () => {
    //    return createMenuState.visible;
    //}, [createMenuState.visible]);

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

    // Track measured node dimensions coming from React Flow.
    // We only care about height changes for vertical layout (Monaco width changes should not trigger relayout).
    const [dimensionsById, setDimensionsById] = useState<Record<string, { width: number; height: number }>>({});
    const onNodesChange = useCallback((changes: NodeChange[]) => {
        setDimensionsById(prev => {
            let next = prev;

            for (const ch of changes) {
                if (ch.type !== "dimensions") continue;
                if (!ch.dimensions) continue;

                const prevDims = prev[ch.id];
                const nextHeight = ch.dimensions.height;
                const nextWidth = ch.dimensions.width;

                // Only update (and therefore relayout) when height actually changes.
                if (prevDims && prevDims.height === nextHeight) continue;

                if (next === prev) next = { ...prev };
                next[ch.id] = { width: nextWidth, height: nextHeight };
            }

            return next;
        });
    }, []);
    
    // Resolve workflow group tab and heads
    const tab = state.tabs[groupId];
    const headNodes = tab?.type === "workflowGroup"
        ? tab.headIds.map(id => state.nodes[id]).filter((n): n is WorkspaceNode<"trigger"> => Boolean(n))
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
        return <div className="flex items-center justify-center h-full text-gray-500">Workflow group not found</div>;
    }
    if (headNodes.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center p-8">
                <div className="text-gray-500 dark:text-gray-400">
                    <h3 className="text-lg font-semibold mb-2">No triggers yet</h3>
                    <p className="text-sm">Create a trigger to start building your workflow</p>
                </div>
                <button
                    onClick={() => editor.createWorkflowInitiator("trigger", "New Trigger", groupId)}
                    className="px-4 py-2 bg-fuchsia-500 hover:bg-fuchsia-600 text-white rounded-lg font-medium transition-colors"
                >
                    + Create Trigger
                </button>
            </div>
        );
    }
        
    // Traverse workflow nodes by following `then` and `body` links from each head
    const collectWorkflowNodes = (startNodeId: string | undefined, visited: Set<string>): WorkspaceNode[] => {
        if (!startNodeId || visited.has(startNodeId)) return [];
        const node = state.nodes[startNodeId];
        if (!node) return [];
        visited.add(startNodeId);
        
        const result: WorkspaceNode[] = [node];
        
        // Follow `then` link
        if ("then" in node.node && typeof node.node.then === "string") {
            result.push(...collectWorkflowNodes(node.node.then, visited));
        }
        
        // Follow `body` link for loop/if nodes
        if ("body" in node.node && typeof node.node.body === "string") {
            result.push(...collectWorkflowNodes(node.node.body, visited));
        }
        
        return result;
    };
    
    const visited = new Set<string>();
    const allWorkflowNodes = headNodes.flatMap(head => {
        visited.add(head.nodeId);
        const childNodes = collectWorkflowNodes(head.node.then, visited);
        return [head, ...childNodes];
    });
    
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
    
    // Use vertical layout algorithm with head position seeds, using measured node heights from React Flow.
    let nodes = getVerticalWorkflowLayout(allWorkflowNodes, nodeData, state.codes, tab.headPositions, dimensionsById);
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
    
    // Handle node connections
    const onConnect = (params: { source?: string | null; target?: string | null; sourceHandle?: string | null; targetHandle?: string | null }) => {
        const { source, target, sourceHandle } = params;
        if (!source || !target) return;
        const sourceNode = state.nodes[source];
        
        if (sourceNode) {
            // Body connections for loop/if nodes
            if (sourceHandle === "body" && (isNodeType(sourceNode, "loop") || isNodeType(sourceNode, "if"))) {
                editor.updateNode(source, { node: { body: target } });
                return;
            }
            
            // For regular nodes, set then as a string
            editor.updateNode(source, { node: { then: target } });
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
            onNodesChange={onNodesChange}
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
        
        {/* Context Menu */}
        <ContextMenu
            nodeId={contextMenuState.nodeId}
            position={contextMenuState.position}
            onClose={closeContextMenu}
        />
    </>
    );
}