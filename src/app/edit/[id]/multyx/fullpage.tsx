"use client";

import Navigation from "~/app/components/navigation";
import { MainEditor } from "./editor";
import { EditFooter } from "./footer";
import type { Game, Workspace } from "~/server/db/schema";
import type { Session } from "next-auth";
import { ClientEditorProvider } from "./reducer/provider";
import { TesterProvider } from "./tester/provider";

export default function MultyxEditorPage({ session, workspace, game, codes }: { session: Session, workspace: Workspace, game: Game, codes: Record<string, string> }) {
    if(!workspace.nodes) return <div>Loading...</div>;
    const nodes = workspace.nodes;

    return (
        <main className="overflow-hidden flex flex-col h-screen">
            <Navigation user={session.user} />
            <ClientEditorProvider workspace={{ nodes, gameId: workspace.gameId }} codes={codes}>
                <TesterProvider>
                    <MainEditor />
                    <EditFooter game={game} />
                </TesterProvider>
            </ClientEditorProvider>
        </main>
    );
}