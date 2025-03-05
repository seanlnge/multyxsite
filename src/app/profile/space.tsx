"use client";

import { CircleCheck, CircleX, Code2, Cog, Rocket } from "lucide-react";
import { deploymentStatus, type Space } from "~/server/db/schema";
import { Spinner } from "../components/ui/spinner";
import { Button } from "../components/ui/button";
import Link from "next/link";
import { DateToString, TimeToString } from "~/lib/utils";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";

export default function({ space }: { space: Space }) {
    const router = useRouter();

    const { data: response } = api.deploy.get.useQuery({
        spaceId: space.id
    }, {
        enabled: !!space.deployment,
        refetchInterval: 3000
    });

    return <div className="flex flex-row gap-6 h-32 justify-between items-center hover:bg-m-white-hover p-10">
        <div className="flex-1 flex flex-col gap-4" onClick={() => router.push("/space/" + space.id)}>
            <h1 className="text-m-primary-dark text-2xl font-medium flex flex-row gap-4 items-center">{space.name}{
                response ?
                    response.status == "building" ? <Spinner className="text-[#00f]" /> :
                    response.status == "running" ? <CircleCheck className="text-[#0f0]" /> :
                    <CircleX className="text-[#f00]" />
                : <></>
            }</h1>
            <p className="text-m-black">{space.description?.slice(0, 150) + ((space.description?.length ?? 0) > 150 ? '...' : '')}</p>
        </div>
        <div className="flex flex-col gap-4" onClick={() => router.push("/space/" + space.id)}>
            <p>Updated: <span className="text-m-primary font-medium">
                {TimeToString(space.workspace?.updatedAt || space.deployment?.updatedAt || space.updatedAt)}
            </span></p>
            <p>Created: <span className="text-m-primary font-medium">{DateToString(space.createdAt)}</span></p>
        </div>
        <div className="flex-row">
            <div className="px-12 py-2"><Link href={"/edit/" + space.id}><Button className="bg-m-accent-dark hover:bg-m-accent w-48">Edit <Code2 /></Button></Link></div>
            <div className="px-12 py-2">
                {response?.status == "running" ?
                    <Link href={"/deploy/" + space.id}>
                        <Button className="bg-m-primary hover:bg-m-primary-light w-48">Redeploy <Rocket /></Button>
                    </Link>
                : response?.status == "building" ?
                    <Button className="bg-m-primary hover:bg-m-primary-light w-48" disabled={true}>Building <Cog /></Button>
                :
                    <Link href={"/deploy/" + space.id}>
                        <Button className="bg-m-primary hover:bg-m-primary-light w-48">Deploy <Rocket /></Button>
                    </Link>
                }
            </div>
        </div>
    </div>;
}