"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Rocket } from "lucide-react";
import Link from "next/link";
import { useToast } from "~/app/components/hooks/use-toast";
import { Button } from "~/app/components/ui/button";
import type { Deployment, Game } from "~/server/db/schema";
import type { DeploymentConfiguration } from "~/server/aws";
import { api } from "~/trpc/react";
import { cn } from "~/lib/utils";

type ClientDeployConfig = DeploymentConfiguration & {
    hasToken: boolean;
};

type TokenTier = "none" | "standard" | "premium";

const TOKEN_LIMITS: Record<TokenTier, number> = {
    none: 5,
    standard: 20,
    premium: 50
};

const TOKEN_OPTIONS: Array<{
    id: TokenTier;
    title: string;
    description: string;
}> = [
    {
        id: "none",
        title: "No Token",
        description: "Does not appear on explore page. Maximum 5 players."
    },
    {
        id: "standard",
        title: "Standard Token",
        description: "Share your game with the world. Up to 20 players per game"
    },
    {
        id: "premium",
        title: "Premium Token",
        description: "Bring your game a step up. Up to 50 players per game."
    }
];

const getInitialTokenTier = (maxPlayers: number): TokenTier => {
    if (maxPlayers <= TOKEN_LIMITS.none) return "none";
    if (maxPlayers <= TOKEN_LIMITS.standard) return "standard";
    return "premium";
};

export default function DeployFlow({ game, deployment }: { game: Game; deployment: Deployment | null }) {
    const { toast } = useToast();
    const router = useRouter();

    const existingMaxPlayers = deployment?.maxPlayers ?? TOKEN_LIMITS.standard;
    const initialTier = getInitialTokenTier(existingMaxPlayers);

    const [selectedTier, setSelectedTier] = useState<TokenTier>(initialTier);
    const [deployConfig, setDeployConfig] = useState<ClientDeployConfig>(() => ({
        gameId: game.id,
        hasToken: initialTier !== "none",
        terminationMinutes: deployment?.terminationMinutes ?? 180,
        maxPlayers: TOKEN_LIMITS[initialTier],
        forceSignIn: deployment?.forceSignIn ?? false,
        version: "latest"
    }));

    const toastError = (error: { message: string }) => {
        toast({
            title: "Uh oh!",
            description: error.message,
            duration: 3000,
            variant: "destructive"
        });
    };

    const { mutateAsync: saveDeployment, isPending: isSaving } = api.deploy.save.useMutation({
        onError: toastError
    });

    const { mutateAsync: deployGame, isPending: isDeploying } = api.deploy.deploy.useMutation({
        onError: toastError,
        onSuccess: () => {
            router.push("/game/" + game.id);
        }
    });

    const handleSave = async () => {
        const { hasToken, ...saveConfig } = deployConfig;
        void hasToken;
        await saveDeployment(saveConfig);
    };

    const handleDeploy = async () => {
        try {
            await handleSave();
            await deployGame({ gameId: game.id });
        } catch (error) {
            toastError(error as { message: string });
        }
    };

    const handleTokenSelect = (tier: TokenTier) => {
        setSelectedTier(tier);
        setDeployConfig((prev) => ({
            ...prev,
            hasToken: tier !== "none",
            maxPlayers: TOKEN_LIMITS[tier]
        }));
    };

    const isBusy = isSaving || isDeploying;

    return (
        <>
            <div className="flex w-full h-full flex-1 flex-col gap-6 rounded-2xl border border-m-primary-ultralight bg-m-white p-6 shadow-xl dark:border-m-white/10 dark:bg-m-primary-blueshift">
                <div className="flex gap-4 items-center">
                    <Link href={`/edit/${game.id}`}>
                        <Button variant="ghost" size="icon" className="hover:bg-m-primary-ultralight dark:text-m-primary-light hover:text-m-white">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <h2 className="text-xl font-semibold text-m-black dark:text-m-white">Level Up Your Game</h2>
                </div>
                <div className="flex flex-col gap-4">
                    {TOKEN_OPTIONS.map((option) => {
                        const isSelected = selectedTier === option.id;
                        const borderWrapperClass = isSelected
                            ? option.id === "none"
                                ? "bg-m-white dark:bg-m-white"
                                : "bg-gradient-to-r from-m-primary to-m-accent"
                            : "bg-m-primary-ultralight/50 dark:bg-m-white/10";

                        return (
                            <div
                                key={option.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => handleTokenSelect(option.id)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        handleTokenSelect(option.id);
                                    }
                                }}
                                className={cn("rounded-[12px] p-0.5 transition-all", borderWrapperClass)}
                            >
                                <div className="rounded-[10px] bg-m-white/80 p-4 text-left shadow-sm transition-colors dark:bg-m-primary-blueshift/80">
                                    <p className="text-base font-semibold text-m-black dark:text-m-white font-header">{option.title}</p>
                                    <p className="mt-2 text-sm text-m-grey dark:text-m-white/80">
                                        {option.description}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <Button
                    onClick={handleDeploy}
                    disabled={isBusy}
                    className="ml-auto mt-auto w-36 border-m-primary border-2 bg-m-primary/20 text-m-white font-semibold"
                >
                    Deploy
                    <Rocket className="ml-2 h-4 w-4" />
                </Button>
            </div>
        </>
    );
}