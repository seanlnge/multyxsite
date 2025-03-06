import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { redirect } from "next/navigation";
import NavigationBar from "../components/navigation";
import Footer from "../components/footer";
import Pricing from "./pricing";

export default async function PricingPage() {
    const session = await auth();
    if(!session?.user) return redirect("/login");

    return <main>
        <NavigationBar user={session.user} />
        <div className="size-[72px]"></div>
        <Pricing />
        <Footer user={session.user} />
    </main>;
}