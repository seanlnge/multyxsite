import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import { LoginBox } from "./login";

export default async function () {
    const session = await auth();

    if(session?.user) return redirect("/profile");

    return (
        <LoginBox />
    );
}