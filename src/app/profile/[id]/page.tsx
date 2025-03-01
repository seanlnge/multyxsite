import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import ProfilePage from "./profile";
import Error500 from "~/app/pages/500";

export default async function Profile({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const displayName = decodeURIComponent((await params).id);

    const profile = await api.profile.getByName({ displayName, spaces: true, deployments: true });
    if(profile == null) return Error404({
        message: "Unfortunately, this user was not found",
        redirect: '/profile'
    });
    
    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <ProfilePage profile={profile} />
    </main>);
}