import NavigationBar from "@/components/navigation";
import { auth } from "~/server/auth";

export default async function Home() {
    const session = await auth();

    return (
        <main>
            <NavigationBar user={session?.user} />
            <div>

            </div>
        </main>
    )
}