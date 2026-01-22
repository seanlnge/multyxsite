"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Pencil } from "lucide-react";
import type { Game } from "~/server/db/schema";
import { api } from "~/trpc/react";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Textarea } from "~/app/components/ui/textarea";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import ImageUpload from "~/app/components/imageupload";
import { cn } from "~/lib/utils";

type EditableField = "name" | "tagline" | "description" | null;

export default function DeployGameModal({ game }: { game: Game }) {
    const { data: imageUrl } = api.game.getPresignedImageGetUrl.useQuery({ gameId: game.id });
    const updateGame = api.game.update.useMutation();

    const [isImageUploadOpen, setIsImageUploadOpen] = useState(false);
    const [editingField, setEditingField] = useState<EditableField>(null);
    const [name, setName] = useState(game.name);
    const [tagline, setTagline] = useState(game.tagline ?? "");
    const [description, setDescription] = useState(game.description ?? "");

    useEffect(() => {
        setName(game.name);
    }, [game.name]);

    useEffect(() => {
        setTagline(game.tagline ?? "");
    }, [game.tagline]);

    useEffect(() => {
        setDescription(game.description ?? "");
    }, [game.description]);

    const updateField = (field: Exclude<EditableField, null>, value: string) => {
        if (field === "name") {
            updateGame.mutate({ gameId: game.id, name: value });
        } else if (field === "tagline") {
            updateGame.mutate({ gameId: game.id, tagline: value });
        } else {
            updateGame.mutate({ gameId: game.id, description: value });
        }
    };

    const commitName = () => {
        const trimmed = name.trim();
        if (!trimmed) {
            setName(game.name);
            setEditingField(null);
            return;
        }
        if (trimmed !== game.name) {
            updateField("name", trimmed);
        }
        setName(trimmed);
        setEditingField(null);
    };

    const commitTagline = () => {
        const trimmed = tagline.trim();
        if (trimmed !== (game.tagline ?? "")) {
            updateField("tagline", trimmed);
        }
        setTagline(trimmed);
        setEditingField(null);
    };

    const commitDescription = () => {
        const nextValue = description.trim();
        if (nextValue !== (game.description ?? "")) {
            updateField("description", nextValue);
        }
        setDescription(nextValue);
        setEditingField(null);
    };

    const nameTextClass = "text-2xl font-header font-bold tracking-tight text-m-black dark:text-m-white";
    const taglineTextClass = "text-base font-medium text-m-black/90 dark:text-m-white/90";
    const descriptionTextClass = "text-sm leading-relaxed text-m-black/80 dark:text-m-white/80";

    return (
        <div className="flex h-[560px] w-full flex-1 flex-col gap-4 rounded-2xl border border-m-primary-ultralight bg-m-white/80 p-6 shadow-xl dark:border-m-white/10 dark:bg-m-primary-blueshift/80">
            {isImageUploadOpen && (
                <ImageUpload gameId={game.id} isOpen={isImageUploadOpen} setIsOpen={setIsImageUploadOpen} />
            )}
            <div className="relative aspect-square h-[30%] min-h-[160px] w-auto self-start overflow-hidden rounded-xl bg-m-primary-ultralight/40 dark:bg-m-primary-blueshift/20">
                <Image
                    src={imageUrl ?? "/gradient_purple.png"}
                    alt={name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                />
                <Button
                    variant="ghost"
                    size="icon"
                    className="absolute bottom-3 left-3 bg-black/50 text-white hover:bg-black/70"
                    onClick={() => setIsImageUploadOpen(true)}
                    aria-label="Edit game image"
                >
                    <Pencil className="h-4 w-4" />
                </Button>
            </div>

            <div className="flex flex-1 flex-col gap-3">
                <div className="flex flex-col gap-2">
                    {editingField === "name" ? (
                        <Input
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            onBlur={commitName}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") commitName();
                                if (event.key === "Escape") {
                                    setName(game.name);
                                    setEditingField(null);
                                }
                            }}
                            autoFocus
                            className={cn("h-auto border-none bg-transparent px-0 focus-visible:ring-0", nameTextClass)}
                        />
                    ) : (
                        <h2
                            className={cn("cursor-text", nameTextClass)}
                            onClick={() => setEditingField("name")}
                        >
                            {name}
                        </h2>
                    )}

                    <div className="flex flex-col gap-1">
                        <p className="text-xs font-medium text-m-grey dark:text-m-white/60 font-header">Tagline</p>
                        {editingField === "tagline" ? (
                            <Input
                                value={tagline}
                                onChange={(event) => setTagline(event.target.value)}
                                onBlur={commitTagline}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") commitTagline();
                                    if (event.key === "Escape") {
                                        setTagline(game.tagline ?? "");
                                        setEditingField(null);
                                    }
                                }}
                                autoFocus
                                className={cn("h-auto border-none bg-transparent px-0 focus-visible:ring-0", taglineTextClass)}
                            />
                        ) : (
                            <p
                                className={cn("cursor-text", taglineTextClass)}
                                onClick={() => setEditingField("tagline")}
                            >
                                {tagline || "Click to add a short description."}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-1">
                    <p className="text-xs font-medium text-m-grey dark:text-m-white/60 font-header">Description</p>
                    <ScrollArea className="flex-1 rounded-xl border border-m-primary-ultralight bg-m-white/80 p-3 dark:border-m-white/10 dark:bg-m-black/20">
                    {editingField === "description" ? (
                        <Textarea
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            onBlur={commitDescription}
                            autoFocus
                            className={cn("min-h-[200px] border-none bg-transparent p-0 focus-visible:ring-0", descriptionTextClass)}
                        />
                    ) : (
                        <p
                            className={cn("cursor-text whitespace-pre-wrap", descriptionTextClass)}
                            onClick={() => setEditingField("description")}
                        >
                            {description || "Click to add a long description."}
                        </p>
                    )}
                    </ScrollArea>
                </div>
            </div>
        </div>
    );
}
