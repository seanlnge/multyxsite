import { auth } from "~/server/auth";
import NavigationBar from "../components/navigation";
import Footer from "../components/footer";
import Explore from "./explore";

export default async function ExplorePage() {
    const session = await auth();

    return <main className="flex flex-col gap-0">
        <NavigationBar user={session?.user} />
        <Explore />
        <Footer user={session?.user} />
    </main>;
}