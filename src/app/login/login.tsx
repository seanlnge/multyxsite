"use client";

import { signIn, getProviders, getCsrfToken } from "next-auth/react";
import { useEffect, useState } from "react";
import Error from "next/error";

export function LoginBox() {
    const [providers, setProviders] = useState({});
    const [csrfToken, setCsrfToken] = useState("");

    useEffect(() => {
        async function loadProviders() {
            const auth = await getProviders();
            if(!auth) return new Error({ statusCode: 503, title: "No providers given" });
            setProviders(auth);
  
            const csrf = await getCsrfToken();
            if(!csrf) return new Error({ statusCode: 503, title: "No CRSF token" });
            setCsrfToken(csrf)
        }
        loadProviders();
    }, []);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Sign in to continue</h1>
            <input type="hidden" name="csrfToken" value={csrfToken}></input>
            {Object.values(providers as NonNullable<Awaited<ReturnType<typeof getProviders>>>).map(provider => (
                <button
                    onClick={() => signIn(provider.id, { redirectTo: "/profile" })}
                    key={provider.id}
                    className="mb-2 w-64"
                >Sign in with {provider.name}</button>
            ))}
        </div>
    )
}