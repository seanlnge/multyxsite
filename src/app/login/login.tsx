"use client";

import { signIn } from "next-auth/react";

export function LoginBox() {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Sign in to continue</h1>
            <button onClick={() => signIn("google", { redirectTo: "/profile" })} className="mb-2 w-64">Sign in with Google</button>
            <button onClick={() => signIn("github", { redirectTo: "/profile" })} className="mb-2 w-64">Sign in with Github</button>
        </div>
    )
}