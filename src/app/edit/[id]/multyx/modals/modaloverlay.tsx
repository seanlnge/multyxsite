"use client";

import { useState } from "react";
import { X, Settings, BookOpenText } from "lucide-react";
import { Button } from "~/app/components/ui/button";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import type { WorkspaceNode } from "../reducer/types";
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

type ViewMode = "node" | "documentation";

export default function ModalOverlay({ node, onClose }: ModalOverlayProps) {
    const [viewMode, setViewMode] = useState<ViewMode>("node");
    
    const nodeType = node.nodeType;
    const sysType = nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
    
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
                                variant={viewMode === "node" ? "default" : "ghost"}
                                size="icon"
                                onClick={() => setViewMode("node")}
                                className={viewMode === "node" ? "bg-purple-600 hover:bg-purple-700" : "hover:bg-purple-100 dark:hover:bg-purple-900/30"}
                                title="Node Settings"
                            >
                                <Settings className="h-5 w-5" />
                            </Button>
                            <Button
                                variant={viewMode === "documentation" ? "default" : "ghost"}
                                size="icon"
                                onClick={() => setViewMode("documentation")}
                                className={viewMode === "documentation" ? "bg-purple-600 hover:bg-purple-700" : "hover:bg-purple-100 dark:hover:bg-purple-900/30"}
                                title="Documentation"
                            >
                                <BookOpenText className="h-5 w-5" />
                            </Button>
                        </div>
                        
                        {/* Content Area */}
                        {viewMode === "node" && (
                            <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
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
                        )}
                        
                        {viewMode === "documentation" && (
                            <div className="flex-1 flex flex-col bg-gradient-to-br from-white to-purple-50/30 dark:from-slate-800 dark:to-purple-950/20 overflow-hidden">
                                <ScrollArea className="flex-1 p-6">
                                    <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-slate-900 dark:prose-headings:text-slate-100 prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-a:text-purple-600 dark:prose-a:text-purple-400 prose-code:text-purple-700 dark:prose-code:text-purple-300">
                                        <DocumentationWidget 
                                            nodeType={nodeType} 
                                            onClose={() => {}} 
                                        />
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

