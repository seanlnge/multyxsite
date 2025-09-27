import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { redirect } from "next/navigation";
import { UserSetupFlow } from "./signup";

export default async function SignupPage() {
    const session = await auth();
    if(!session?.user) return redirect("/login");

    const user = await api.profile.getById({ userId: session?.user.id });
    if(user?.setupComplete) return redirect("/profile");

    return <UserSetupFlow />
}