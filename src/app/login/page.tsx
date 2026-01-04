import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import { LoginBox } from "./login";
import Navigation from "~/app/components/navigation";
import Footer from "~/app/components/footer";
import { BubbleBackground } from "../components/aesthetic/bubble";

export default async function LoginPage() {
    const session = await auth();

    if(session?.user) return redirect("/profile");

    return (<main className="h-full flex flex-col">
        <Navigation transparent={true} />
        
        <div className="bg-m-primary-black h-screen flex flex-row items-center justify-center text-m-white border-m-primary-light">
            <BubbleBackground interactive={false} className="h-full w-full opacity-50 absolute top-0 left-0 z-10" />
            <div className="z-20">
                <LoginBox />
            </div>
        </div>
        <Footer />
    </main>);
}