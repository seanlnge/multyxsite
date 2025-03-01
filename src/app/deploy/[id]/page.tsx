import { auth } from "~/server/auth";
import { api, HydrateClient } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import DeployFlow from "./deploy";
import { redirect } from "next/navigation";
import Footer from "~/app/components/footer";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");
    
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, this space was not found",
        redirect: '/spaces'
    });

    const space = await api.space.get({ spaceId: id, creator: true });

    if(space == null || !space.creator) return Error404({
        message: "Unfortunately, this space was not found",
        redirect: '/spaces'
    });

    const workspace = await api.workspace.get({ spaceId: id });

    if(workspace == null) return redirect("/space/edit/" + id);
    
    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <DeployFlow space={space} workspace={workspace} creator={space.creator} />
        <Footer user={session?.user} />
    </main>);
}