import { redirect } from "next/navigation";
import Error404 from "~/app/pages/404";
import Error500 from "~/app/pages/500";
import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import Gameplay from "./game";

export default async function ({ params }: { params: Promise<{ id: string }> }) {
    const id = parseInt((await params).id);
    const session = await auth();
    if(!session) return redirect("/login");

    if(Number.isNaN(id)) return Error404({
        message: "Game was not found",
        redirect: "/explore"
    });

    const deployment = await api.deploy.getSavedDeployment({ gameId: id });

    if(!deployment) return Error500({
        message: "Could not find client files",
        redirect: "/explore"
    });

    return <Gameplay id={id} clientHash={deployment.clientFolderHash} />
}