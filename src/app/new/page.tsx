import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import NewGameFlow from "./new";
import Navigation from "~/app/components/navigation";
import Footer from "../components/footer";

export default async function () {
    const session = await auth();
    if(!session) return redirect("/login");

    return <main>
        <Navigation user={session.user} />
        <div className="size-[72px]" />
        <NewGameFlow />
        <Footer user={session.user} />
    </main>
}