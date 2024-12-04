import { redirect } from "next/navigation";
import NavigationBar from "~/app/_components/navigation";
import { auth, signIn } from "~/server/auth";
import Button from './button';

export default async function LoginPopup({ redirectTo }: { redirectTo: string } = { redirectTo: "/profile" }) {
    const session = await auth();
    if(session?.user) redirect(redirectTo);

    return (
        <main>
            <NavigationBar signedIn={false} />
            <div>
                <Button
                    text="Sign in with Google"
                    callback={() => signIn("google", { redirectTo })}
                />
            </div>
        </main>
    )
}