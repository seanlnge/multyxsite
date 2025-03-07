import { api } from "~/trpc/server";
import Error500 from "../pages/500";
import { auth } from "~/server/auth";
import Navigation from "../components/navigation";
import Footer from "../components/footer";
import Link from "next/link";
import { Button } from "../components/ui/button";
import { TRPCError } from "@trpc/server";
import Error400 from "../pages/400";

export default async function Success({ searchParams }: { searchParams: Promise<{ id: string }> }) {
    const checkoutId = (await searchParams).id;
    if(!checkoutId) return Error400({
        message: "Must include checkout ID in search parameter query",
        redirect: "/profile"
    });

    const session = await auth();
    const response = await api.stripe.redeemTokens({ checkoutId });

    if(!("status" in response)) return response.code == "BAD_REQUEST" ? Error400({
        message: response.message,
        redirect: "/profile"
    }) : Error500({
        message: "Unfortunately, there was an error redeeming your tokens. Please reach out to us at seanlange74@gmail.com for assistance and additional compensation.",
        redirect: "/profile"
    });

    return <main>
        <Navigation user={session?.user} />
        <div className="size-[72px]" />
        <div className="flex flex-col gap-8 items-center justify-center h-[calc(100svh-72px)] bg-[url(/gradient_dream.png)]">
            <h1 className="text-m-black text-3xl">You Now Have <span>{response.tokenTotal.toFixed(2)}</span> Deploy Tokens</h1>
            <p className="text-m-black">Thank you for supporting Multyx and we hope you enjoy your creation experience!</p>
            <div className="flex flex-row gap-24">
                <Link href="/profile"><Button className="bg-m-primary-shallow text-m-white">Go to Profile</Button></Link>
                <Link href="/new"><Button className="bg-m-primary-dark text-m-white">Let's Build Something</Button></Link>
            </div>
        </div>
        <Footer user={session?.user} />
    </main>
}