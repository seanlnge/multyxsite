"use client";

import { loadStripe } from "@stripe/stripe-js";
import { Button } from "../components/ui/button";
import { api } from "~/trpc/react";
import { useState } from "react";
import { redirect } from "next/navigation";

function PriceCard({ tokens, price, loggedIn }: { tokens: number, price: string, loggedIn: boolean }) {
    const [disabled, setDisabled] = useState(false);
    const { mutate: createCheckout } = api.stripe.createCheckoutSession.useMutation();

    function makePayment() {
        setDisabled(true);
        if(!loggedIn) redirect("/login");

        void (async () => {
            const stripe = await loadStripe("pk_test_51Qz8WDQNJm6fSQ4qjO8Jl5FKLoBlIvyzV0omfW1FOzfgvs9iHjiEBwNtAKMVEtjNL7BweohhSviPpPPR4ctu8qwe002a7tg2Sx");
            
            createCheckout({ package: tokens.toString() as "500" | "1600" | "4000" }, {
                onSuccess: id => stripe?.redirectToCheckout({ sessionId: id }) as void,
                onError: () => setDisabled(false)
            });
        })();
    }
    
    return <div className="rounded-lg flex flex-col bg-white/80 h-[30vw] w-[20vw] p-8 shadow-2xl shadow-black/70 hover:shadow-black/40 hover:-translate-y-1 transition-transform">
        <div className="flex flex-row gap-4 items-center mb-16">
            <h2 className="text-3xl">{price}</h2>
            <p className="ml-auto"><span className="text-m-accent-dark font-bold">{tokens}</span> deploy tokens</p>
        </div>
        
        <div className="mt-auto flex flex-col gap-6">
            <p className="text-center font-medium font-header">With {tokens} tokens you can run a server continuously for</p>
            <div className="flex flex-row items-center gap-4">
                <p className="mr-auto">Basic</p>
                <h5 className="text-lg">{Math.round(tokens/12)} Days</h5>
            </div>
            <div className="flex flex-row items-center gap-4">
                <p className="mr-auto">Standard</p>
                <h5 className="text-lg">{Math.round(tokens/48)} Days</h5>
            </div>
            <div className="flex flex-row items-center gap-4">
                <p className="mr-auto">Large</p>
                <h5 className="text-lg">{Math.round(tokens/96)} Days</h5>
            </div>
        </div>

        <Button disabled={disabled} onClick={() => {
            void makePayment();
        }} className="mt-16 w-full bg-[url(/gradient_dream.png)] bg-fixed font-semibold text-lg shadow-lg transition-shadow hover:shadow-sm">Buy</Button>
    </div>;
}

export default function Pricing(props: { loggedIn: boolean }) {
    return <div className="bg-[url(/gradient_purple.png)] bg-cover bg-center bg-fixed h-[calc(100svh-72px)] flex flex-col justify-center items-center gap-16">
        <h1 className="text-5xl font-bold">Pricing</h1>
        
        <div className="flex flex-row gap-16">
            <PriceCard {...props} tokens={500} price="$8" />
            <PriceCard {...props} tokens={1600} price="$24" />
            <PriceCard {...props} tokens={4000} price="$56" />
        </div>
    </div>;
}