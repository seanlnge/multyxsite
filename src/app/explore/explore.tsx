"use client";

import { useState } from "react";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../components/ui/select";
import { api } from "~/trpc/react";
import GamePopup from "../components/gamepopup";

export default function Explore() {
    const [sortBy, setSortBy] = useState("popular" as "popular" | "unpopular" | "newest" | "oldest");
    const [search, setSearch] = useState("");
    const { data: games } = api.game.getGames.useQuery({ sortBy, search });
    
    return (<div className="p-32 flex flex-col dark:bg-m-primary-blueshift dark:text-m-white">
        <div className="flex flex-row items-center mb-32">
            <h1 className="text-4xl font-bold mr-8">Explore Games</h1>
            <Select value={sortBy} onValueChange={(value: "popular") => setSortBy(value)}>
                <SelectTrigger defaultValue="popular" className="w-48 mr-auto">
                    <SelectValue />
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
            <Input 
                className="ml-auto w-72" 
                placeholder="Search for a game..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />

        </div>
        <div className="grid grid-cols-3 gap-24">
            {games?.map((game, i) => <GamePopup key={i} game={game} owner={false} />)}
        </div>
    </div>);
}