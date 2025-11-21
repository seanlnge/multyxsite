"use client";

import { useState, useEffect, useMemo } from "react";
import type { Session } from "next-auth";
import { api } from "~/trpc/react";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger, SheetContent } from "@/components/ui/sheet";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Bell, Menu, Moon, Search, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";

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
import Image from "next/image";

export function SignedInNavigation(props: { user: Session['user'], transparent?: boolean }) {
    const user = props.user;

    const router = useRouter();
    const [theme, setTheme] = useState<'light' | 'dark'>('dark');
    const [notifications, setNotifications] = useState<Array<{
        id: string;
        userId: string;
        action: string | null;
        title: string;
        message: string;
        read: boolean;
        received: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>>([]);
    
    // Fetch all notifications once on mount
    const { data: allNotifications } = api.profile.notifications.useQuery(undefined, { 
        refetchOnMount: true,
        refetchOnWindowFocus: false
    });
    
    // Poll for unreceived notifications
    const { data: unreceivedNotifications = [] } = api.profile.unreceivedNotifications.useQuery(undefined, { 
        refetchInterval: 3000 
    });
    
    const { mutate: readMutate } = api.profile.markAsRead.useMutation();

    // Update notifications list when new data arrives
    useEffect(() => {
        if (allNotifications) {
            setNotifications(allNotifications);
        }
    }, [allNotifications]);

    // Merge unreceived notifications into the list
    useEffect(() => {
        if (unreceivedNotifications.length > 0) {
            setNotifications(prev => {
                const existingIds = new Set(prev.map(n => n.id));
                const newNotifications = unreceivedNotifications.filter(n => !existingIds.has(n.id));
                
                // Add new notifications and mark them as received in the local state
                const updatedNotifications = [
                    ...newNotifications.map(n => ({ ...n, received: true })),
                    ...prev
                ];
                
                // Sort by creation date (newest first)
                return updatedNotifications.sort((a, b) => 
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );
            });
        }
    }, [unreceivedNotifications]);

    const unreadCount = useMemo(() => notifications.filter(notif => !notif.read).length, [notifications]);

    useEffect(() => {
        // Check if user has a saved theme preference
        const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
        if (savedTheme) {
            setTheme(savedTheme);
            if (savedTheme === 'dark') {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        } else {
            // Check system preference
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            setTheme(prefersDark ? 'dark' : 'light');
            if (prefersDark) {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    function markAsRead(notificationId: string) {
        readMutate({ notificationIds: [notificationId] });
        setNotifications(prev => 
            prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
        );
    }

    function markAllAsRead() {
        const unreadNotifs = notifications.filter(n => !n.read);
        if(unreadNotifs.length > 0) {
            readMutate({ notificationIds: unreadNotifs.map(n => n.id) });
            setNotifications(prev => 
                prev.map(n => ({ ...n, read: true }))
            );
        }
    }

    return (<><nav className={`fixed w-full !z-50 h-12 text-m-white shadow-md p-4 flex justify-between items-center transition-colors duration-300 ${props.transparent ? "bg-transparent shadow-none hover:bg-m-black/75" : "bg-m-black shadow-md"}`}>
        <Button variant="ghost" className="text-m-white" onClick={() => router.push("/")}>
            <Image src="/multyx_logo.png" alt="Multyx Logo" width={32} height={32} />
            <span className="text-lg font-bold"> Multyx<span className="text-m-accent">Create</span></span>
        </Button>

        <div className="gap-6 mr-auto">
            <Link href="/documentation">
                <Button variant="link" className="text-m-white">Documentation</Button>
            </Link>
            <Link href="/explore">
                <Button variant="link" className="text-m-white">Explore</Button>
            </Link>
            <Link href="/new">
                <Button variant="link" className="text-m-white">New Game</Button>
            </Link>
        </div>

        <div className="hidden md:flex gap-6 ml-auto mr-8">
            <Button variant="ghost" size="icon" className="text-m-white">
                <Search />
            </Button>
            <Button variant="ghost" size="icon" className="text-m-white" onClick={toggleTheme}>
                {theme === 'light' ? <Sun /> : <Moon />}
            </Button>
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                    <Button variant="link" size="icon" className="text-m-white relative">
                        <Bell />
                        {unreadCount > 0 && (
                            <Badge variant="destructive" className="absolute -top-0.5 -right-0.5 h-4 w-4 p-0 flex items-center justify-center">
                                {unreadCount}
                            </Badge>
                        )}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-96 p-0 m-2 dark:text-m-white dark:bg-m-primary-blueshift">
                    <DropdownMenuLabel className="px-4 py-2">
                        <div className="flex flex-row items-center">
                            <h1 className="font-bold mr-auto">Notifications</h1>
                            <Button variant="outline" className="text-m-white bg-m-primary-blueshift m-0 p-1 px-2 h-auto" onClick={() => markAllAsRead()}>Read All</Button>
                        </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <div className="max-h-96 overflow-y-auto dark:bg-m-primary-blueshift">
                        {notifications.length === 0 ? (
                            <div className="p-4 text-center text-muted-foreground dark:text-m-white/50">
                                No notifications
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <div key={notification.id} className="p-4 border-b last:border-b-0 dark:border-m-white/20 hover:bg-m-white-hover dark:hover:bg-violet-500/20 cursor-pointer" onClick={() => markAsRead(notification.id)}>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center justify-between leading-none">
                                            { notification.action ? <Link href={notification.action} className="hover:underline underline-offset-2" onClick={() => markAsRead(notification.id)}>
                                                <h1 className={notification.read ? "font-medium" : "font-bold"}>{notification.title}</h1>
                                            </Link> : <h1 className={notification.read ? "font-medium" : "font-bold"}>{notification.title}</h1> }
                                            {!notification.read && (
                                                <Badge variant="secondary" className="ml-2">New</Badge>
                                            )}
                                        </div>
                                        <span className="text-sm text-muted-foreground">{notification.message}</span>
                                        <span className="text-xs text-muted-foreground">
                                            {new Date(notification.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
        
        <div className="hidden md:block">
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger>
                    <Avatar className="size-8 border-1 border-m-primary">
                        <AvatarImage src={`https://d1qgib74a8xma4.cloudfront.net/${user.id}`} />
                        <AvatarFallback>You</AvatarFallback>
                    </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-40 m-4 dark:bg-m-primary-blueshift dark:text-m-white">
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
    </nav>{!props.transparent && <div className="h-12" />}</>);
}

export function SignedOutNavigation(props: { transparent?: boolean }) {
    const [open, setOpen] = useState(false);
    const [theme, setTheme] = useState<'light' | 'dark'>('dark');
    const router = useRouter();

    useEffect(() => {
        // Check if user has a saved theme preference
        const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
        if (savedTheme) {
            setTheme(savedTheme);
            if (savedTheme === 'dark') {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        } else {
            // Check system preference
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            setTheme(prefersDark ? 'dark' : 'light');
            if (prefersDark) {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    return (<><nav className={`fixed w-full !z-50 h-12 text-m-white shadow-md p-4 flex justify-between items-center transition-colors duration-300 ${props.transparent ? "bg-transparent shadow-none hover:bg-m-black/75" : "bg-m-black shadow-md"}`}>
        <Button variant="ghost" className="text-m-white" onClick={() => router.push("/")}>
            <Image src="/multyx_logo.png" alt="Multyx Logo" width={32} height={32} />
            <span className="text-xl font-bold"> Multyx<span className="text-m-accent">Create</span></span>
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
            <Button variant="ghost" size="icon" className="text-m-white" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun /> : <Moon />}
            </Button>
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
                    <a href="#" className="hover:text-blue-500" onClick={() => setOpen(false)}>Documentation</a>
                    <a href="#" className="hover:text-blue-500" onClick={() => setOpen(false)}>Explore</a>
                    <a href="#" className="hover:text-blue-500" onClick={() => setOpen(false)}>Pricing</a>
                    <Button variant="outline" className="mt-4">Sign In</Button>
                </div>
            </SheetContent>
            </Sheet>
        </div>
    </nav>{!props.transparent && <div className="h-12" />}</>);
}

export default function Navigation(props: { user ?: Session['user'], transparent?: boolean }) {
    return props.user
        ? <SignedInNavigation user={props.user} transparent={props.transparent} />
        : <SignedOutNavigation transparent={props.transparent} />;
}