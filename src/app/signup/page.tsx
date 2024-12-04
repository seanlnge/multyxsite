import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import LoginPopup from "../_components/loginpopup";
import { redirect } from "next/navigation";
import { signOut } from "next-auth/react";

export default async function SignUpFlow() {
    const session = await auth();
    if(!session?.user) return LoginPopup({ redirectTo: "/signup" });

    const user = await api.profile.get({ userId: session?.user.id });
    //if(user?.signupComplete) redirect("/profile");
    if(!user) {
        await signOut();
        return redirect("/signup");
    }
}