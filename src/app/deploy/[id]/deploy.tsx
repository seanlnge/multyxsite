"use client";

import { Game } from "~/server/db/schema";
import { api } from "~/trpc/react";

export function DeployFlow(props: { game: Game }) {
    const game = props.game;

    return (<main>
        <div>
            <h1>{game.name}</h1>
            <p>{game.createdAt.toDateString()}</p>
        </div>
    </main>); 
}