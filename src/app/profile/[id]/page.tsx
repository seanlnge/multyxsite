import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import ProfilePage from "./profile";
import Error500 from "~/app/pages/500";

export default async function Profile({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const displayName = decodeURIComponent((await params).id);

    const profile = await api.profile.getByName({ displayName });
    if(profile == null) return Error404({
        message: "Unfortunately, this user was not found",
        redirect: '/profile'
    });

    const games = await api.game.getFromUser({ userId: profile.id });
    if(games == null) return Error500({
        message: "Unfortunately, we could not load this user's games",
        redirect: "/profile"
    });
    
    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <ProfilePage profile={profile} games={games} />
    </main>);
}