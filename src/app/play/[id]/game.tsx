"use client";

export default function Gameplay({ id, clientHash }: { id: number, clientHash: string }) {
    return <main className="w-[100vw] h-[100vh]">
        <iframe
            className="size-full border-none"
            sandbox="allow-scripts allow-same-origin"
            src={`https://d35vyw9s0rf6pr.cloudfront.net/${id}_${clientHash}/index.html`}
        >
            <meta
                httpEquiv="Content-Security-Policy"
                content="connect-src wss://ws.multyx.io:8443;"
            ></meta>
        </iframe>
    </main>;
}
