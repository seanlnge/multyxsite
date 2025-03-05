"use client";

import { Code2, Rocket } from "lucide-react";
import { type Space } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import Link from "next/link";
import { DateToString, TimeToString } from "~/lib/utils";
import { useRouter } from "next/navigation";

export default function SpaceBox({ space }: { space: Space }) {
    const router = useRouter();

    return <div className="flex flex-row gap-6 h-32 justify-between items-center bg-[url(/tessellation_shallow.png)] bg-fixed shadow-xl transition-shadow hover:shadow-2xl p-10 text-m-white">
        <div className="flex-1 flex flex-col gap-4" onClick={() => router.push("/space/" + space.id)}>
            <h1 className="text-m-black text-2xl flex flex-row gap-4 items-center">{space.name}</h1>
            <p className="text-m-white-hover">{space.description?.slice(0, 150) + ((space.description?.length ?? 0) > 150 ? '...' : '')}</p>
        </div>
        <div className="flex flex-col gap-4" onClick={() => router.push("/space/" + space.id)}>
            <p>Updated: <span className="text-m-accent font-medium">
                {TimeToString(space.workspace?.updatedAt || space.updatedAt)}
            </span></p>
            <p>Created: <span className="text-m-accent font-medium">{DateToString(space.createdAt)}</span></p>
        </div>
        <div className="flex-row">
            <div className="px-12 py-2"><Link href={"/edit/" + space.id}><Button className="bg-m-accent-dark hover:bg-m-accent w-48">Edit <Code2 /></Button></Link></div>
            <div className="px-12 py-2">
                <Link href={"/deploy/" + space.id}>
                    <Button className="bg-m-primary hover:bg-m-primary-light w-48">{space.deployment ? "Redeploy" : "Deploy" } <Rocket /></Button>
                </Link>
            </div>
        </div>
    </div>;
}