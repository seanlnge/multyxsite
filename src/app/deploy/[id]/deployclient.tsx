"use client";

import { useState } from "react";
import type { Deployment, Game } from "~/server/db/schema";
import DeployFlow from "./deploy";
import DeployGameModal from "./gamepreview";

type DeployClientProps = {
    game: Game;
    deployment: Deployment | null;
};

const getInitialTags = (game: Game) => game.tags?.map((tag) => tag.tag) ?? [];

export default function DeployClient({ game, deployment }: DeployClientProps) {
    const [tags, setTags] = useState<string[]>(getInitialTags(game));

    return (
        <>
            <div className="w-full lg:w-2/5">
                <DeployGameModal game={game} tags={tags} onTagsChange={setTags} />
            </div>
            <div className="w-full lg:w-3/5">
                <DeployFlow game={game} deployment={deployment} tags={tags} />
            </div>
        </>
    );
}