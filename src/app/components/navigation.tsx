"use client";

import { useState } from "react";
import type { Session } from "next-auth";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger, SheetContent } from "@/components/ui/sheet";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { CircleSlash2, Dice5, Grid2X2Plus, Menu } from "lucide-react";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"

import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

export function SignedInNavigation(props: { user: Session['user'] }) {
    const user = props.user;
    const router = useRouter();

    return (<nav className="relative bg-white shadow-md p-4 flex justify-between items-center text-sm h-14 !z-50">
        <Button variant="ghost" onClick={() => router.push("/")}>
            <CircleSlash2 /><span className="text-xl font-bold"> Multyx</span>
        </Button>

        <div className="gap-6 mr-auto">
            <Button variant="link">
                <Link href="/documentation">Documentation</Link>
            </Button>
            <Button variant="link">
                <Link href="/documentation">Explore</Link>
            </Button>
            <Button variant="link">
                <Link href="/documentation">Github</Link>
            </Button>
        </div>

        <div className="hidden md:flex gap-6 ml-auto mr-8">
            <Button variant="link" size="icon">
                <Link href="/games"><Dice5 /></Link>
            </Button>
            <Button variant="link" size="icon">
                <Link href="/game/new"><Grid2X2Plus /></Link>
            </Button>
        </div>
        
        <div className="hidden md:block">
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
        </div>
    </nav>);
}

export function SignedOutNavigation() {
    const [open, setOpen] = useState(false);
    
    return (
        <nav className="bg-white shadow-md p-4 flex justify-between items-center">
        <div className="text-xl font-bold">Multyx</div>
        
        
            <div className={`hidden md:flex gap-8`}>
                <a href="#" className="hover:text-blue-500">About</a>
                <a href="#" className="hover:text-blue-500">Docs</a>
                <a href="#" className="hover:text-blue-500">Github</a>
            </div>
        <div className="hidden md:block">
            <Button variant="outline">
                <Link href="/login">Sign In</Link>
            </Button>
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
                    <Button variant="outline" className="mt-4">Sign In</Button>
                </div>
            </SheetContent>
            </Sheet>
        </div>
    </nav>
    )
}

export default function Navigation(props: { user ?: Session['user'] }) {
    return props.user
        ? <SignedInNavigation user={props.user} />
        : <SignedOutNavigation />;
}