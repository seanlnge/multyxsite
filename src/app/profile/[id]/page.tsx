import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { redirect } from "next/navigation";
import NavigationBar from "~/app/components/navigation";
import Footer from "@/components/footer";
import ProfilePage from './profile';

export default async function Profile({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const name = (await params).id;

    const user = await api.profile.getByName({ displayName: name, games: true, deployments: true });
    
    return <main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <ProfilePage user={user} />
        <Footer user={session?.user} />
    </main>;
}