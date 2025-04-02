import Footer from "~/app/components/footer";
import NavigationBar from "~/app/components/navigation";
import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { Settings } from "./settings";
import Error404 from "~/app/pages/404";

export default async function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const id = parseInt((await params).id);
    const game = await api.game.get({ gameId: id, deployment: true });

    if(game == null) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });
    if(game.createdById != session?.user.id) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    }); 

    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <Settings game={game} />
        <Footer user={session?.user} />
    </main>);
}
