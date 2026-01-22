import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import Navigation from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import DeployFlow from "./deploy";
import { redirect } from "next/navigation";
import DeployGameModal from "./gamepreview";
import Footer from "~/app/components/footer";
import { BubbleBackground } from "~/app/components/aesthetic/bubble";

export default async function DeployPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");
    
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    const game = await api.game.get({ gameId: id, creator: true });
    const deployment = await api.deploy.getSavedDeployment({ gameId: id });

    if(!game?.creator) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    return (<main className="h-full flex flex-col">
        <Navigation transparent={true} user={session.user} />
        <div className="bg-m-primary-black h-screen flex flex-row items-center justify-center text-m-white border-m-primary-light">
            <BubbleBackground interactive={false} className="h-full w-full opacity-50 absolute top-0 left-0 z-10" />
            <div className="z-20 relative w-full px-32">
                <div className="flex w-full flex-col gap-6 pt-10 lg:flex-row">
                    <div className="w-full lg:w-2/5">
                        <DeployGameModal game={game} />
                    </div>
                    <div className="w-full lg:w-3/5">
                        <DeployFlow game={game} deployment={deployment} />
                    </div>
                </div>
            </div>
        </div>
        <Footer />
    </main>);
}