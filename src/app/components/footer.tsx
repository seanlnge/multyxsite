"use client";

import type { Session } from 'next-auth';
import Link from 'next/link';
import { Button } from './ui/button';
import { Book, Compass, Gamepad, GitBranch, Key, LogIn, LogOut, Mail, Paperclip, Phone, PlusSquare, UserPen, Wallet } from 'lucide-react';
import Image from 'next/image';

export default function Footer(props: { user?: Session['user'] }) {

    return <div className="p-8 md:p-16 flex flex-col md:flex-row items-start md:items-center justify-center min-h-72 md:h-72 bg-m-black text-m-white gap-8 md:gap-6 z-50!">
        <div className='flex flex-col w-full md:flex-1 h-full gap-4'>
            <div className="flex flex-row gap-2 items-center"><Image src="/multyx_logo.png" alt="Multyx Logo" width={32} height={32} /><h1 className="text-xl font-bold"> Multyx<span className="text-m-accent">.io</span></h1></div>
            <p className="text-sm font-light md:pr-16">Framework and hosting service designed to simplify the creation of multiplayer browser games, along with handling deployments and configuration with minimal hassle.</p>
            <p className="mt-auto text-sm font-extralight hidden md:block">Copyright 2025 Multyx.io. All rights reserved.</p>
        </div>
        <div className="grid grid-cols-2 md:flex md:flex-row gap-8 md:gap-6 md:flex-[3] w-full">
            <div className='flex flex-col h-full items-start md:flex-1'>
                <h1 className="text-sm font-bold text-m-accent">Overview</h1>
                <Link href="/about"><Button variant="link" className="p-0 text-m-white"><Paperclip />About</Button></Link>
                <Link href="/docs"><Button variant="link" className="p-0 text-m-white"><Book />Documentation</Button></Link>
                <Link href="/explore"><Button variant="link" className="p-0 text-m-white"><Compass />Explore</Button></Link>
                <Link href="/contact"><Button variant="link" className="p-0 text-m-white"><Phone />Contact</Button></Link>
            </div>
            { props.user ? <div className='flex flex-col h-full items-start md:flex-1'>
                <h1 className="text-sm font-bold text-m-accent">Account</h1>
                <Link href="/profile"><Button variant="link" className="p-0 text-m-white"><UserPen />Profile</Button></Link>
                <Link href="/profile/games"><Button variant="link" className="p-0 text-m-white"><Gamepad />Your Games</Button></Link>
                <Link href="/new"><Button variant="link" className="p-0 text-m-white"><PlusSquare />New Game</Button></Link>
                <Link href="/signout"><Button variant="link" className="p-0 text-m-white"><LogOut />Sign Out</Button></Link>
            </div> : <div className='flex flex-col h-full items-start md:flex-1'>
                <h1 className="text-sm font-bold text-m-accent">Account</h1>
                <Link href="/login"><Button variant="link" className="p-0 text-m-white"><LogIn />Log In</Button></Link>
                <Link href="/signup"><Button variant="link" className="p-0 text-m-white"><Key />Sign Up</Button></Link>
                <Link href="/pricing"><Button variant="link" className="p-0 text-m-white"><Wallet />Pricing</Button></Link>
            </div>}
            <div className='flex flex-col h-full items-start md:flex-1'>
                <h1 className="text-sm font-bold text-m-accent">Contact</h1>
                <Link href="mailto:seanlange74@gmail.com"><Button variant="link" className="p-0 text-m-white"><Mail />Email</Button></Link>
                <Link href=""><Button variant="link" className="p-0 text-m-white"><Book />Documentation</Button></Link>
                <Link href="https://github.com/seanlnge/multyx"><Button variant="link" className="p-0 text-m-white"><GitBranch />Github</Button></Link>
                <Link href="/contact"><Button variant="link" className="p-0 text-m-white"><Phone />Contact</Button></Link>
            </div>
        </div>
        <p className="text-sm font-extralight md:hidden pt-4 border-t border-m-white/10 w-full text-center">Copyright 2025 Multyx.io. All rights reserved.</p>
    </div>;
}