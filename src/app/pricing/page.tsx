import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import NavigationBar from "../components/navigation";
import Footer from "../components/footer";
import Pricing from "./pricing";

export default async function PricingPage() {
    const session = await auth();

    return <main>
        <NavigationBar user={session?.user} />
        <Pricing loggedIn={!!session?.user} />
        <Footer user={session?.user} />
    </main>;
}