import "~/styles/globals.css";

import { Chocolate } from "~/fonts/chocolate";
import { ChakraPetch } from "~/fonts/chakrapetch";
import { RobotoMono } from "~/fonts/robotomono";

import { type Metadata } from "next";

import { TRPCReactProvider } from "~/trpc/react";

import { Toaster } from "@/components/ui/toaster"

export const metadata: Metadata = {
    title: "Multyx Create",
    description: "Create a Multyx game",
    icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${Chocolate.variable} ${ChakraPetch.variable} ${RobotoMono.variable}`}>
            <body>
                <TRPCReactProvider>{children}</TRPCReactProvider>
                <Toaster />
            </body>
        </html>
    );
}