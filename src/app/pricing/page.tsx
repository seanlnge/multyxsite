import { auth } from "~/server/auth";
import NavigationBar from "../components/navigation";
import Footer from "../components/footer";
import Pricing from "./pricing";
import { api } from "~/trpc/server";

export default async function PricingPage() {
    const session = await auth();
    const user = session == null ? null : await api.profile.getById({ userId: session.user.id, games: false });

    return <main>
        <NavigationBar transparent={true} user={session?.user} />
        <Pricing user={user} />
        <Footer user={session?.user} />
    </main>;
}