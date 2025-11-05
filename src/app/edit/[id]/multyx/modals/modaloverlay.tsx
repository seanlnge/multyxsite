"use client";

import { useState, useMemo } from "react";
import { X, ServerCog, BookOpenText, Network } from "lucide-react";
import { Button } from "~/app/components/ui/button";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import type { WorkspaceNode } from "../reducer/types";
import { useEditor } from "../reducer/provider";
import FunctionModal from "./basis/function";
import TeamModal from "./basis/team";
import StateModal from "./basis/state";
import TriggerModal from "./workflow/trigger";
import DisplayModal from "./display/display";
import CanvasModal from "./display/canvas";
import TextModal from "./display/text";
import ButtonModal from "./display/button";
import ImageModal from "./display/image";
import BoxModal from "./display/box";
import InputModal from "./display/input";
import SignalModal from "./workflow/signal";
import ClientModal from "./basis/client";
import ReceiveModal from "./workflow/receive";
import RaceModal from "./workflow/race";
import SwitchModal from "./workflow/switch";
import CallModal from "./workflow/call";
import LoopModal from "./workflow/loop";
import IfModal from "./workflow/if";
import DirectorModal from "./workflow/director";
import ScriptModal from "./workflow/script";
import ActionModal from "./workflow/action";
import DocumentationWidget from "../widgets/documentation";
import { MultyxTypeToColor } from "../utils";

interface ModalOverlayProps {
    node: WorkspaceNode;
    onClose: () => void;
}

type ViewMode = "documentation" | "examples" | "graph";

export default function ModalOverlay({ node, onClose }: ModalOverlayProps) {
    const { state } = useEditor();
    const [viewMode, setViewMode] = useState<ViewMode>("documentation");
    
    const nodeType = node.nodeType;
    const sysType = nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
    
    // Calculate node relationships
    const relationships = useMemo(() => {
        const nodes = Object.values(state.nodes);
        const references: WorkspaceNode[] = [];
        const referencedBy: WorkspaceNode[] = [];
        const edgeTypes = {
            references: 0,
            state: 0,
        };
        
        // Get all references from this node
        const getNodeReferences = (n: WorkspaceNode): string[] => {
            if (n.nodeType === "function") {
                const functionNode = n as WorkspaceNode<"function">;
                const refs = functionNode.node.code.references || [];
                const codeRefs = state.codes[functionNode.node.code.uuid]?.references || [];
                return [...new Set([...refs, ...codeRefs])];
            } else if (n.nodeType === "state") {
                const stateNode = n as WorkspaceNode<"state">;
                const refs = stateNode.node.code.references || [];
                const codeRefs = state.codes[stateNode.node.code.uuid]?.references || [];
                return [...new Set([...refs, ...codeRefs])];
            }
            return [];
        };
        
        // Get references from this node
        const thisNodeRefs = getNodeReferences(node);
        thisNodeRefs.forEach(refId => {
            const refNode = nodes.find(n => n.nodeId === refId);
                if (refNode) {
                    references.push(refNode);
                    if (node.nodeType === "state") {
                        edgeTypes.state++;
                    } else {
                        edgeTypes.references++;
                    }
                }
        });
        
        // Find nodes that reference this node
        nodes.forEach(n => {
            if (n.nodeId === node.nodeId) return;
            
            const refs = getNodeReferences(n);
            if (refs.includes(node.nodeId)) {
                referencedBy.push(n);
                if (n.nodeType === "state") {
                    edgeTypes.state++;
                } else {
                    edgeTypes.references++;
                }
            }
        });
        
        return { references, referencedBy, edgeTypes };
    }, [state.nodes, state.codes, node]);
    
    return (
        <>
            {/* Backdrop overlay */}
            <div 
                className="fixed inset-0 bg-black/40 dark:bg-black/60 z-40 backdrop-blur-sm"
                onClick={onClose}
            />
            
            {/* Modal + Documentation overlay */}
            <div className="fixed inset-8 z-50 flex items-center justify-center">
                <div className="w-full h-full max-w-[1400px] bg-white dark:bg-slate-900 rounded-lg shadow-2xl overflow-hidden flex flex-col border border-purple-200/50 dark:border-purple-900/50">
                    {/* Node Info Header */}
                    <div className="flex items-center justify-between px-3 py-2 border-b border-purple-200/50 dark:border-purple-900/50 bg-gradient-to-r from-purple-50/50 to-white dark:from-purple-950/20 dark:to-slate-900">
                        <div className="flex items-center gap-4">
                            <div className={`px-3 py-1.5 rounded-lg font-medium text-sm ${MultyxTypeToColor(sysType, ["bg", "border", "text"])}`}>
                                {sysType}
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{"nodeName" in node ? node.nodeName : (node as any).nodeId}</h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Node ID: {(node as any).nodeId.slice(0, 8)}...</p>
                            </div>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={onClose}
                            className="hover:bg-purple-100 dark:hover:bg-purple-900/30"
                        >
                            <X className="h-5 w-5" />
                        </Button>
                    </div>
                    
                    {/* Main Content Area */}
                    <div className="flex-1 flex flex-row overflow-hidden">
                        {/* Left Sidebar - View Selector */}
                        <div className="w-16 flex-shrink-0 bg-gradient-to-b from-purple-50/30 to-white dark:from-purple-950/10 dark:to-slate-800 border-r border-purple-200/50 dark:border-purple-900/50 flex flex-col items-center py-4 gap-2">
                            <Button
                                variant={viewMode === "documentation" ? "default" : "ghost"}
                                size="icon"
                                onClick={() => setViewMode("documentation")}
                                className={viewMode === "documentation" ? "bg-purple-600 hover:bg-purple-700" : "hover:bg-purple-100 dark:hover:bg-purple-900/30"}
                                title="Documentation & Settings"
                            >
                                <ServerCog className="h-5 w-5" />
                            </Button>
                            <Button
                                variant={viewMode === "examples" ? "default" : "ghost"}
                                size="icon"
                                onClick={() => setViewMode("examples")}
                                className={viewMode === "examples" ? "bg-purple-600 hover:bg-purple-700" : "hover:bg-purple-100 dark:hover:bg-purple-900/30"}
                                title="Examples"
                            >
                                <BookOpenText className="h-5 w-5" />
                            </Button>
                            <Button
                                variant={viewMode === "graph" ? "default" : "ghost"}
                                size="icon"
                                onClick={() => setViewMode("graph")}
                                className={viewMode === "graph" ? "bg-purple-600 hover:bg-purple-700" : "hover:bg-purple-100 dark:hover:bg-purple-900/30"}
                                title="Relationships"
                            >
                                <Network className="h-5 w-5" />
                            </Button>
                        </div>
                        
                        {/* Content Area */}
                        {viewMode === "documentation" && (
                            <div className="flex-1 flex flex-row overflow-hidden">
                                {/* Documentation Section */}
                                <div className="w-[450px] flex-shrink-0 bg-gradient-to-br from-white to-purple-50/30 dark:from-slate-800 dark:to-purple-950/20 border-r border-purple-200/50 dark:border-purple-900/50 flex flex-col">
                                    <ScrollArea className="flex-1 p-6">
                                        <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-slate-900 dark:prose-headings:text-slate-100 prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-a:text-purple-600 dark:prose-a:text-purple-400 prose-code:text-purple-700 dark:prose-code:text-purple-300">
                                            <DocumentationWidget 
                                                nodeType={nodeType} 
                                                onClose={() => {}} 
                                            />
                                        </div>
                                    </ScrollArea>
                                </div>
                                
                                {/* Modal Content Section */}
                                <div className="flex-1 flex flex-col bg-m-white dark:bg-slate-900 overflow-hidden">
                                    <ScrollArea className="flex-1">
                                        <div className="p-4">
                                            {nodeType === "function" && <FunctionModal node={node as WorkspaceNode<"function">} />}
                                            {nodeType === "team" && <TeamModal node={node as WorkspaceNode<"team">} />}
                                            {nodeType === "state" && <StateModal node={node as WorkspaceNode<"state">} />}
                                            {nodeType === "trigger" && <TriggerModal node={node as WorkspaceNode<"trigger">} />}
                                            {nodeType === "display" && <DisplayModal node={node as WorkspaceNode<"display">} />}
                                            {nodeType === "canvas" && <CanvasModal node={node as WorkspaceNode<"canvas">} />}
                                            {nodeType === "text" && <TextModal node={node as WorkspaceNode<"text">} />}
                                            {nodeType === "button" && <ButtonModal node={node as WorkspaceNode<"button">} />}
                                            {nodeType === "image" && <ImageModal node={node as WorkspaceNode<"image">} />}
                                            {nodeType === "box" && <BoxModal node={node as WorkspaceNode<"box">} />}
                                            {nodeType === "input" && <InputModal node={node as WorkspaceNode<"input">} />}
                                            {nodeType === "signal" && <SignalModal node={node as WorkspaceNode<"signal">} />}
                                            {nodeType === "client" && <ClientModal node={node as WorkspaceNode<"client">} />}
                                            {nodeType === "receiver" && <ReceiveModal node={node as WorkspaceNode<"receiver">} />}
                                            {nodeType === "race" && <RaceModal node={node as WorkspaceNode<"race">} />}
                                            {nodeType === "switch" && <SwitchModal node={node as WorkspaceNode<"switch">} />}
                                            {nodeType === "call" && <CallModal node={node as WorkspaceNode<"call">} />}
                                            {nodeType === "loop" && <LoopModal node={node as WorkspaceNode<"loop">} />}
                                            {nodeType === "if" && <IfModal node={node as WorkspaceNode<"if">} />}
                                            {nodeType === "director" && <DirectorModal node={node as WorkspaceNode<"director">} />}
                                            {nodeType === "script" && <ScriptModal node={node as WorkspaceNode<"script">} />}
                                            {nodeType === "action" && <ActionModal node={node as WorkspaceNode<"action">} />}
                                        </div>
                                    </ScrollArea>
                                </div>
                            </div>
                        )}
                        
                        {viewMode === "examples" && (
                            <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
                                <ScrollArea className="flex-1 p-6">
                                    <div className="prose prose-sm dark:prose-invert max-w-none">
                                        <h3 className="text-lg font-bold mb-4">Examples</h3>
                                        <p className="text-slate-600 dark:text-slate-400">
                                            Example usage and patterns for {nodeType} nodes will be shown here.
                                        </p>
                                        <div className="mt-6 p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800">
                                            <p className="text-sm text-slate-700 dark:text-slate-300">
                                                🚧 Coming soon: Example implementations, common patterns, and best practices for this node type.
                                            </p>
                                        </div>
                                    </div>
                                </ScrollArea>
                            </div>
                        )}
                        
                        {viewMode === "graph" && (
                            <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
                                <ScrollArea className="flex-1 p-6">
                                    <div className="space-y-6">
                                        {/* Graph Visualization */}
                                        <div className="border border-purple-200 dark:border-purple-800 rounded-lg p-8 bg-gradient-to-br from-purple-50/30 to-white dark:from-purple-950/10 dark:to-slate-800">
                                            <div className="flex items-center justify-between gap-0">
                                                {/* Left Column - References */}
                                                <div className="flex-1 flex flex-col items-center relative">
                                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-6 absolute -top-6">References</p>
                                                    <div className="space-y-3 w-full flex flex-col items-center">
                                                        {relationships.references.length === 0 ? (
                                                            <p className="text-xs text-slate-500 dark:text-slate-400 italic">No references</p>
                                                        ) : (
                                                            relationships.references.map(refNode => {
                                                                const refType = refNode.nodeType.charAt(0).toUpperCase() + refNode.nodeType.slice(1);
                                                                const edgeColor = node.nodeType === "state" ? "border-rose-500" : "border-gray-400";
                                                                const edgeStyle = node.nodeType === "state" ? "" : "border-dashed";
                                                                return (
                                                                    <div key={(refNode as any).nodeId} className="flex items-center w-full justify-center">
                                                                        <div className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${MultyxTypeToColor(refType, ["bg", "border", "text"])}`}>
                                                                            {"nodeName" in refNode ? refNode.nodeName : (refNode as any).nodeId}
                                                                        </div>
                                                                        <div className={`w-16 border-t-2 ${edgeColor} ${edgeStyle}`} />
                                                                    </div>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </div>
                                                
                                                {/* Middle Column - Current Node */}
                                                <div className="flex flex-col items-center justify-center flex-shrink-0">
                                                    <div className={`px-6 py-4 rounded-lg font-bold shadow-lg whitespace-nowrap ${MultyxTypeToColor(sysType, ["bg", "border", "text"])}`}>
                                                        {"nodeName" in node ? node.nodeName : (node as any).nodeId}
                                                    </div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{sysType}</p>
                                                </div>
                                                
                                                {/* Right Column - Referenced By */}
                                                <div className="flex-1 flex flex-col items-center relative">
                                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-6 absolute -top-6">Referenced By</p>
                                                    <div className="space-y-3 w-full flex flex-col items-center">
                                                        {relationships.referencedBy.length === 0 ? (
                                                            <p className="text-xs text-slate-500 dark:text-slate-400 italic">No references</p>
                                                        ) : (
                                                            relationships.referencedBy.map(refNode => {
                                                                const refType = refNode.nodeType.charAt(0).toUpperCase() + refNode.nodeType.slice(1);
                                                                const edgeColor = refNode.nodeType === "trigger" ? "border-fuchsia-500" : refNode.nodeType === "state" ? "border-rose-500" : "border-gray-400";
                                                                const edgeStyle = refNode.nodeType === "trigger" || refNode.nodeType === "state" ? "" : "border-dashed";
                                                                return (
                                                                    <div key={(refNode as any).nodeId} className="flex items-center w-full justify-center">
                                                                        <div className={`w-16 border-t-2 ${edgeColor} ${edgeStyle}`} />
                                                                        <div className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${MultyxTypeToColor(refType, ["bg", "border", "text"])}`}>
                                                                            {"nodeName" in refNode ? refNode.nodeName : (refNode as any).nodeId}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Context Information */}
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/20 dark:to-slate-800 rounded-lg border border-purple-200 dark:border-purple-800">
                                                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Relationship Summary</h4>
                                                <div className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
                                                    <p>• References <span className="font-semibold">{relationships.references.length}</span> node{relationships.references.length !== 1 ? 's' : ''}</p>
                                                    <p>• Referenced by <span className="font-semibold">{relationships.referencedBy.length}</span> node{relationships.referencedBy.length !== 1 ? 's' : ''}</p>
                                                    <p>• Total connections: <span className="font-semibold">{relationships.references.length + relationships.referencedBy.length}</span></p>
                                                </div>
                                            </div>
                                            
                                            <div className="p-4 bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/20 dark:to-slate-800 rounded-lg border border-purple-200 dark:border-purple-800">
                                                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Edge Types</h4>
                                                <div className="space-y-2">
                                                    <div className="flex items-center gap-2 text-sm">
                                                        <div className="w-8 border-t-2 border-gray-400 border-dashed" />
                                                        <span className="text-slate-600 dark:text-slate-400">References</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm">
                                                        <div className="w-8 border-t-2 border-rose-500" />
                                                        <span className="text-slate-600 dark:text-slate-400">State</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm">
                                                        <div className="w-8 border-t-2 border-fuchsia-500" />
                                                        <span className="text-slate-600 dark:text-slate-400">Trigger</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Additional Context */}
                                        <div className="p-4 bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/20 dark:to-slate-800 rounded-lg border border-blue-200 dark:border-blue-800">
                                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Node Dependencies</h4>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                {relationships.references.length > 0 && relationships.referencedBy.length > 0 && (
                                                    <>This node serves as a bridge, both consuming data from upstream nodes and providing data to downstream nodes.</>
                                                )}
                                                {relationships.references.length > 0 && relationships.referencedBy.length === 0 && (
                                                    <>This is a leaf node that consumes data but is not referenced by other nodes.</>
                                                )}
                                                {relationships.references.length === 0 && relationships.referencedBy.length > 0 && (
                                                    <>This is a source node that provides data to other nodes without dependencies.</>
                                                )}
                                                {relationships.references.length === 0 && relationships.referencedBy.length === 0 && (
                                                    <>This node is currently isolated with no connections to other nodes.</>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </ScrollArea>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

