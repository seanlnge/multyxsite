import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import Error404 from '@/pages/404';
import { redirect } from "next/navigation";
import Navigation from "~/app/components/navigation";
import { CodeEditor } from "./editor";
import { EditFooter } from "./footer";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");

    const id = parseInt((await params).id);
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, your space was not found",
        redirect: '/profile/spaces'
    });
    
    const space = await api.space.get({
        spaceId: id,
        workspace: true,
        deployment: true,
        creator: true
    });

    if(!space || space.createdById !== session.user.id) return Error404({
        message: "Unfortunately, your space was not found",
        redirect: '/profile/spaces'
    });

    return (
        <main className="overflow-hidden">
            <Navigation user={session.user} />
            <div className="size-16"></div>
            <CodeEditor space={space} />
            <EditFooter space={space} />
        </main>
    );
}