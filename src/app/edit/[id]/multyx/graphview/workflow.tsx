import { ReactFlow, Background, BackgroundVariant, useReactFlow, type NodeChange, type Node } from '@xyflow/react';
import { CustomControls } from './components/controls';
import { useEditor } from '@edit/reducer/provider';
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { flushSync } from "react-dom";
import { getVerticalWorkflowLayout } from './graphlayout';
import { extractWorkflowEdges } from './edges';
import { CustomEdge } from './components/customedge';
import { ContextMenu } from './components/contextmenu';
import { useDarkMode } from '~/app/components/hooks/use-darkmode';
import type { Value, Variable, WorkspaceNode, WorkflowNode, WorkflowNodeType } from '@edit/reducer/types';
import WorkflowNodeComponent from './components/nodes/basic';
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from '@edit/constants/dragTypes';
import { MULTYX_VALUE_MIME } from './components/parameters/valuedrop';
import { WorkflowNodeInfo } from '@edit/utils';
//import { useTutorialContext } from '@edit/tutorial/provider';
import DescribeWorkflowNodeComponent from './components/nodes/describe';
import CreateWorkflowNodeComponent from './components/nodes/create';
import StartWorkflowNodeComponent from './components/nodes/start';
import CreateVariableWorkflowNodeComponent from './components/nodes/createVariable';

const edgeTypes = {
    custom: CustomEdge,
};

const nodeTypes = {
    workflow: WorkflowNodeComponent,
    describe: DescribeWorkflowNodeComponent,
    create: CreateWorkflowNodeComponent,
    start: StartWorkflowNodeComponent,
    createVariable: CreateVariableWorkflowNodeComponent,
};

interface WorkflowNodeflowProps {
    groupId: string;
}

export default function WorkflowNodeflow({ groupId }: WorkflowNodeflowProps) {
    const { state, editor } = useEditor();
    const { fitView, setViewport, screenToFlowPosition } = useReactFlow();
    const isDarkMode = useDarkMode();
    //const { onMovePrevious, addTutorialEnforcement } = useTutorialContext();
    const [headDrag, setHeadDrag] = useState<{ headId: string | null; groupId: string | null; delta: { x: number; y: number } }>({
        headId: null,
        groupId: null,
        delta: { x: 0, y: 0 },
    });
    const stateRef = useRef(state);
    useEffect(() => {
        stateRef.current = state;
    }, [state]);
    
    //onMovePrevious("create-menu-node", () => {
    //    setCreateMenuState({ visible: false, sourceNodeId: null, targetNodeId: null });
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
        nodePosition: { x: number; y: number } | null;
        allNodePositions: Record<string, { x: number; y: number }> | null;
    }>({
        nodeId: null,
        position: null,
        nodePosition: null,
        allNodePositions: null,
    });
    
    const closeContextMenu = () => {
        setContextMenuState({ nodeId: null, position: null, nodePosition: null, allNodePositions: null });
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
                if (prevDims?.height === nextHeight) continue;

                if (next === prev) next = { ...prev };
                next[ch.id] = { width: nextWidth, height: nextHeight };
            }

            return next;
        });
    }, []);
    
    // Resolve workflow group tab and heads
    const group = state.groups[groupId];
    const headNodes = useMemo(() => {
        if (group?.type !== "group") return [];
        return group.headIds
            .map((id) => state.nodes[id])
            .filter((n): n is WorkspaceNode<"workflow"> => Boolean(n?.nodeType === "workflow"));
    }, [group, state.nodes]);
    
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
    }, [fitView, state.activeGroup]);

    // Custom head dragging (pointer-driven) events emitted from `components/nodes/draganddrop.ts`.
    useEffect(() => {
        const onStart = (e: Event) => {
            const detail = (e as CustomEvent<{ headId: string; groupId: string }>).detail;
            if (!detail?.headId) return;
            flushSync(() => {
                setHeadDrag({ headId: detail.headId, groupId: detail.groupId, delta: { x: 0, y: 0 } });
            });
        };
        const onMove = (e: Event) => {
            const detail = (e as CustomEvent<{ headId: string; groupId: string; delta: { x: number; y: number } }>).detail;
            if (!detail?.headId) return;
            flushSync(() => {
                setHeadDrag({ headId: detail.headId, groupId: detail.groupId, delta: detail.delta });
            });
        };
        const onEnd = (e: Event) => {
            const detail = (e as CustomEvent<{ headId: string; groupId: string; delta: { x: number; y: number }; clientX: number; clientY: number }>).detail;
            if (!detail?.headId) return;

            const { headId, groupId: startGroupId, delta, clientX, clientY } = detail;
            const curState = stateRef.current;
            const startGroup = curState.groups[startGroupId];
            if (startGroup?.type !== "group") {
                setHeadDrag({ headId: null, groupId: null, delta: { x: 0, y: 0 } });
                return;
            }

            const basePos = startGroup.headPositions?.[headId] ?? { x: 0, y: 0 };
            const nextPos = { x: basePos.x + delta.x, y: basePos.y + delta.y };

            // Detect group transfer (drag head across group tabs).
            const el = document.elementFromPoint(clientX, clientY);
            const targetGroupEl = el?.closest("[data-group-id]") as HTMLElement | null;
            const targetGroupId = targetGroupEl?.dataset.groupId;

            if (targetGroupId && targetGroupId !== startGroupId) {
                editor.removeHeadFromGroup(startGroupId, headId);
                editor.addHeadToGroup(targetGroupId, headId);
                editor.updateHeadPosition(targetGroupId, headId, nextPos.x, nextPos.y);
                editor.setActiveGroup(targetGroupId);
            } else {
                editor.updateHeadPosition(startGroupId, headId, nextPos.x, nextPos.y);
            }

            flushSync(() => {
                setHeadDrag({ headId: null, groupId: null, delta: { x: 0, y: 0 } });
            });
        };

        window.addEventListener("workflow-head-pointer-start", onStart as EventListener);
        window.addEventListener("workflow-head-pointer-move", onMove as EventListener);
        window.addEventListener("workflow-head-pointer-end", onEnd as EventListener);
        return () => {
            window.removeEventListener("workflow-head-pointer-start", onStart as EventListener);
            window.removeEventListener("workflow-head-pointer-move", onMove as EventListener);
            window.removeEventListener("workflow-head-pointer-end", onEnd as EventListener);
        };
    }, [editor]);
    
    const isWorkflowTemplateDrag = (event: DragEvent) => {
        return Boolean(event.dataTransfer.types?.includes(WORKFLOW_TEMPLATE_DRAG_TYPE)) ||
               Boolean(event.dataTransfer.types?.includes(MULTYX_VALUE_MIME));
    };

    const onPaneDragOver = useCallback((event: DragEvent) => {
        if (!isWorkflowTemplateDrag(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
    }, []);

    const onPaneDrop = useCallback((event: DragEvent) => {
        if (!isWorkflowTemplateDrag(event)) return;
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("workflow-template-end"));

        let nodeType: WorkflowNodeType | undefined;
        let initialParameters: (Variable | Value)[] | undefined;

        const workflowRaw = event.dataTransfer.getData(WORKFLOW_TEMPLATE_DRAG_TYPE);
        if (workflowRaw) {
            try {
                const payload = JSON.parse(workflowRaw) as { nodeType?: WorkflowNodeType; subtree?: WorkflowNode };
                if (payload.subtree) {
                    const pos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
                    editor.insertWorkflowSubtree(payload.subtree, undefined, undefined, pos.x, pos.y);
                    return;
                }
                nodeType = payload?.nodeType;
            } catch { /* ignore */ }
        } else {
            const valueRaw = event.dataTransfer.getData(MULTYX_VALUE_MIME);
            if (valueRaw) {
                try {
                    const variable = JSON.parse(valueRaw) as Variable;
                    if (variable?.nodeType === "variable") {
                        nodeType = "set";
                        initialParameters = [variable];
                    }
                } catch { /* ignore */ }
            }
        }

        if (!nodeType || !(nodeType in WorkflowNodeInfo)) return;

        try {
            const pos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
            const config = initialParameters ? { parameters: initialParameters } : undefined;
            editor.createWorkflowHeadAtPosition(groupId, nodeType, pos.x, pos.y, undefined, config);
        } catch {
            // ignore malformed drops
        }
    }, [editor, groupId, screenToFlowPosition]);

    // Traverse workflow AST nodes by recursively visiting `body[]` from each workflow head.
    const { allWorkflowNodes, nodeData } = useMemo(() => {
        const collectWorkflowAstNodes = (
            root: WorkflowNode | undefined,
            workflowId: string,
            visited: Set<string>,
            out: WorkflowNode[],
            workflowIdByAstNodeId: Map<string, string>,
        ) => {
            if (!root) return;
            if (visited.has(root.id)) return;
            visited.add(root.id);
            out.push(root);
            workflowIdByAstNodeId.set(root.id, workflowId);
            const body = Array.isArray(root.body) ? root.body : [];
            for (const child of body) {
                collectWorkflowAstNodes(child, workflowId, visited, out, workflowIdByAstNodeId);
            }
        };

        const visited = new Set<string>();
        const workflowIdByAstNodeId = new Map<string, string>();
        const allWorkflowNodes: WorkflowNode[] = [];
        headNodes.forEach((head) => {
            collectWorkflowAstNodes(head, head.id, visited, allWorkflowNodes, workflowIdByAstNodeId);
        });

        const nodeData: Record<string, {
            groupId: string;
            workflowId: string;
            node: WorkflowNode;
            onNodeClick: (nodeId: string) => void;
            edges: unknown[];
        }> = {};
        allWorkflowNodes.forEach((node) => {
            const workflowId = workflowIdByAstNodeId.get(node.id) ?? "";
            nodeData[node.id] = {
                groupId,
                workflowId,
                node,
                onNodeClick: () => { void 0; },
                edges: [], // Will be populated by extractWorkflowEdges
            };
        });

        return { allWorkflowNodes, nodeData };
    }, [groupId, headNodes]);
    
    // Use vertical layout algorithm with head position seeds, using measured node heights from React Flow.
    const baseNodes = useMemo(() => {
        return getVerticalWorkflowLayout(allWorkflowNodes, nodeData, group?.headPositions ?? {}, dimensionsById);
    }, [allWorkflowNodes, dimensionsById, group?.headPositions, nodeData]);

    const nodes = useMemo(() => {
        if (!headDrag.headId) return baseNodes;

        // PERFORMANCE: with React Flow parent/child nodes (subflows), all descendants have `parentId = headId`
        // and are positioned relative to the head. So we only need to move the head node; React Flow will move
        // all descendants automatically without re-rendering them.
        return baseNodes.map((n) => {
            if (n.id !== headDrag.headId) return n;
            return {
                ...n,
                position: {
                    x: n.position.x + headDrag.delta.x,
                    y: n.position.y + headDrag.delta.y,
                },
            };
        });
    }, [baseNodes, headDrag.delta.x, headDrag.delta.y, headDrag.headId]);
    
    // Generate edges for workflow
    const edges = useMemo(() => {
        return extractWorkflowEdges(allWorkflowNodes, isDarkMode);
    }, [allWorkflowNodes, isDarkMode]);

    // Big perf win: SVG edges are expensive to recompute/paint for large workflows.
    // During head dragging, we temporarily hide edges to keep dragging smooth.
    const isHeadDragging = headDrag.headId !== null;
    
    // Handle node connections
    const onConnect = (params: { source?: string | null; target?: string | null; sourceHandle?: string | null; targetHandle?: string | null }) => {
        const { source, target } = params;
        if (!source || !target) return;
        editor.setWorkflowChild(source, target);
    };
    
    // Handle node context menu
    const onNodeContextMenu = (event: React.MouseEvent, node: Node) => {
        event.preventDefault();
        
        // Editor actions expect ABSOLUTE canvas coordinates.
        // With React Flow subflows, descendants use positions RELATIVE to the head (`parentId`).
        // Convert to absolute on-demand for context menu actions.
        const headPositionsById: Record<string, { x: number; y: number }> = {};
        nodes.forEach((n) => {
            if (!n.parentId) headPositionsById[n.id] = n.position;
        });

        const toAbsolute = (n: Node): { x: number; y: number } => {
            const parentId = n.parentId;
            if (!parentId) return n.position;
            const headPos = headPositionsById[parentId];
            if (!headPos) return n.position;
            return { x: headPos.x + n.position.x, y: headPos.y + n.position.y };
        };

        const allNodePositions: Record<string, { x: number; y: number }> = {};
        nodes.forEach((n) => {
            allNodePositions[n.id] = toAbsolute(n);
        });

        // Use screen coordinates for fixed positioning
        setContextMenuState({
            nodeId: node.id,
            position: {
                x: event.clientX,
                y: event.clientY,
            },
            nodePosition: toAbsolute(node),
            allNodePositions,
        });
    };

    if (!group) {
        return <div className="flex items-center justify-center h-full text-gray-500">Workflow group not found</div>;
    }

    if (headNodes.length === 0) {
        return (
            <ReactFlow
                nodes={[]}
                edges={[]}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                onNodesChange={onNodesChange}
                nodesDraggable={false}
                noPanClassName="no-pan"
                onDragOver={onPaneDragOver}
                onDrop={onPaneDrop}
                proOptions={{ hideAttribution: true }}
                defaultViewport={{ x: 0, y: 0, zoom: 1 }}
                id="graphview-reactflow"
            >
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={20}
                    size={1}
                    color="#94a3b8"
                    className="dark:opacity-30"
                />
                <CustomControls />

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 text-center p-8">
                    <div className="text-gray-500 dark:text-gray-400">
                        <h3 className="text-lg font-semibold mb-2">No triggers yet</h3>
                        <p className="text-sm">Create a trigger or drag a block onto the canvas to start.</p>
                    </div>
                    <div className="pointer-events-auto">
                        <button
                            onClick={() => editor.createWorkflowNode("trigger", undefined, undefined, undefined)}
                            className="px-4 py-2 bg-fuchsia-500 hover:bg-fuchsia-600 text-white rounded-lg font-medium transition-colors"
                        >
                            + Create Trigger
                        </button>
                    </div>
                </div>
            </ReactFlow>
        );
    }

    return (<>
        <ReactFlow
            nodes={nodes}
            edges={isHeadDragging ? [] : edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={onNodesChange}
            onConnect={onConnect}
            onNodeContextMenu={onNodeContextMenu}
            nodesDraggable={false}
            noPanClassName="no-pan"
            onlyRenderVisibleElements
            nodesFocusable={false}
            edgesFocusable={false}
            onDragOver={onPaneDragOver}
            onDrop={onPaneDrop}
            onPaneContextMenu={(e) => {
                e.preventDefault();
                closeContextMenu();
            }}
            onPaneClick={closeContextMenu}
            className="bg-slate-200 dark:bg-gray-900"
            proOptions={{ hideAttribution: true }}
            defaultViewport={{ x: 0, y: 0, zoom: 1 }}
            id="graphview-reactflow"
        >
            <Background 
                variant={BackgroundVariant.Dots} 
                gap={20} 
                size={1}
                color="#94a3b8"
                className="dark:opacity-30"
                bgColor={isDarkMode ? "oklch(12% 0.028 261.692)" : "oklch(93.4% 0.013 264.695)"}
            />
            <CustomControls />
        </ReactFlow>
        
        {/* Context Menu */}
        <ContextMenu
            nodeId={contextMenuState.nodeId}
            position={contextMenuState.position}
            nodePosition={contextMenuState.nodePosition}
            allNodePositions={contextMenuState.allNodePositions}
            onClose={closeContextMenu}
        />
    </>
    );
}
