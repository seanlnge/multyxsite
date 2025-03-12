"use client";

import { useReducer, useState } from "react";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../components/ui/select";
import { api } from "~/trpc/react";
import SpacePopup from "../components/spacepopup";
import type { Space } from "~/server/db/schema";

export default function Explore() {
    const [sortBy, setSortBy] = useState("popular" as "popular" | "unpopular" | "newest" | "oldest");
    const { data: spaces } = api.space.getSpaces.useQuery({ sortBy });
    
    return (<div className="p-32 flex flex-col">
        <div className="flex flex-row items-center mb-32">
            <h1 className="text-4xl font-bold mr-8">Explore Spaces</h1>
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
            <Input className="ml-auto w-72" placeholder="Search for a space..." />

        </div>
        <div className="grid grid-cols-3 gap-24">
            {spaces?.map((space, i) => <SpacePopup key={i} space={space} owner={false} />)}
        </div>
    </div>);
}