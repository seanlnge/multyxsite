"use client";

import { useEffect, useMemo, useState } from "react";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../components/ui/select";
import { Button } from "../components/ui/button";
import { api } from "~/trpc/react";
import GamePopup from "../components/gamepopup";
import { Filter } from "lucide-react";
import { cn, getTagColor } from "~/lib/utils";
import { BubbleBackground } from "../components/aesthetic/bubble";

type SortBy = "popular" | "unpopular" | "newest" | "oldest";
type FilterId = "players" | "no-players" | "puzzle" | "simple" | "shooter";

const filterBadges: { id: FilterId; label: string; tag: string }[] = [
    { id: "players", label: "Players", tag: "players" },
    { id: "no-players", label: "No Players", tag: "no players" },
    { id: "puzzle", label: "Puzzle", tag: "puzzle" },
    { id: "simple", label: "Simple", tag: "simple" },
    { id: "shooter", label: "Shooter", tag: "shooter" }
];

const sortLabels: Record<SortBy, string> = {
    popular: "Most Popular",
    unpopular: "Least Popular",
    newest: "Newest",
    oldest: "Oldest"
};

export default function Explore() {
    const [sortBy, setSortBy] = useState<SortBy>("popular");
    const [activeFilters, setActiveFilters] = useState<FilterId[]>([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const { data: gamesUnparsed } = api.game.getGames.useQuery({ sortBy, search, quantity: 48 });

    const filteredGames = useMemo(() => {
        if (!gamesUnparsed) return [];
        const normalizedTag = (tag: string) => tag.toLowerCase().replace(/[-_]/g, " ").trim();
        const filterTagMap = new Map(filterBadges.map((badge) => [badge.id, normalizedTag(badge.tag)]));

        return gamesUnparsed
            .filter((game) => {
                if (activeFilters.length === 0) return true;
                const tagSet = new Set(game.tags.map(normalizedTag));
                return activeFilters.some((filterId) => {
                    const target = filterTagMap.get(filterId);
                    return target ? tagSet.has(target) : false;
                });
            })
            .map((game) => ({
                ...game,
                tags: game.tags.map((tag) => ({ tag }))
            }));
    }, [activeFilters, gamesUnparsed]);

    const visibleGames = useMemo(() => {
        return filteredGames.slice(0, page * 9);
    }, [filteredGames, page]);

    const toggleFilter = (filterId: FilterId) => {
        setActiveFilters((prev) => (
            prev.includes(filterId)
                ? prev.filter((id) => id !== filterId)
                : [...prev, filterId]
        ));
    };

    const clearFilters = () => setActiveFilters([]);

    useEffect(() => {
        setPage(1);
    }, [activeFilters, search, sortBy]);
    
    return (<div className="relative p-24 flex flex-col dark:text-m-white bg-m-primary-blueshift flex-1">
        <div className="flex flex-col gap-6 mb-12 z-20">
            <div className="flex flex-row items-center gap-6">
                <h1 className="text-4xl font-bold">Explore Games</h1>
            </div>
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <Select value={sortBy} onValueChange={(value: SortBy) => setSortBy(value)}>
                        <SelectTrigger defaultValue="popular" className="w-auto gap-2">
                            <Filter className="h-4 w-4" />
                            <span className="text-sm font-medium">Sort:</span>
                            <SelectValue placeholder={sortLabels[sortBy]} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                            <SelectLabel>Sort By</SelectLabel>
                            <SelectItem value="popular">Most Popular</SelectItem>
                            <SelectItem value="unpopular">Least Popular</SelectItem>
                            <SelectItem value="newest">Newest</SelectItem>
                            <SelectItem value="oldest">Oldest</SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                    {activeFilters.length > 0 && (
                        <Button
                            variant="ghost"
                            className="text-sm font-semibold text-m-grey hover:text-m-black dark:hover:text-m-white"
                            onClick={clearFilters}
                        >
                            Clear filters
                        </Button>
                    )}
                </div>
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                    {filterBadges.map((badge) => {
                        const isActive = activeFilters.includes(badge.id);
                        const tagColor = getTagColor(badge.tag);
                        return (
                            <button
                                key={badge.id}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => toggleFilter(badge.id)}
                                style={
                                    isActive
                                        ? { backgroundColor: tagColor, color: "#ffffff" }
                                        : { borderColor: tagColor, color: tagColor }
                                }
                                className={cn(
                                    "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold shadow-sm transition-all",
                                    isActive ? "hover:brightness-105" : "bg-transparent hover:bg-white/10"
                                )}
                            >
                                {badge.label}
                            </button>
                        );
                    })}
                </div>
                <Input 
                    className="w-full" 
                    placeholder="Search for a game..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>
        </div>
        <div className="rounded-md bg-m-white/60 dark:bg-m-black/60 p-8 shadow-xl relative">
            <BubbleBackground interactive={false} className="absolute opacity-50 z-10 h-full w-full top-0 left-0" />
            <div className="grid grid-cols-3 gap-24">
                {visibleGames?.map((game, i) => <GamePopup key={i} game={game} owner={false} />)}
            </div>
        </div>
        {filteredGames.length > visibleGames.length && (
            <div className="flex justify-center pt-8">
                <Button
                    className="h-11 rounded-full px-8 text-base font-semibold"
                    onClick={() => setPage((prev) => prev + 1)}
                >
                    Show more
                </Button>
            </div>
        )}
    </div>);
}