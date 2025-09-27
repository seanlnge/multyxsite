import NavigationBar from "~/app/components/navigation";
import { Compass, Rocket } from "lucide-react";
import { auth } from "~/server/auth";
import { Button } from "./components/ui/button";
import Link from "next/link";
import Footer from "./components/footer";
import Image from "next/image";

export default async function Home() {
    const session = await auth();
    return (<main>
        <NavigationBar user={session?.user} />
        <div>
            <div className="bg-m-primary-black p-24 h-[85vh] flex flex-row gap-6 items-center text-m-white border-m-primary-light">
                <div className="flex-1 pr-24 flex flex-col gap-8 z-20">
                    <h1 className="t font-bold text-6xl">Multiplayer Made Easy &gt;&gt;&gt;</h1>   
                    <p className="font-normal text-md">Multyx is a multiplayer browser game hoster and framework, letting you build the game, while we handle the rest.</p>
                    <div className="flex flex-row justify-start gap-8">
                        <Link href="/documentation">
                            <Button className="bg-m-accent-ultrashallow text-m-black font-semibold w-48 hover:bg-m-shallow duration-300 shadow-2xl shadow-m-accent-ultradark">
                                Learn the Framework
                           </Button>
                        </Link>
                        <Link href="/signup">
                            <Button className="bg-m-accent-light text-m-black font-semibold w-48 hover:bg-m-accent-ultralight duration-300 shadow-2xl shadow-m-accent-dark">
                                Get Started
                            </Button>
                        </Link>
                    </div>
                </div>
                <div className="flex-1 pl-24 flex justify-center items-center">
                    <div className="bg-[url(/gradient_dream.png)] bg-cover bg-center bg-fixed bg-opacity-50 rounded-lg p-8 w-[440px] h-[380px] font-mono text-black shadow-2xl hover:shadow-m-primary-ultralight shadow-m-primary-shallow duration-300">
                        <pre className="text-sm font-semibold">
                            <span style={{color: "#FF0"}}>import</span> <span style={{color: "#232"}}>Multyx</span> <span style={{color: "#232"}}>from</span> <span style={{color: "#F30"}}>&quot;multyx&quot;</span><span style={{color: "#232"}}>;</span>
                            <br />
                            <br /><span style={{color: "#FF0"}}>const</span> <span style={{color: "#232"}}>multyx</span> <span style={{color: "#039"}}>=</span> <span style={{color: "#FF0"}}>new</span> <span style={{color: "#232"}}>Multyx.MultyxServer();</span>
                            <br />
                            <br /><span style={{color: "#232"}}>multyx.on(Multyx.Event.Connection,</span> <span style={{color: "#232"}}>client</span> <span style={{color: "#039"}}>=&gt;</span> <span style={{color: "#232"}}>{`{`}</span>
                                <br />&#9;&#9;<span style={{color: "#232"}}>client.self.x</span> <span style={{color: "#039"}}>=</span> <span style={{color: "#F0D"}}>Math</span><span style={{color: "#232"}}>.random()</span> <span style={{color: "#039"}}>*</span> <span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>;</span>
                                <br />&#9;&#9;<span style={{color: "#232"}}>client.self.y</span> <span style={{color: "#039"}}>=</span> <span style={{color: "#F0D"}}>Math</span><span style={{color: "#232"}}>.random()</span> <span style={{color: "#039"}}>*</span> <span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>;</span>
                                <br />
                                <br />&#9;&#9;<span style={{color: "#232"}}>client.self.x.min(</span><span style={{color: "#F0D"}}>0</span><span style={{color: "#232"}}>).max(</span><span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>);</span>
                                <br />&#9;&#9;<span style={{color: "#232"}}>client.self.y.min(</span><span style={{color: "#F0D"}}>0</span><span style={{color: "#232"}}>).max(</span><span style={{color: "#F0D"}}>500</span><span style={{color: "#232"}}>);</span>
                            <br /><span style={{color: "#232"}}>{`}`});</span>
                            <br />
                            <br /><span style={{color: "#232"}}>multyx.on(Multyx.Event.Update, ()</span> <span style={{color: "#039"}}>=&gt;</span> <span style={{color: "#232"}}>{`{`}</span>
                            <br />&#9;&#9;<span style={{color: "#232"}}>console.log(</span><span style={{color: "#F30"}}>&quot;Hello world!&quot;</span><span style={{color: "#232"}}>);</span>

                            <br /><span style={{color: "#232"}}>{`}`});</span>
                        </pre>
                    </div>
                </div>
            </div>
        </div>
        <div className="flex flex-col bg-m-primary-black hue-rotate-[-25deg] items-center gap-12 py-32 text-m-white overflow-x-hidden">
            <div className="w-full text-center">
                <h1 className="text-5xl font-bold tracking-wide">What is Multyx?</h1>
            </div>
            <div className="grid grid-cols-2 w-[800px] items-center text-center">
                <div className="w-full h-full flex items-center p-8 bg-m-primary-black"><span className="text-lg">Fully fledged framework, simplifying the creation of multiplayer browser games by addressing shared state, server communication, and input handling.</span></div>
                <div className="flex flex-row gap-4 justify-center items-center"><Image src="/gradient_purple.png" alt="Gradient" width={200} height={200} className="rotate-180 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200" /></div>
                <div className="flex flex-row gap-4 justify-center items-center"><Image src="/gradient_purple.png" alt="Gradient" width={200} height={200} className="shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200" /></div>
                <div className="w-full h-full flex items-center p-8 bg-m-primary-black"><span className="text-lg">Hosting service for your multiplayer browser games, letting you code, configure, and deploy your games online with minimal hassle.</span></div>
                <div className="w-full h-full flex items-center p-8 bg-m-primary-black"><span className="text-lg">Beginner friendly and oriented for the best developer experience, whilst still being a powerful and versatile tool for multiplayer browser games.</span></div>
                <div className="flex flex-row gap-4 justify-center items-center"><Image src="/gradient_purple.png" alt="Gradient" width={200} height={200} className="rotate-180 shadow-2xl shadow-white/20 hover:shadow-white/40 z-10 duration-200" /></div>
            </div>
        </div>

        <div className="flex flex-row bg-[url(/gradient_dream.png)] bg-cover p-32 w-full">
            <div className="flex-1 flex flex-col gap-4">
                <h1 className="text-m-primary-black text-4xl font-bold">Host Browser Games With Ease</h1>
                <p className="text-m-primary-black">Multyx hosting service takes on the difficulties of multiplayer game deployment, letting you deploy browser multiplayer with just a few clicks.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 items-center justify-center">
                <Link href="/new"><Button className="bg-m-primary-black w-72">Deploy a Game <Rocket /></Button></Link>
                <Link href="/explore"><Button className="bg-m-primary-black w-72">Explore Games <Compass /></Button></Link>
            </div>
        </div>

        <div className="flex flex-row bg-m-primary-blueshift w-full p-8 items-center">
            <div className="flex-1 flex justify-start items-center">
                <Image className="w-[40vw]" src={"/servercode.png"} alt="Typescript server code" width={600} height={400} />
            </div>
            <div className="flex-1 flex flex-col text-center justify-center items-center gap-16">
                <h1 className="text-m-accent-light text-4xl font-bold">Handle Client From Server</h1>
                <p className="text-m-white w-[500px]">The Multyx framework allows you to handle client input, events, and state from the server, ultimately leading to a more secure and easier to develop game.</p>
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