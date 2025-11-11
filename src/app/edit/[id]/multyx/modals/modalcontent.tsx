"use client";

import type { WorkspaceNode } from "../reducer/types";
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
import CallModal from "./workflow/call";
import RaceModal from "./workflow/race";
import SwitchModal from "./workflow/switch";
import LoopModal from "./workflow/loop";
import IfModal from "./workflow/if";
import DirectorModal from "./workflow/director";
import ActionModal from "./workflow/action";
import RandomModal from "./workflow/random";
import SequentialModal from "./workflow/sequential";
import FunctionModal from "./basis/function";
import ScriptModal from "./workflow/script";
import { ScrollArea } from "~/app/components/ui/scroll-area";
interface ModalContentProps {
    node: WorkspaceNode;
}

export default function ModalContent({ node }: ModalContentProps) {
    const nodeType = node.nodeType;

    return (
        <ScrollArea className="h-full w-full">
            <div className="flex-1 flex flex-col bg-m-white dark:bg-slate-900 overflow-hidden h-full">
                <div className="p-4 h-full">
                    {nodeType === "team" && <TeamModal node={node as WorkspaceNode<"team">} />}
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
                    {nodeType === "call" && <CallModal node={node as WorkspaceNode<"call">} />}
                    {nodeType === "race" && <RaceModal node={node as WorkspaceNode<"race">} />}
                    {nodeType === "switch" && <SwitchModal node={node as WorkspaceNode<"switch">} />}
                    {nodeType === "loop" && <LoopModal node={node as WorkspaceNode<"loop">} />}
                    {nodeType === "if" && <IfModal node={node as WorkspaceNode<"if">} />}
                    {nodeType === "director" && <DirectorModal node={node as WorkspaceNode<"director">} />}
                    {nodeType === "action" && <ActionModal node={node as WorkspaceNode<"action">} />}
                    {nodeType === "random" && <RandomModal node={node as WorkspaceNode<"random">} />}
                    {nodeType === "sequential" && <SequentialModal node={node as WorkspaceNode<"sequential">} />}
                    {nodeType === "script" && <ScriptModal node={node as WorkspaceNode<"script">} />}
                    {nodeType === "function" && <FunctionModal node={node as WorkspaceNode<"function">} />}
                    {nodeType === "state" && <StateModal node={node as WorkspaceNode<"state">} />}
                </div>
            </div>
        </ScrollArea>
    );
}
