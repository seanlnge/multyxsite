import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import Navigation from "~/app/components/navigation";

export default async function () {
    const session = await auth();
    if(!session) return redirect("/login");

    return <main>
        <iframe srcDoc="">
        
        </iframe>
    </main>
}