import { auth } from "~/server/auth";
import NavigationBar from "../components/navigation";
import Footer from "../components/footer";

export default async function Welcome() {
    const session = await auth();

    return <main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <div className="flex flex-col items-center justify-center bg-[url(/gradient_purple.png)] bg-cover bg-center bg-fixed p-32">
            <h1 className="text-4xl font-bold">Welcome to <span className="text-m-white">Multyx</span><span className="text-m-accent">Create</span></h1>
            <p className="text-lg">The easiest way to create and deploy your own games</p>
        </div>
        
        <Footer user={session?.user} />
    </main>;
}