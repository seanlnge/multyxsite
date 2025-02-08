"use client";

import { useState } from "react";
import { Button } from "~/app/components/ui/button";
import { Game } from "~/server/db/schema";
import { api } from "~/trpc/react";

export function DeployFlow(props: { game: Game }) {
    const game = props.game;
    const [status, setStatus] = useState("");

    const { mutate: createDeployment } = api.deploy.deploy.useMutation({
        onSuccess: () => {

        },
        onError: () => {

        }
    });

    return (<main>
        <div>
            <h1>{game.name}</h1>
            <p>{game.createdAt.toDateString()}</p>
            <Button onClick={() => createDeployment({
                gameId: game.id,
                runCommand: "npm run build",
                technology: "typescript"
            })}>Create</Button>

            {status && <p>{status}</p>}
        </div>
    </main>); 
}