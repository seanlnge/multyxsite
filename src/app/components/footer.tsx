"use client";

import type { Session } from 'next-auth';
import Link from 'next/link';
import { Button } from './ui/button';
import { useRouter } from 'next/navigation';
import { Book, CircleSlash2, Gamepad, GitBranch, Key, LogIn, LogOut, Mail, Paperclip, Phone, PlusSquare, UserPen, Wallet } from 'lucide-react';

export default function Footer(props: { user?: Session['user'] }) {
    const router = useRouter();

    return <div className="p-16 flex flex-row items-center justify-center h-72 bg-m-black text-m-white gap-6 !z-50">
        <div className='flex flex-col w-[calc(40vw-32px)] h-full'>
            <div className="flex flex-row gap-2 items-center"><CircleSlash2 className="size-4" /><span className="text-xl font-bold"> Multyx<span className="text-m-accent">Create</span></span></div>
            <p className="text-sm font-light pr-16 pt-4">Framework and hosting service designed to simplify the creation of multiplayer browser spaces, along with handling deployments and configuration with minimal hassle.</p>
            <p className="mt-auto text-sm font-extralight">Copyright 2025 Multyx</p>
        </div>
        <div className='flex flex-col flex-1 h-full'>
            <h1 className="text-sm font-bold text-m-accent">Overview</h1>
            <Link href="/about"><Button variant="link" className="p-0 text-m-white"><Paperclip />About</Button></Link>
            <Link href="/docs"><Button variant="link" className="p-0 text-m-white"><Book />Documentation</Button></Link>
            <Link href="https://github.com/seanlnge/multyx"><Button variant="link" className="p-0 text-m-white"><GitBranch />Github</Button></Link>
            <Link href="/contact"><Button variant="link" className="p-0 text-m-white"><Phone />Contact</Button></Link>
        </div>
        { props.user ? <div className='flex flex-col flex-1 h-full'>
            <h1 className="text-sm font-bold text-m-accent">Account</h1>
            <Link href="/profile"><Button variant="link" className="p-0 text-m-white"><UserPen />Profile</Button></Link>
            <Link href="/profile/spaces"><Button variant="link" className="p-0 text-m-white"><Gamepad />Your Spaces</Button></Link>
            <Link href="/new"><Button variant="link" className="p-0 text-m-white"><PlusSquare />New Space</Button></Link>
            <Link href="/signout"><Button variant="link" className="p-0 text-m-white"><LogOut />Sign Out</Button></Link>
        </div> : <div className='flex flex-col flex-1 h-full'>
            <h1 className="text-sm font-bold text-m-accent">Account</h1>
            <Link href="/login"><Button variant="link" className="p-0 text-m-white"><LogIn />Log In</Button></Link>
            <Link href="/signup"><Button variant="link" className="p-0 text-m-white"><Key />Sign Up</Button></Link>
            <Link href="/pricing"><Button variant="link" className="p-0 text-m-white"><Wallet />Pricing</Button></Link>
        </div>}
        <div className='flex flex-col flex-1 h-full'>
            <h1 className="text-sm font-bold text-m-accent">Contact</h1>
            <Link href="mailto:seanlange74@gmail.com"><Button variant="link" className="p-0 text-m-white"><Mail />Email</Button></Link>
            <Link href=""><Button variant="link" className="p-0 text-m-white"><Book />Documentation</Button></Link>
            <Link href="https://github.com/seanlnge/multyx"><Button variant="link" className="p-0 text-m-white"><GitBranch />Github</Button></Link>
            <Link href="/contact"><Button variant="link" className="p-0 text-m-white"><Phone />Contact</Button></Link>
        </div>
    </div>;
}