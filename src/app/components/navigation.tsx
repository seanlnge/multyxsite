"use client";

import { useState, useEffect, useMemo } from "react";
import type { Session } from "next-auth";
import { api } from "~/trpc/react";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Bell, Calendar, Coins, Gamepad, GitCompare, LogOut, Menu, Moon, Search, Settings, Sun, User, X, Mail, Home, Book, Compass, PlusSquare, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { Creator } from "~/server/db/schema";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

function ProfileDropdown({ userData }: { userData: Creator | undefined }) {
    const router = useRouter();
    
    if(!userData) return;

    const deploymentCount = userData.games?.reduce((acc, game) => acc + (game.deployment ? 1 : 0), 0) ?? 0;
    return (<TooltipProvider>
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger>
                <Avatar className="size-8 border border-m-primary">
                    <AvatarImage src={`https://d1qgib74a8xma4.cloudfront.net/${userData.id}`} />
                    <AvatarFallback>You</AvatarFallback>
                </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-60 m-4 p-6 border-none dark:bg-m-primary-blueshift/75 bg-m-white/25 backdrop-blur-md dark:text-m-white text-m-black">
                <Button variant="ghost" size="icon" className="absolute top-0 right-0 text-slate-500 hover:bg-transparent"><X className="size-4" /></Button>
                <div className="flex flex-col gap-4 items-center w-full">
                    <div className="w-full flex flex-col items-center justify-center gap-4">
                        <Avatar className="size-16 border-2 border-m-accent">
                            <AvatarImage src={`https://d1qgib74a8xma4.cloudfront.net/${userData.id}`} />
                            <AvatarFallback>You</AvatarFallback>
                        </Avatar>
                        <h3 className="text-m-black dark:text-m-white text-lg font-header font-light">Hey, <span className="text-m-accent font-bold">{userData.displayName}</span></h3>
                    </div>
                    <Separator className="w-full dark:bg-m-white/20 bg-m-black/20" />
                    <div className="w-full flex flex-row items-stretch justify-evenly">
                        <Tooltip>
                            <TooltipTrigger>
                                <div className="flex flex-col items-center justify-between rounded-md p-2 px-4 bg-m-primary-dark/30 dark:bg-m-primary/10">
                                    <Gamepad className="size-6 text-m-primary-black dark:text-m-primary-ultralight" />
                                    <p className="text-m-black dark:text-m-white text-lg font-header">{deploymentCount}</p>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent>
                                Total Deployments
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger>
                                <div className="flex flex-col items-center justify-between rounded-md p-2 px-4 bg-m-primary-dark/30 dark:bg-m-primary/10">
                                    <GitCompare className="size-6 text-m-primary-black dark:text-m-primary-ultralight" />
                                    <p className="text-m-black dark:text-m-white text-lg font-header">{userData.games?.length ?? 0}</p>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent>
                                Total Games
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger>
                                <div className="flex flex-col items-center justify-between rounded-md p-2 px-4 bg-m-primary-dark/30 dark:bg-m-primary/10">
                                    <Calendar className="size-6 text-m-primary-black dark:text-m-primary-ultralight" />
                                    <p className="text-m-black dark:text-m-white text-lg font-header">{Math.floor((Date.now() - new Date(userData.joinDate).getTime()) / (1000 * 60 * 60 * 24))}</p>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent>
                                Days on Multyx.io
                            </TooltipContent>
                        </Tooltip>
                    </div>
                    <div className="w-full flex flex-col gap-2">
                        <Button variant="default" onClick={() => router.push("/profile")} className="flex flex-row items-center justify-center gap-2 dark:bg-m-primary/10 bg-m-primary-dark/30 text-m-black dark:text-m-white w-full hover:bg-m-primary/10 dark:hover:bg-m-primary/20 transition-all duration-300">
                            <User className="size-4" />
                            View Profile
                        </Button>
                        <Button variant="default" onClick={() => router.push("/profile")} className="flex flex-row items-center justify-center gap-2 dark:bg-m-primary/10 bg-m-primary-dark/30 text-m-black dark:text-m-white w-full hover:bg-m-primary/10 dark:hover:bg-m-primary/20 transition-all duration-300">                           
                            <Gamepad className="size-4" />
                            View Games
                        </Button>
                    </div>
                    <Separator className="w-full dark:bg-m-white/20 bg-m-black/20" />
                    <div className="w-full flex flex-row items-center gap-2">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="default"
                                    size="icon"
                                    onClick={() => router.push("/profile/settings")}
                                ><Settings className="size-4" /></Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                Go to Account Settings
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="default"
                                    size="icon"
                                    onClick={() => router.push("/pricing")}
                                ><Coins className="size-4" /></Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                Go to Pricing
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger asChild className="ml-auto">
                                <Button
                                    variant="destructive"
                                    size="icon"
                                    onClick={() => signOut({ redirectTo: "/" })}
                                ><LogOut className="size-4" /></Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                Log Out of Account
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    </TooltipProvider>);
}

function NotificationDropdown({ textColor }: { textColor: string }) {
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

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button variant="link" size="icon" className={`${textColor} relative`}>
                    <Bell />
                    {unreadCount > 0 && (
                        <Badge variant="destructive" className="absolute -top-0.5 -right-0.5 h-4 w-4 p-0 flex items-center justify-center">
                            {unreadCount}
                        </Badge>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-96 m-4 p-6 border-none dark:bg-m-primary-blueshift/75 bg-m-white/25 backdrop-blur-md dark:text-m-white text-m-black shadow-xl rounded-xl">
                <div className="flex flex-row items-center justify-between mb-4 pb-2 border-b border-m-black/10 dark:border-m-white/10">
                    <div className="flex items-center gap-2">
                         <h1 className="text-lg font-header font-bold">Notifications</h1>
                         {unreadCount > 0 && <Badge variant="secondary" className="bg-m-accent text-m-black hover:bg-m-accent/80">{unreadCount} New</Badge>}
                    </div>
                    <div className="flex gap-2">
                        {unreadCount > 0 && (
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-auto p-1 px-2 text-xs hover:bg-m-accent/20 text-m-accent hover:text-m-accent-dark" 
                                onClick={() => markAllAsRead()}
                            >
                                Mark all read
                            </Button>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-2 max-h-[500px] overflow-y-auto pr-1">
                    {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center opacity-50">
                            <Mail className="size-12 mb-2 opacity-20" />
                            <p>No notifications yet</p>
                        </div>
                    ) : (
                        notifications.map((notification) => (
                            <div 
                                key={notification.id} 
                                className={`
                                    relative flex flex-row gap-3 p-3 rounded-lg transition-all cursor-pointer border
                                    ${!notification.read 
                                        ? "bg-m-primary/10 dark:bg-m-primary-blueshift/50 border-m-accent/30" 
                                        : "hover:bg-m-black/5 dark:hover:bg-m-white/5 border-transparent opacity-75 hover:opacity-100"
                                    }
                                `}
                                onClick={() => markAsRead(notification.id)}
                            >   
                                <div className="flex flex-col gap-1 w-full overflow-hidden">
                                    <div className="flex justify-between items-start gap-2">
                                        <span className={`text-sm truncate ${!notification.read ? "font-bold text-m-black dark:text-m-white" : "font-medium"}`}>
                                            {notification.title}
                                        </span>
                                        <span className="text-[10px] opacity-50 whitespace-nowrap shrink-0 mt-0.5">
                                            {new Date(notification.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="text-xs opacity-70 line-clamp-2 leading-snug">
                                        {notification.message}
                                    </p>
                                    {notification.action && (
                                        <Link href={notification.action} className="text-[10px] text-m-accent hover:underline mt-1 flex items-center gap-1 w-fit">
                                            View details
                                        </Link>
                                    )}
                                </div>
                                {!notification.read && (
                                    <div className="absolute top-3 right-3 size-2 rounded-full bg-m-accent animate-pulse" />
                                )}
                            </div>
                        ))
                    )}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function SignedInNavigation(props: { user: Session['user'], transparent?: boolean, forceMode?: "light" | "dark" }) {
    const user = props.user;

    const router = useRouter();
    const [theme, setTheme] = useState<'light' | 'dark'>(props.forceMode ?? 'dark');
    
    const { data: userData } = api.profile.getById.useQuery({ userId: user.id, games: true, deployments: true });

    useEffect(() => {
        if(props.forceMode) return;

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
    }, [props.forceMode]);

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

    const bgColor = props.transparent ? "bg-transparent shadow-none dark:hover:bg-m-black/30 backdrop-blur-md hover:backdrop-blur-xl hover:bg-m-white/20" : "bg-m-black shadow-md";
    const textColor = props.transparent 
        ? "text-m-white" // Transparent nav is used on dark hero sections
        : "text-m-black dark:text-m-white";

    return (<><nav className={`fixed w-full z-50! h-12 p-4 flex justify-between items-center transition-colors duration-300 ${bgColor}`}>
        <Button variant="ghost" className={textColor} onClick={() => router.push("/")}>
            <Image src="/logo.png" alt="Multyx Logo" width={144} height={36} />
        </Button>

        <div className="hidden md:flex gap-6 mr-auto">
            <Link href="/documentation">
                <Button variant="link" className={textColor}>Documentation</Button>
            </Link>
            <Link href="/explore">
                <Button variant="link" className={textColor}>Explore</Button>
            </Link>
            <Link href="/new">
                <Button variant="link" className={textColor}>New Game</Button>
            </Link>
        </div>

        <div className="hidden md:flex gap-6 ml-auto mr-8">
            <Button variant="ghost" size="icon" className={textColor}>
                <Search />
            </Button>
            <Button variant="ghost" size="icon" className={textColor} onClick={toggleTheme}>
                {theme === 'light' ? <Sun /> : <Moon />}
            </Button>
            <NotificationDropdown textColor={textColor}/>
        </div>
        
        <div className="hidden md:block">
            <ProfileDropdown userData={userData} />
        </div>

        <div className="md:hidden flex flex-row gap-2">
            <NotificationDropdown textColor={textColor}/>
            <Sheet>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon">
                        <Menu className="w-6 h-6" />
                    </Button>
                </SheetTrigger>
                <SheetContent side="right" className="p-0 bg-m-primary-black text-m-white border-m-primary-light flex flex-col h-full">
                    <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                    <SheetDescription className="sr-only">Access your profile, games, and site navigation.</SheetDescription>
                    <div className="p-6 border-b border-m-primary-light flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Avatar className="size-12 border-2 border-m-accent">
                                <AvatarImage src={`https://d1qgib74a8xma4.cloudfront.net/${user.id}`} />
                                <AvatarFallback>You</AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                                <span className="font-bold text-lg text-m-white">{userData?.displayName ?? "User"}</span>
                                <span className="text-xs text-slate-400">Welcome back!</span>
                            </div>
                        </div>
                        <Button variant="ghost" size="icon" className="text-slate-400 mr-8" onClick={toggleTheme}>
                            {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
                        </Button>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto py-4">
                        <div className="px-4 mb-4">
                            <h2 className="px-2 text-[10px] font-bold text-m-accent uppercase tracking-wider mb-2">Navigation</h2>
                            <div className="flex flex-col gap-1">
                                <Link href="/" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-m-white/5 transition-colors">
                                    <Home className="size-5 text-m-primary-light" />
                                    <span>Home</span>
                                </Link>
                                <Link href="/explore" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-m-white/5 transition-colors">
                                    <Compass className="size-5 text-m-primary-light" />
                                    <span>Explore</span>
                                </Link>
                                <Link href="/new" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-m-white/5 transition-colors">
                                    <PlusSquare className="size-5 text-m-primary-light" />
                                    <span>New Game</span>
                                </Link>
                                <Link href="/documentation" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-m-white/5 transition-colors">
                                    <Book className="size-5 text-m-primary-light" />
                                    <span>Documentation</span>
                                </Link>
                            </div>
                        </div>

                        <Separator className="bg-m-primary-light/50 my-2 mx-4" />

                        <div className="px-4 mt-4">
                            <h2 className="px-2 text-[10px] font-bold text-m-accent uppercase tracking-wider mb-2">Account</h2>
                            <div className="flex flex-col gap-1">
                                <Link href="/profile" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-m-white/5 transition-colors">
                                    <User className="size-5 text-m-primary-light" />
                                    <span>My Profile</span>
                                </Link>
                                <Link href="/profile/settings" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-m-white/5 transition-colors">
                                    <Settings className="size-5 text-m-primary-light" />
                                    <span>Settings</span>
                                </Link>
                                <Link href="/pricing" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-m-white/5 transition-colors">
                                    <Coins className="size-5 text-m-primary-light" />
                                    <span>Pricing</span>
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 border-t border-m-primary-light mt-auto">
                        <Button variant="destructive" className="w-full flex items-center justify-center gap-2 h-11 shadow-lg shadow-red-900/20" onClick={() => signOut({ redirectTo: "/" })}>
                            <LogOut className="size-4" />
                            Log Out
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    </nav>{!props.transparent && <div className="h-12" />}</>);
}

export function SignedOutNavigation(props: { transparent?: boolean, forceMode?: "light" | "dark" }) {
    const [open, setOpen] = useState(false);
    const [theme, setTheme] = useState<'light' | 'dark'>(props.forceMode ?? 'dark');
    const router = useRouter();

    useEffect(() => {
        if(props.forceMode) return;
        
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
    }, [props.forceMode]);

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

    const bgColor = props.transparent ? "bg-transparent shadow-none dark:hover:bg-m-black/30 hover:backdrop-blur-xl hover:bg-m-white/20" : "bg-m-accent dark:bg-m-black shadow-md";
    const textColor = props.transparent 
        ? "text-m-white" // Transparent nav is used on dark hero sections
        : "text-m-black dark:text-m-white";

    return (<><nav className={`fixed w-full z-50! h-12 p-4 flex justify-between items-center transition-colors duration-300 ${bgColor}`}>
        <Button variant="ghost" className={textColor} onClick={() => router.push("/")}>
            <Image src="/multyx_logo.png" alt="Multyx Logo" width={32} height={32} />
            <span className="text-xl font-bold"> Multyx<span className="text-m-accent">.io</span></span>
        </Button>

        <div className="hidden md:flex gap-8 mr-auto">
            <Link href="/explore">
                <Button variant="link" className={textColor}>Explore</Button>
            </Link>
            <Link href="/about">
                <Button variant="link" className={textColor}>About</Button>
            </Link>
            <Link href="/pricing">
                <Button variant="link" className={textColor}>Plans</Button>
            </Link>
        </div>

        <div className="hidden md:flex gap-3">
            <Button variant="ghost" size="icon" className={textColor} onClick={toggleTheme}>
                {theme === 'dark' ? <Sun /> : <Moon />}
            </Button>
            <Link href="/login" className={textColor}>
                <Button variant="link" className={`${textColor} w-28`}>
                    Sign In
                </Button>
            </Link>
            <Link href="/signup" className={textColor}>
                <Button className={`${textColor} bg-m-primary hover:bg-m-primary-dark w-28`}>
                    Sign Up
                </Button>
            </Link>
        </div>
        
        <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className={textColor}>
                        <Menu className="w-6 h-6" />
                    </Button>
                </SheetTrigger>
                <SheetContent side="right" className="p-0 bg-m-primary-black text-m-white border-m-primary-light flex flex-col h-full">
                    <SheetTitle className="sr-only">Main Menu</SheetTitle>
                    <SheetDescription className="sr-only">Navigate through Multyx.io and manage your account.</SheetDescription>
                    <div className="p-6 border-b border-m-primary-light flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Image src="/multyx_logo.png" alt="Multyx Logo" width={28} height={28} />
                            <span className="font-bold text-lg">Multyx<span className="text-m-accent">.io</span></span>
                        </div>
                        <Button variant="ghost" size="icon" className="text-slate-400 mr-8" onClick={toggleTheme}>
                            {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
                        </Button>
                    </div>

                    <div className="flex-1 overflow-y-auto py-6 px-4">
                        <div className="flex flex-col gap-2">
                            <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-m-white/5 transition-all group">
                                <div className="p-2 rounded-md bg-m-primary/10 group-hover:bg-m-primary/20 transition-colors">
                                    <Home className="size-5 text-m-primary-light" />
                                </div>
                                <span className="font-medium">Home</span>
                            </Link>
                            <Link href="/explore" onClick={() => setOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-m-white/5 transition-all group">
                                <div className="p-2 rounded-md bg-m-primary/10 group-hover:bg-m-primary/20 transition-colors">
                                    <Compass className="size-5 text-m-primary-light" />
                                </div>
                                <span className="font-medium">Explore</span>
                            </Link>
                            <Link href="/documentation" onClick={() => setOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-m-white/5 transition-all group">
                                <div className="p-2 rounded-md bg-m-primary/10 group-hover:bg-m-primary/20 transition-colors">
                                    <Book className="size-5 text-m-primary-light" />
                                </div>
                                <span className="font-medium">Documentation</span>
                            </Link>
                            <Link href="/about" onClick={() => setOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-m-white/5 transition-all group">
                                <div className="p-2 rounded-md bg-m-primary/10 group-hover:bg-m-primary/20 transition-colors">
                                    <Info className="size-5 text-m-primary-light" />
                                </div>
                                <span className="font-medium">About</span>
                            </Link>
                            <Link href="/pricing" onClick={() => setOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-m-white/5 transition-all group">
                                <div className="p-2 rounded-md bg-m-primary/10 group-hover:bg-m-primary/20 transition-colors">
                                    <Coins className="size-5 text-m-primary-light" />
                                </div>
                                <span className="font-medium">Pricing</span>
                            </Link>
                        </div>
                    </div>

                    <div className="p-6 border-t border-m-primary-light flex flex-col gap-3 mt-auto">
                        <Link href="/login" onClick={() => setOpen(false)} className="w-full">
                            <Button variant="outline" className="w-full h-12 text-m-white border-m-primary-light hover:bg-m-white/10 bg-m-white/5 transition-all">
                                Sign In
                            </Button>
                        </Link>
                        <Link href="/signup" onClick={() => setOpen(false)} className="w-full">
                            <Button className="w-full h-12 bg-m-primary hover:bg-m-primary-dark text-m-white font-bold shadow-lg shadow-m-primary/20">
                                Create Account
                            </Button>
                        </Link>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    </nav>{!props.transparent && <div className="h-12" />}</>);
}

export default function Navigation(props: { user ?: Session['user'], transparent?: boolean, forceMode?: "light" | "dark" }) {
    return props.user
        ? <SignedInNavigation user={props.user} transparent={props.transparent} forceMode={props.forceMode} />
        : <SignedOutNavigation transparent={props.transparent} forceMode={props.forceMode} />;
}