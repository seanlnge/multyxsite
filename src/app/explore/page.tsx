import { auth } from "~/server/auth";
import NavigationBar from "../components/navigation";
import Footer from "../components/footer";
import Explore from "./explore";

export default async function PricingPage() {
    const session = await auth();

    return <main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <Explore />
        <Footer user={session?.user} />
    </main>;
}