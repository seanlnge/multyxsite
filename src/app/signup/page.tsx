import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { redirect } from "next/navigation";
import { UserSetupFlow } from "./signup";
import { BubbleBackground } from "../components/aesthetic/bubble";

export default async function SignupPage() {
    const session = await auth();
    if(!session?.user) return redirect("/login");

    const user = await api.profile.getById({ userId: session?.user.id });
    if(user?.setupComplete) return redirect("/profile");

    return (
        <div className="bg-m-primary-black h-screen flex flex-row items-center justify-center text-m-white border-m-primary-light">
            <BubbleBackground interactive={false} className="h-full w-full opacity-50 absolute top-0 left-0 z-10" />
            <div className="z-20">
                <UserSetupFlow />
            </div>
        </div>
    );
}