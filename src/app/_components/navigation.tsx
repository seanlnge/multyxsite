"use client";

import { auth } from "~/server/auth";
import { users } from "~/server/db/schema";

export default function NavigationBar({ signedIn }: { signedIn: boolean }) {
    return (
        <div className="container flex justify-between bg-black">
            <div>
                <p>Multyx</p>
            </div>
            <div>
                <div>
                    <i className="fa-solid fa-gamepad"></i>
                    <p>Browse Games</p>
                </div>
                <div>
                    <i className="fa-solid fa-code"></i>
                    <p>Your Projects</p>
                </div>
                {signedIn &&
                    <div className="flex flex-col gap-8" onClick={() => window.location.href="/profile"}>
                        <i className="fa-solid fa-user"></i>
                        <p>View Profile</p>
                    </div>
                }
            </div>
        </div>
    )
}