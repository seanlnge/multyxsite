"use client";

import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { Button } from "../components/ui/button";
import { api } from "~/trpc/react";
import { useRef, useState, useEffect } from "react";
import { redirect } from "next/navigation";
import { BubbleBackground } from "../components/aesthetic/bubble";
import { Creator } from "~/server/db/schema";
import { Trophy, Globe, Rocket, Users, Book, User, Share } from "lucide-react";
import { ScrollArea, ScrollBar } from "../components/ui/scroll-area";
import { DialogContent, Dialog, DialogTrigger, DialogTitle, DialogHeader } from "../components/ui/dialog";

const STRIPE_PUBLIC_KEY = "pk_test_51Qz8WDQNJm6fSQ4qjO8Jl5FKLoBlIvyzV0omfW1FOzfgvs9iHjiEBwNtAKMVEtjNL7BweohhSviPpPPR4ctu8qwe002a7tg2Sx";

function EmbeddedCheckoutComponent({ tier }: { tier: "standard" | "premium" }) {
    const { mutate: createCheckout } = api.stripe.createCheckoutSession.useMutation();
    const [loading, setLoading] = useState(true);
    
    const stripePromise = loadStripe(STRIPE_PUBLIC_KEY);
    const clientSecret = useRef<string | null>(null);

    useEffect(() => {
        createCheckout({ tier }, {
            onSuccess: secret => {
                if(!secret) return void setLoading(false);
                clientSecret.current = secret;
                void setLoading(false);
            },
            onError: () => void setLoading(false)
        });
    }, [tier, createCheckout]);

    return (
        <div className="bg-white h-[calc(100vh-128px)]">
            {clientSecret.current ?
                <ScrollArea className="h-full">
                    <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret: clientSecret.current }}>
                        <EmbeddedCheckout />
                    </EmbeddedCheckoutProvider>
                    <ScrollBar orientation="vertical" width="w-1" height="h-1" />
                </ScrollArea>
            : loading ?
                <div className="h-full flex justify-center items-center">
                    <p className="text-m-primary-black/80">Loading...</p>
                </div>
            :
                <div className="h-full flex justify-center items-center">
                    <p className="text-m-primary-black/80">Error creating checkout session</p>
                </div>
            }
        </div>
    );
}


function PriceCard({ tier, loggedIn, children, selected }: { tier: "free" | "standard" | "premium", loggedIn: boolean, children: React.ReactNode, selected: boolean }) {
    function preVerifyPayment() {
        if(!loggedIn) return redirect("/login?redirect=/pricing");
    }

    return (
    <div>
        <div className={`${tier == "standard" ? "ring-m-accent shadow-white/70" : tier == "premium" ? "ring-m-primary-light/60" : "ring-slate-500/60"} h-[30vw] rounded-lg ring-4 flex flex-col bg-m-primary-white/70 backdrop-blur-sm w-[25vw] p-8 gap-4 shadow-2xl ${tier != "free" ? "hover:ring-8" : ""} duration-300`}>
            <div className="flex flex-row gap-4 items-center">
                <h1 className="text-3xl text-center font-extrabold">{tier.charAt(0).toUpperCase() + tier.slice(1)}</h1>
                <div className="flex ml-auto flex-col gap-0 items-end">
                    <h2 className="text-2xl text-m-primary-dark font-bold">${tier == "standard" ? 7 : tier == "premium" ? 17 : 0}</h2>
                    <p className="text-m-primary-black/80 text-sm">per token/month</p>
                </div>
            </div>

            <div className="w-full h-0.5 rounded-full bg-slate-300"></div>

            {children}
            
            <Dialog>
                <DialogTrigger asChild>
                    <Button disabled={selected} onClick={() => {
                        void preVerifyPayment();
                    }} className="mt-auto w-full bg-m-primary bg-fixed font-semibold text-lg shadow-lg transition duration-300 hover:shadow-sm">
                        {selected ? "Selected" : "Select"}
                        {tier == "standard" && <Rocket className="w-4 h-4" />}
                        {tier == "premium" && <Trophy className="w-4 h-4" />}
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Purchase Deploy Tokens</DialogTitle>
                    </DialogHeader>
                    { tier != "free" && <EmbeddedCheckoutComponent tier={tier} /> }
                </DialogContent>
            </Dialog>
        </div>
    </div>);
}

export default function Pricing({ user }: { user: Creator | null }) {
    return <div className="bg-m-primary-black h-screen flex flex-col justify-center items-center gap-8 relative">
        <BubbleBackground interactive={true} className="h-full w-full opacity-50 absolute top-0 left-0 z-10" />
        <div className="flex flex-col gap-2 items-center">
            <h1 className="text-3xl font-bold text-m-white z-20">Deploy your game with Multyx<span className="text-m-accent">Create</span></h1>
            <p className="text-m-white/80 text-sm">Purchase deploy tokens that attach to a game and give it superpowers.</p>
        </div>
        
        <div className="flex flex-row gap-12 z-20">
            <PriceCard selected={true} tier="free" loggedIn={user != null}>
                <div className="flex flex-col gap-4 h-full">
                    <p className="text-m-primary-black/80">Learn to make multiplayer games.</p>
                    <div className="flex flex-col gap-4 items-start mt-auto mb-8">
                        <div className="flex flex-row gap-2 items-center">
                            <Share className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Share your game's link with friends.</p>
                        </div>
                        <div className="flex flex-row gap-2 items-center">
                            <Users className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Handle up to 5 users at once.</p>
                        </div>
                        <div className="flex flex-row gap-2 items-center">
                            <Book className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Get access to all documentation.</p>
                        </div>
                    </div>
                </div>
            </PriceCard>
            <PriceCard selected={false} tier="standard" loggedIn={user != null}>
                <div className="flex flex-col gap-4 h-full">
                    <p className="text-m-primary-black/80">Share your game with the world.</p>
                    <div className="flex flex-col gap-4 items-start mt-auto mb-8">
                        <div className="flex flex-row gap-2 items-center">
                            <Globe className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Share game on the <span className="font-bold text-m-primary">explore page</span>.</p>
                        </div>
                        <div className="flex flex-row gap-2 items-center">
                            <Users className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Handle up to <span className="font-semibold text-m-primary">25 Players</span> at once.</p>
                        </div>
                        <div className="flex flex-row gap-2 items-center">
                            <Book className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Get access to <span className="font-bold text-m-primary">user-made templates</span>.</p>
                        </div>
                    </div>
                </div>
            </PriceCard>
            <PriceCard selected={false} tier="premium" loggedIn={user != null}>
                <div className="flex flex-col gap-4 h-full">
                    <p className="text-m-primary-black/80">Take your games to the next level.</p>
                    <div className="flex flex-col gap-4 items-start mt-auto mb-8">
                        <div className="flex flex-row gap-2 items-center">
                            <Globe className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Share game on the <span className="font-bold text-m-primary">explore page</span>.</p>
                        </div>
                        <div className="flex flex-row gap-2 items-center">
                            <Users className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Handle up to <span className="font-bold text-m-primary">100 players</span> at once.</p>
                        </div>
                        <div className="flex flex-row gap-2 items-center">
                            <Book className="w-4 h-4" />
                            <p className="text-m-primary-black/80">Get access to <span className="font-bold text-m-primary">user-made templates</span>.</p>
                        </div>
                    </div>
                </div>
            </PriceCard>
        </div>
    </div>;
}