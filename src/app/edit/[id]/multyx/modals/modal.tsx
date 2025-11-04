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
import RaceModal from "./race";
import SwitchModal from "./switch";
import CallModal from "./call";
import ActionModal from "./action";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import ClientModal from "./client";
import MultyxModal from "./multyx";

export default function Modal({ node, multyx }: { node?: WorkspaceNode, multyx?: boolean }) {
    return (
        <ScrollArea dir="ltr" className="min-h-full">
            <div className="min-h-[calc(100vh-96px)] h-full w-96 max-w-96 dark:bg-m-primary-ultradark/70 bg-m-primary-ultralight/70">
                { multyx && <MultyxModal /> }
                { node?.nodeType == "client" && <ClientModal node={node as WorkspaceNode<"client">} /> }
                { node?.nodeType == "function" && <FunctionModal node={node as WorkspaceNode<"function">} /> }
                { node?.nodeType == "team" && <TeamModal node={node as WorkspaceNode<"team">} /> }
                { node?.nodeType == "state" && <StateModal node={node as WorkspaceNode<"state">} /> }
                { node?.nodeType == "trigger" && <TriggerModal node={node as WorkspaceNode<"trigger">} /> }
                { node?.nodeType == "display" && <DisplayModal node={node as WorkspaceNode<"display">} /> }
                { node?.nodeType == "canvas" && <CanvasModal node={node as WorkspaceNode<"canvas">} /> }
                { node?.nodeType == "text" && <TextModal node={node as WorkspaceNode<"text">} /> }
                { node?.nodeType == "button" && <ButtonModal node={node as WorkspaceNode<"button">} /> }
                { node?.nodeType == "image" && <ImageModal node={node as WorkspaceNode<"image">} /> }
                { node?.nodeType == "box" && <BoxModal node={node as WorkspaceNode<"box">} /> }
                { node?.nodeType == "input" && <InputModal node={node as WorkspaceNode<"input">} /> }
                { node?.nodeType == "signal" && <SignalModal node={node as WorkspaceNode<"signal">} /> }
                { node?.nodeType == "race" && <RaceModal node={node as WorkspaceNode<"race">} /> }
                { node?.nodeType == "switch" && <SwitchModal node={node as WorkspaceNode<"switch">} /> }
                { node?.nodeType == "call" && <CallModal node={node as WorkspaceNode<"call">} /> }
                { node?.nodeType == "action" && <ActionModal node={node as WorkspaceNode<"action">} /> }
            </div>
            <ScrollBar orientation="vertical" className="w-1" />
        </ScrollArea>
    );
}