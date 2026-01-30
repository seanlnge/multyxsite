"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Pencil, Plus, X } from "lucide-react";
import type { Game } from "~/server/db/schema";
import { api } from "~/trpc/react";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Textarea } from "~/app/components/ui/textarea";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import ImageUpload from "~/app/components/imageupload";
import { cn, getTagColor } from "~/lib/utils";

type EditableField = "name" | "tagline" | "description" | null;

type DeployGameModalProps = {
    game: Game;
    tags: string[];
    onTagsChange: (tags: string[]) => void;
};

export default function DeployGameModal({ game, tags, onTagsChange }: DeployGameModalProps) {
    const { data: imageUrl } = api.game.getPresignedImageGetUrl.useQuery({ gameId: game.id });
    const updateGame = api.game.update.useMutation();

    const [isImageUploadOpen, setIsImageUploadOpen] = useState(false);
    const [editingField, setEditingField] = useState<EditableField>(null);
    const [name, setName] = useState(game.name);
    const [tagline, setTagline] = useState(game.tagline ?? "");
    const [description, setDescription] = useState(game.description ?? "");
    const [newTag, setNewTag] = useState("");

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

    const addTag = () => {
        const trimmed = newTag.trim().toLowerCase();
        if (!trimmed || tags.includes(trimmed) || tags.length >= 5) return;
        onTagsChange([...tags, trimmed]);
        setNewTag("");
    };

    const removeTag = (tag: string) => {
        onTagsChange(tags.filter((t) => t !== tag));
    };

    const nameTextClass = "text-2xl font-header font-bold tracking-tight text-m-black dark:text-m-white";
    const taglineTextClass = "text-base font-medium text-m-black/90 dark:text-m-white/90";
    const descriptionTextClass = "text-sm leading-relaxed text-m-black/80 dark:text-m-white/80";

    return (
        <div className="flex min-h-[560px] w-full flex-1 flex-col gap-4 rounded-2xl border border-m-primary-ultralight bg-m-white/80 p-6 shadow-xl dark:border-m-white/10 dark:bg-m-primary-blueshift/80">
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
                        <p className="text-xs font-medium text-slate-800 dark:text-m-white/60 font-header">Tagline</p>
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

                <div className="flex flex-col gap-2">
                    <p className="text-xs font-medium text-slate-800 dark:text-m-white/60 font-header">Tags</p>
                    <div className="flex flex-wrap gap-2">
                        {tags.map((tag) => (
                            <div
                                key={tag}
                                className="flex items-center gap-1 rounded-full px-3 h-6 py-1 text-xs font-medium text-white"
                                style={{ backgroundColor: getTagColor(tag) }}
                            >
                                <span>{tag}</span>
                                <button
                                    type="button"
                                    onClick={() => removeTag(tag)}
                                    className="hover:text-red-500 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                        {tags.length < 5 && (
                            <div className="flex gap-0 p-0 h-8">
                                <Input
                                    value={newTag}
                                    onChange={(event) => setNewTag(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            addTag();
                                        }
                                    }}
                                    placeholder="Puzzle, RPG, ..."
                                    className="field-sizing-content rounded-l-full px-3 py-1 h-6 font-medium bg-m-white dark:bg-m-black/20 border-m-primary-ultralight border-r-0 dark:border-m-white/10"
                                />
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={addTag}
                                    className="border-m-primary-ultralight rounded-r-full h-6 px-2 dark:border-m-white/10 dark:bg-m-white/5 dark:hover:bg-m-white/10"
                                >
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-1">
                    <p className="text-xs font-medium text-m-grey dark:text-m-white/60 font-header">Description</p>
                    <div className="flex-1 overflow-x-hidden rounded-xl border border-m-primary-ultralight bg-m-white/80 p-3 dark:border-m-white/10 dark:bg-m-black/20 w-full">
                        <Textarea
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            onBlur={commitDescription}
                            onFocus={() => setEditingField("description")}
                            className={cn("min-h-[200px] overflow-x-hidden border-none bg-transparent p-0 focus-visible:ring-0", descriptionTextClass)}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}