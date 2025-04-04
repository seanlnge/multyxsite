"use client";

import { useState } from "react";
import type { Session } from "next-auth";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger, SheetContent } from "@/components/ui/sheet";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { CircleSlash2, Dice5, ExternalLink, Grid2X2Plus, Menu, SquareArrowOutUpRight, SquareArrowUpRight } from "lucide-react";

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

    return (<nav className="fixed w-full !z-50 bg-m-black text-m-white shadow-md p-4 flex justify-between items-center border-b-2 border-m-primary-dark">
        <Button variant="ghost" onClick={() => router.push("/")}>
            <CircleSlash2 /><span className="text-xl font-bold"> Multyx<span className="text-m-accent">Create</span></span>
        </Button>

        <div className="gap-6 mr-auto">
            <Link href="/documentation">
                <Button variant="link" className="text-m-white">Documentation</Button>
            </Link>
            <Link href="/explore">
                <Button variant="link" className="text-m-white">Explore</Button>
            </Link>
            <Link href="/pricing">
                <Button variant="link" className="text-m-white">Pricing</Button>
            </Link>
        </div>

        <div className="hidden md:flex gap-6 ml-auto mr-8">
            <Link href="/games">
                <Button variant="link" size="icon" className="text-m-white">
                    <Dice5 />
                </Button>
            </Link>
            <Button variant="link" size="icon" className="text-m-white">
                <Link href="/new"><Grid2X2Plus /></Link>
            </Button>
        </div>
        
        <div className="hidden md:block">
            <DropdownMenu>
                <DropdownMenuTrigger>
                    <Avatar className="size-8">
                        <AvatarImage src={`https://d1qgib74a8xma4.cloudfront.net/${user.id}`} />
                        <AvatarFallback>You</AvatarFallback>
                    </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-40 m-4">
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <Link href="/profile">
                        <DropdownMenuItem>
                            Profile
                        </DropdownMenuItem>
                    </Link>
                    <Link href="/new">
                        <DropdownMenuItem>
                            New Game
                        </DropdownMenuItem>
                    </Link>
                    <Link href="/profile#settings">
                        <DropdownMenuItem>
                            Settings
                        </DropdownMenuItem>
                    </Link>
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
    const router = useRouter();
    
    return (<nav className="fixed w-full !z-50 bg-m-black text-m-white shadow-md p-4 flex justify-between items-center border-b-2 border-m-primary-dark">
        <Button variant="ghost" onClick={() => router.push("/")}>
            <CircleSlash2 /><span className="text-xl font-bold"> Multyx<span className="text-m-accent">Create</span></span>
        </Button>

        <div className="gap-6 mr-auto">
            <Link href="/documentation">
                <Button variant="link" className="text-m-white">Documentation</Button>
            </Link>
            <Link href="/explore">
                <Button variant="link" className="text-m-white">Explore</Button>
            </Link>
            <Link href="/pricing">
                <Button variant="link" className="text-m-white">Pricing</Button>
            </Link>
        </div>

        <div className="hidden md:flex gap-3">
            <Link href="/login" className="text-m-white">
                <Button variant="link" className="text-m-white w-24">
                    Sign In
                </Button>
            </Link>
            <Link href="/signup" className="text-m-white">
                <Button className="text-m-black bg-m-accent hover:bg-m-accent-dark w-24">
                    Sign Up
                </Button>
            </Link>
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
    </nav>);
}

export default function Navigation(props: { user ?: Session['user'] }) {
    return props.user
        ? <SignedInNavigation user={props.user} />
        : <SignedOutNavigation />;
}