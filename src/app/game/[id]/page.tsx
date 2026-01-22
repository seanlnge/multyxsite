import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import NavigationBar from "~/app/components/navigation";
import Error404 from "~/app/pages/404";
import { GamePage } from "./game";
import { headers } from "next/headers";
import type { Metadata } from "next";

const getBaseUrl = async () => {
    const headerList = await headers();
    const forwardedProto = headerList.get("x-forwarded-proto");
    const protocol = forwardedProto ?? "https";
    const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
    if (!host) return "https://multyx.io";
    return `${protocol}://${host}`;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const id = parseInt((await params).id);
    if (Number.isNaN(id)) {
        return {
            title: "Game Not Found",
            description: "Unfortunately, this game was not found."
        };
    }

    const baseUrl = await getBaseUrl();
    const game = await api.game.get({ gameId: id, creator: true });
    if (!game) {
        return {
            title: "Game Not Found",
            description: "Unfortunately, this game was not found."
        };
    }

    const imageUrl = await api.game.getPresignedImageGetUrl({ gameId: id });
    const ogImageUrl = imageUrl ?? new URL("/gradient_purple.png", baseUrl).toString();
    const ogLogoUrl = new URL("/logo.png", baseUrl).toString();

    return {
        title: game.name,
        description: game.tagline ?? "Play this game on Multyx.io.",
        openGraph: {
            type: "website",
            title: game.name,
            description: game.tagline ?? "Play this game on Multyx.io.",
            url: new URL(`/game/${id}`, baseUrl),
            images: [{ url: ogImageUrl }, { url: ogLogoUrl, alt: "Multyx.io Logo" }]
        }
    };
}

export default async function GameViewPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    const game = await api.game.get({ gameId: id, creator: true });
    if(game == null) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    const baseUrl = await getBaseUrl();
    const shareUrl = new URL(`/game/${id}`, baseUrl).toString();

    return (
        <main>
            <NavigationBar user={session?.user} />
            <GamePage game={game} owner={session?.user.id == game.createdById} shareUrl={shareUrl} />
        </main>
    );
}