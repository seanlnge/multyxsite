import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { NewGameFlow } from "./new";

export default async function () {
    const session = await auth();
    if(!session) return redirect("/login");

    return <NewGameFlow />;
}