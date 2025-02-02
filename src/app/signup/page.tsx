import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { redirect } from "next/navigation";
import { signOut } from "next-auth/react";

export default async function UserSetupFlow() {
    const session = await auth();
    if(!session?.user) return redirect("/signup");

    const user = await api.profile.get({ userId: session?.user.id });
    if(user?.setupComplete) return redirect("/profile");

    if(!user) {
        await signOut();
        return redirect("/signup");
    }
}