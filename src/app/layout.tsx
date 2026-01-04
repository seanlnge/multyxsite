import "~/styles/globals.css";

import { Chocolate } from "~/fonts/chocolate";
import { ChakraPetch } from "~/fonts/chakrapetch";
import { RobotoMono } from "~/fonts/robotomono";

import { type Metadata } from "next";

import { TRPCReactProvider } from "~/trpc/react";

import { Toaster } from "@/components/ui/toaster"

export const metadata: Metadata = {
    title: "Multyx.io",
    description: "Build and play multiplayer games instantly with drag and drop blocks.",
    icons: [{ rel: "icon", url: "/favicon.ico" }],
    openGraph: {
        images: [{ url: "https://multyx.io/images/overviewoggraph.png" }],
        title: "Build multiplayer games with Multyx.io",
        description: "Create and play multiplayer games instantly with drag and drop blocks. No coding required.",
    },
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