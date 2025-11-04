"use client";

import type { WorkspaceNode } from "../reducer/types";
import FunctionModal from "./function";
import TeamModal from "./team";
import StateModal from "./state";
import TriggerModal from "./trigger";
import DisplayModal from "./display";
import CanvasModal from "./canvas";
import TextModal from "./text";
import ButtonModal from "./button";
import ImageModal from "./image";
import BoxModal from "./box";
import InputModal from "./input";
import SignalModal from "./signal";
import ClientModal from "./client";
import ReceiveModal from "./receive";
import CallModal from "./call";
import RaceModal from "./race";
import SwitchModal from "./switch";
import LoopModal from "./loop";
import IfModal from "./if";
import DirectorModal from "./director";
import ActionModal from "./action";
import RandomModal from "./random";

interface ModalContentProps {
    node: WorkspaceNode;
}

export default function ModalContent({ node }: ModalContentProps) {
    const nodeType = node.nodeType;
    
    return (
        <div className="flex-1 flex flex-col bg-m-white dark:bg-slate-900 overflow-hidden h-full">
            <div className="p-4 h-full">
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
                {nodeType === "call" && <CallModal node={node as WorkspaceNode<"call">} />}
                {nodeType === "race" && <RaceModal node={node as WorkspaceNode<"race">} />}
                {nodeType === "switch" && <SwitchModal node={node as WorkspaceNode<"switch">} />}
                {nodeType === "loop" && <LoopModal node={node as WorkspaceNode<"loop">} />}
                {nodeType === "if" && <IfModal node={node as WorkspaceNode<"if">} />}
                {nodeType === "director" && <DirectorModal node={node as WorkspaceNode<"director">} />}
                {nodeType === "action" && <ActionModal node={node as WorkspaceNode<"action">} />}
                {nodeType === "random" && <RandomModal node={node as WorkspaceNode<"random">} />}
            </div>
        </div>
    );
}
