import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import SpacePage from "./space";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, this space was not found",
        redirect: '/spaces'
    });

    const space = await api.space.get({ spaceId: id, creator: true });
    if(space == null) return Error404({
        message: "Unfortunately, this space was not found",
        redirect: '/spaces'
    });

    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <SpacePage space={space} options={session?.user.id == space.createdById} />
    </main>);
}