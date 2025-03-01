import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { redirect } from "next/navigation";
import NavigationBar from "../components/navigation";
import Footer from "../components/footer";
import ProfilePage from './profile';

export default async function Profile() {
    const session = await auth();
    if(!session?.user) return redirect("/login");

    const user = await api.profile.getById({ userId: session.user.id, spaces: true, deployments: true });
    if(!user?.setupComplete) return redirect("/signup");

    return <main>
        <NavigationBar user={session.user} />
        <div className="size-[72px]"></div>
        <ProfilePage user={user} />
        <Footer user={session.user} />
    </main>;
}