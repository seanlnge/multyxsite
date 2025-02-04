"use client";

import { useState } from "react";
import type { Session } from "next-auth";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger, SheetContent } from "@/components/ui/sheet";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Menu } from "lucide-react";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"
import { signOut } from "next-auth/react";

export default function Navbar({ user } : { user ?: Session['user'] }) {
    const [open, setOpen] = useState(false);

    return (<nav className="bg-white shadow-md p-4 flex justify-between items-center">
        <div className="text-xl font-bold">Multyx</div>
        
        {user ? (
            <div className={`hidden md:flex gap-6 ml-auto mr-8`}>
                <a href="/games" className="hover:text-blue-500">Your Games</a>
                <a href="/game/new" className="hover:text-blue-500">New Game</a>
            </div>
        ): (
            <div className={`hidden md:flex gap-8`}>
                <a href="#" className="hover:text-blue-500">About</a>
                <a href="#" className="hover:text-blue-500">Docs</a>
                <a href="#" className="hover:text-blue-500">Github</a>
            </div>
        )}
        
        <div className="hidden md:block">
            {user ? (
                <DropdownMenu>
                    <DropdownMenuTrigger>
                        <Avatar>
                            <AvatarImage src={user.image!} />
                            <AvatarFallback>You</AvatarFallback>
                        </Avatar>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-40 m-4">
                        <DropdownMenuLabel>My Account</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>
                            <Link href="/profile">Profile</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                            <Link href="/profile">Billing</Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>
                            <Button
                                variant="destructive"
                                onClick={async () => await signOut({ redirectTo: "/" })}
                            >Sign Out</Button>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                <Button variant="outline">
                    <Link href="/login">Sign In</Link>
                </Button>
            )}
        </div>
        
        <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={() => setOpen(true)}>
                        <Menu className="w-6 h-6" />
                    </Button>
                </SheetTrigger>
            <SheetContent side="right" className="p-4">
                <div className="flex flex-col gap-4">
                    <a href="#" className="hover:text-blue-500" onClick={() => setOpen(false)}>Home</a>
                    <a href="#" className="hover:text-blue-500" onClick={() => setOpen(false)}>About</a>
                    <a href="#" className="hover:text-blue-500" onClick={() => setOpen(false)}>Services</a>
                    <a href="#" className="hover:text-blue-500" onClick={() => setOpen(false)}>Contact</a>
                    {user ? (
                        <Avatar>
                            <AvatarImage src={user.image!} />
                            <AvatarFallback>You</AvatarFallback>
                        </Avatar>
                    ) : (
                        <Button variant="outline" className="mt-4">Sign In</Button>
                    )}
                </div>
            </SheetContent>
            </Sheet>
        </div>
    </nav>);
}