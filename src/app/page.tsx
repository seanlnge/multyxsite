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
        <NavigationBar user={session?.user} transparent={true} />
        <div className="relative">
            <div className="bg-m-primary-black h-screen flex flex-row items-center text-m-white border-m-primary-light">
                <BubbleBackground interactive={true} className="h-full w-full opacity-50 absolute top-0 left-0 z-10" />
                <div className="z-20 rotate-12 scale-150 w-1/2 h-full bottom-0 left-0 absolute origin-top-right bg-m-white/5 backdrop-blur-md"></div>
                <div className="flex-1 p-24 h-full flex flex-col gap-8 justify-center relative z-30">
                    <h1 className="font-extrabold text-7xl">Multiplayer for <span className="text-m-accent-light">Everyone</span></h1>   
                    <p className="font-normal text-lg font-header text-slate-300">Build the game, we&apos;ll handle the rest.</p>
                    <div className="flex flex-row justify-start gap-8">
                        <Link href="/signup">
                            <Button className="bg-m-black text-m-white tracking-wide font-semibold w-64 hover:bg-m-primary-white hover:text-m-black duration-300">
                                Get Started <ArrowRight className="w-4 h-4" />
                            </Button>
                        </Link>
                    </div>
                </div>
                <div className="flex-1 pl-24 flex flex-col gap-0 justify-center items-center z-20">
                    <div className="w-64">
                        <Image src="/workflownodetail.png" alt="Workflow Node Detail" width={400} height={400} className="w-full h-full object-cover" />
                    </div>
                    <div className="bg-[url(/gradient_dream.png)] bg-cover bg-center bg-fixed p-8 bg-opacity-50 flex flex-col justify-center rounded-lg font-mono text-black shadow-2xl hover:shadow-m-primary-ultralight shadow-m-primary-shallow duration-300">
                        <pre className="text-sm font-semibold">
                            <span style={{color: "#232"}}>client.self.x</span> <span style={{color: "#039"}}>=</span> <span style={{color: "#F0D"}}>Math</span><span style={{color: "#232"}}>.random()</span> <span style={{color: "#039"}}>*</span> <span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>;</span>
                            <br /><span style={{color: "#232"}}>client.self.y</span> <span style={{color: "#039"}}>=</span> <span style={{color: "#F0D"}}>Math</span><span style={{color: "#232"}}>.random()</span> <span style={{color: "#039"}}>*</span> <span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>;</span>
                            <br />
                            <br /><span style={{color: "#232"}}>client.self.x.min(</span><span style={{color: "#F0D"}}>0</span><span style={{color: "#232"}}>).max(</span><span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>);</span>
                            <br /><span style={{color: "#232"}}>client.self.y.min(</span><span style={{color: "#F0D"}}>0</span><span style={{color: "#232"}}>).max(</span><span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>);</span>
                        </pre>
                    </div>
                    <div className="w-64">
                        <Image src="/workflownodehead.png" alt="Workflow Node Header" width={400} height={400} className="w-full h-full object-cover" />
                    </div>
                </div>
            </div>
        </div>
        <div className="flex flex-col bg-m-primary-black hue-rotate-[-25deg] relative items-center gap-12 py-32 text-m-white overflow-x-hidden z-40">
            
            <div className="grid grid-cols-2 items-center text-center w-2/3 gap-0 z-40">
                <div className="w-full h-full p-8 bg-m-primary-black text-right flex items-center justify-end"><span className="text-2xl font-header">Simple workflow-based editor.<br /><span className="text-m-primary-light font-bold">Perfect for beginners.</span></span></div>
                <div className="flex flex-row gap-4 justify-center items-center w-full"><Image src="/gradient_purple.png" alt="Gradient" width={400} height={400} className="w-full h-40 rotate-180 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200 rounded-tl-3xl" /></div>
                <div className="flex flex-row gap-4 justify-center items-center w-full"><Image src="/gradient_purple.png" alt="Gradient" width={400} height={400} className="w-full h-40 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200 rounded-bl-3xl" /></div>
                <div className="w-full h-full p-8 bg-m-primary-black text-left flex items-center justify-start"><span className="text-2xl font-header">Zero-configuration deployment.<br /><span className="text-m-primary-light font-bold">Instant testing.</span></span></div>
                <div className="w-full h-full p-8 bg-m-primary-black text-right flex items-center justify-end"><span className="text-2xl font-header">Turn your multiplayer ideas into <br /><span className="text-m-primary-light font-bold">reality, fast.</span></span></div>
                <div className="flex flex-row gap-4 justify-center items-center w-full"><Image src="/gradient_purple.png" alt="Gradient" width={400} height={400} className="w-full h-40 rotate-180 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200 rounded-tl-3xl" /></div>
            </div>
        </div>

        <div className="flex flex-row bg-gradient-to-tr from-m-primary-shallowdark to-m-primary-ultralight p-32 w-full relative">
            <BackgroundBeams className="absolute top-0 left-0 w-full h-full" />
            <div className="flex-1 flex flex-col gap-4 z-20">
                <h1 className="text-m-primary-black text-6xl font-bold tracking-tight">Build, Deploy, and Play<br /><span className="text-slate-200">all in the browser</span></h1>
                <p className="text-m-primary-black text-lg">MultyxCreate features a browser-based editor, letting you create, test, and deploy your games from anywhere. Share the link, and let your friends play instantly.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 items-center justify-center z-20">
                <Link href="/new"><Button className="bg-m-primary-black w-72">Deploy a Game <Rocket /></Button></Link>
                <Link href="/explore"><Button className="bg-m-primary-black w-72">Explore Games <Compass /></Button></Link>
            </div>
        </div>

        <div className="flex flex-row bg-m-primary-blueshift w-full p-8 items-center">
            <div className="justify-start items-center w-[40vw] py-10 px-24">
                <Image width={400} height={400} className="w-full h-full object-cover" src="/workflownodefull.png" alt="Full Workflow" />
            </div>
            <div className="flex-1 flex flex-col justify-center items-center gap-8 text-center">
                <h1 className="text-m-accent-light text-5xl font-bold w-full">Shared State? Teams?<br /><span className="text-slate-200">We&apos;ve got you covered.</span></h1>
                <p className="text-slate-300 w-full text-lg font-extralight">Ensuring consistent data between clients is a key challenge of multiplayer. MultyxCreate abstracts this away, leading to a better development experience, letting you build great games.</p>
                <Link href="/docs"><Button className="bg-m-accent w-72 text-m-black text-md hover:bg-m-accent-dark">Check the Documentation</Button></Link>
            </div>
        </div>
        
        <div className="flex flex-col gap-16 bg-[url(/gradient_purple.png)] bg-cover p-32 w-full">
            <div className="flex-1 flex flex-col gap-4 justify-center items-center">
                <h1 className="text-m-white text-4xl font-bold">Get 400 Deploy Tokens For Free</h1>
                <p className="text-m-white w-1/2 text-center">When you first sign up, Multyx gives you 400 free deployment tokens; enough to launch a demo project for a whole month.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 items-center justify-center">
                <Link href="/login"><Button className="bg-m-accent text-m-black font-bold w-72">Sign Up Now</Button></Link>
            </div>
        </div>
        
        <Footer user={session?.user} />
    </main>);
}