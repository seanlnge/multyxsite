import NavigationBar from "~/app/_components/navigation";
import { auth } from "~/server/auth";

export default async function Home() {
    const session = await auth();

    return (
        <main>
            <NavigationBar signedIn={!!session?.user} />
            <div>

            </div>
        </main>
    )
}