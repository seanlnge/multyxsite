import NavigationBar from "~/app/components/navigation";
import { ArrowRight, Compass, Rocket } from "lucide-react";
import { auth } from "~/server/auth";
import { Button } from "./components/ui/button";
import { BubbleBackground } from "~/app/components/aesthetic/bubble";
import { BackgroundBeams } from "~/app/components/aesthetic/beams";
import Link from "next/link";
import Footer from "./components/footer";
import Image from "next/image";

export default async function Home() {
    const session = await auth();
    return (<main>
        <NavigationBar user={session?.user} transparent={true} forceMode="dark" />
        <div className="relative">
            <div className="bg-m-primary-black min-h-screen lg:h-screen flex flex-col lg:flex-row items-center text-m-white border-m-primary-light">
                <BubbleBackground interactive={true} className="h-full w-full opacity-50 absolute top-0 left-0 z-10" />
                <div className="z-20 rotate-12 lg:rotate-12 scale-150 w-full lg:w-1/2 h-full bottom-0 left-0 absolute origin-top-right bg-m-white/5 backdrop-blur-md hidden lg:block"></div>
                <div className="flex-1 pt-28 pb-8 px-8 md:p-16 lg:p-24 h-full flex flex-col gap-8 justify-center relative z-30 text-center lg:text-left">
                    <h1 className="font-extrabold text-5xl md:text-6xl lg:text-7xl">Multiplayer for <span className="text-m-accent-light">Everyone</span></h1>   
                    <p className="font-normal text-base md:text-lg font-header text-slate-300">Build the game, we&apos;ll handle the rest.</p>
                    <div className="flex flex-col justify-center lg:justify-start gap-4">
                        <Link href="/signup">
                            <Button className="bg-m-black text-m-white tracking-wide font-semibold w-64 hover:bg-m-primary-white hover:text-m-black duration-300">
                                Get Started <ArrowRight className="w-4 h-4" />
                            </Button>
                        </Link>
                        <Link href="/edit">
                            <Button className="bg-m-accent text-m-black tracking-wide font-semibold w-64 hover:bg-m-primary-white hover:text-m-black duration-300">
                                Try the Editor <ArrowRight className="w-4 h-4" />
                            </Button>
                        </Link>
                    </div>
                </div>
                <div className="flex-1 lg:pl-24 relative flex flex-col gap-0 justify-center items-center z-20 pb-16 lg:pb-0">
                    <div className="w-64 md:w-80 lg:w-96 relative z-30 translate-y-8 translate-x-8">
                        <Image src="/images/playerjoin.png" alt="Player Join Template" width={400} height={400} className="w-full h-full object-cover" />
                    </div>
                    <div className="w-64 md:w-80 lg:w-96 relative z-29 -translate-y-8 -translate-x-8">
                        <Image src="/images/entityeditor.png" alt="Entity Editor Template" width={400} height={400} style={{ clipPath: "inset(2px 2px 2px 2px)" }}className="rounded-xl w-full h-full object-cover" />
                    </div>
                </div>
            </div>
        </div>
        <div className="flex flex-col bg-m-primary-black hue-rotate-[-25deg] relative items-center gap-20 py-24 md:py-32 lg:py-48 text-m-white overflow-x-hidden z-40">
            
            <div className="grid grid-cols-1 md:grid-cols-2 items-center text-center w-full px-8 md:w-2/3 gap-12 md:gap-0 z-40">
                <div className="w-full h-full p-4 lg:p-8 bg-m-primary-black text-center md:text-right flex items-center justify-center md:justify-end order-1 md:order-0"><span className="text-xl lg:text-2xl font-header">Simple drag-and-drop editor.<br /><span className="text-m-primary-light font-bold">Perfect for beginners.</span></span></div>
                <div className="flex flex-row gap-4 justify-center items-center w-full order-2 md:order-0"><Image src="/gradient_purple.png" alt="Gradient" width={400} height={400} className="w-full h-24 lg:h-40 rotate-180 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200 rounded-tl-3xl" /></div>
                
                <div className="flex flex-row gap-4 justify-center items-center w-full order-4 md:order-0"><Image src="/gradient_purple.png" alt="Gradient" width={400} height={400} className="w-full h-24 lg:h-40 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200 rounded-bl-3xl" /></div>
                <div className="w-full h-full p-4 lg:p-8 bg-m-primary-black text-center md:text-left flex items-center justify-center md:justify-start order-3 md:order-0"><span className="text-xl lg:text-2xl font-header">Zero-configuration deployment.<br /><span className="text-m-primary-light font-bold">Instant testing.</span></span></div>
                
                <div className="w-full h-full p-4 lg:p-8 bg-m-primary-black text-center md:text-right flex items-center justify-center md:justify-end order-5 md:order-0"><span className="text-xl lg:text-2xl font-header">Turn your multiplayer ideas into <br /><span className="text-m-primary-light font-bold">reality, fast.</span></span></div>
                <div className="flex flex-row gap-4 justify-center items-center w-full order-6 md:order-0"><Image src="/gradient_purple.png" alt="Gradient" width={400} height={400} className="w-full h-24 lg:h-40 rotate-180 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200 rounded-tl-3xl" /></div>
            </div>
        </div>

        <div className="flex flex-col lg:flex-row bg-linear-to-tr from-m-primary-shallowdark to-m-primary-ultralight p-16 md:p-16 lg:p-32 w-full relative gap-16 lg:gap-0">
            <BackgroundBeams className="absolute top-0 left-0 w-full h-full" />
            <div className="flex-1 flex flex-col gap-8 z-20 text-center lg:text-left">
                <h1 className="text-m-primary-black text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">Build, Deploy, and Play<br /><span className="text-slate-200">all in the browser</span></h1>
                <p className="text-m-primary-black text-base lg:text-lg">Multyx.io features a browser-based editor, letting you create, test, and deploy your games from anywhere. Share the link, and let your friends play instantly.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 items-center justify-center z-20">
                <Link href="/new"><Button className="bg-m-primary-black w-72">Deploy a Game <Rocket /></Button></Link>
                <Link href="/explore"><Button className="bg-m-primary-black w-72">Explore Games <Compass /></Button></Link>
            </div>
        </div>

        <div className="flex flex-col lg:flex-row bg-m-primary-blueshift w-full p-8 md:p-8 items-center gap-12 lg:gap-0">
            <div className="justify-start items-center w-full lg:w-[40vw] py-8 lg:py-10 px-8 lg:px-24">
                <Image width={400} height={400} className="w-full h-full object-cover" src="/images/wasdcontroller.png" alt="WASD Controller" />
            </div>
            <div className="flex-1 flex flex-col justify-center items-center gap-10 text-center px-8 lg:px-0">
                <h1 className="text-m-accent-light text-3xl md:text-4xl lg:text-5xl font-bold w-full">Shared State? Server Authority?<br /><span className="text-slate-200">What are those?</span></h1>
                <p className="text-slate-300 w-full text-base lg:text-lg font-extralight">Multyx.io takes the complexity out of multiplayer development, allowing you to focus on just building your game.</p>
                <Link href="/docs" className="pb-12 lg:pb-0"><Button className="bg-m-accent w-72 text-m-black text-md hover:bg-m-accent-dark">Check the Documentation</Button></Link>
            </div>
        </div>
        
        <Footer user={session?.user} />
    </main>);
}