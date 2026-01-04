"use client";

import Navigation from "~/app/components/navigation";
import { MainEditor } from "./editor";
import { EditFooter } from "./footer";
import type { Game, Workspace } from "~/server/db/schema";
import type { Session } from "next-auth";
import { ClientEditorProvider } from "./reducer/provider";
import { TesterProvider } from "./tester/provider";
import { TutorialProvider } from "./tutorial/provider";
import { TooltipProvider } from "~/app/components/ui/tooltip";

export default function MultyxEditorPage({ session, workspace, game }: { session: Session, workspace: Workspace, game: Game }) {
    if(!workspace.nodes) return <div>Loading...</div>;
    
    return (
        <main className="overflow-hidden flex flex-col h-screen">
            <Navigation user={session.user} />
            <TooltipProvider>
                <TutorialProvider gameId={game.id}>
                    <ClientEditorProvider workspace={workspace}>
                        <TesterProvider>
                            <MainEditor />
                            <EditFooter game={game} />
                        </TesterProvider>
                    </ClientEditorProvider>
                </TutorialProvider>
            </TooltipProvider>
        </main>
    );
}

export function TemporaryMultyxEditorPage({ workspace }: { workspace: Workspace }) {
    if(!workspace.nodes) return <div>Loading...</div>;
    
    return (
        <main className="overflow-hidden flex flex-col h-screen">
            <Navigation user={undefined} />
            <TooltipProvider>
                <ClientEditorProvider workspace={workspace}>
                    <TesterProvider>
                        <MainEditor />
                        <EditFooter />
                    </TesterProvider>
                </ClientEditorProvider>
            </TooltipProvider>
        </main>
    );
}