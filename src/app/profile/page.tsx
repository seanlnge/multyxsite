import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { redirect } from "next/navigation";
import Navbar from "../components/navigation";

export default async function Profile() {
    const session = await auth();
    if(!session?.user) return redirect("/login");

    const user = await api.profile.get({ userId: session.user.id });
    if(!user?.setupComplete) return redirect("/signup");

    const games = await api.game.getFromUser({ userId: session.user.id });

    return (
        <main>
            <Navbar user={session.user} />
            <div>
                <div>
                    <h1>Hello, {user.displayName}</h1>
                </div>
                <div className="flex flex-col">
                    {games.map(game => (
                        <div>
                            <h3>{game.name}</h3>
                            <p>Last Updated: {game.updatedAt?.toDateString()}</p>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}