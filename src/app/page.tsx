import NavigationBar from "@/components/navigation";
import { Code, Code2, Compass, Rocket, Wind } from "lucide-react";
import { auth } from "~/server/auth";
import { Button } from "./components/ui/button";
import Link from "next/link";
import Footer from "./components/footer";
import Image from "next/image";

export default async function Home() {
    const session = await auth();
    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-16"></div>
        <div>
            <div className="bg-[url(/gradient_dream.png)] p-24 h-[85vh] flex flex-row gap-6 items-center border-m-primary-light">
                <div className="flex-1 pr-24 flex flex-col gap-8 z-20">
                    <h1 className="text-m-black font-bold text-6xl">Multiplayer Made Easy &gt;&gt;&gt;</h1>   
                    <p className="text-m-black font-normal text-md">Multyx is a multiplayer browser space hoster and framework, letting you build the space, while we handle the rest.</p>
                    <div className="flex flex-row justify-start gap-8">
                        <Link href="/docs">
                            <Button className="bg-m-accent-ultralight text-m-black w-48">
                                Learn the Framework
                           </Button>
                        </Link>
                        <Link href="/new">
                            <Button className="bg-m-accent text-m-black w-48">
                                Build A Space
                            </Button>
                        </Link>
                    </div>
                </div>
                <div className="flex-1 pl-24 flex justify-center items-center">
                    <div className="bg-black bg-opacity-50 rounded-lg p-8 w-[440px] h-[380px] font-mono text-white shadow-2xl shadow-black/80 hover:shadow-black duration-300">
                        <pre className="text-sm">
                            <span style={{color: "#cdcd00"}}>import</span> <span style={{color: "#cccccc"}}>Multyx</span> <span style={{color: "#cccccc"}}>from</span> <span style={{color: "#cd0000"}}>&quot;multyx&quot;</span><span style={{color: "#cccccc"}}>;</span>
                            <br />
                            <br /><span style={{color: "#cdcd00"}}>const</span> <span style={{color: "#cccccc"}}>multyx</span> <span style={{color: "#3399cc"}}>=</span> <span style={{color: "#cdcd00"}}>new</span> <span style={{color: "#cccccc"}}>Multyx.MultyxServer();</span>
                            <br />
                            <br /><span style={{color: "#cccccc"}}>multyx.on(Multyx.Event.Connection,</span> <span style={{color: "#cccccc"}}>client</span> <span style={{color: "#3399cc"}}>=&gt;</span> <span style={{color: "#cccccc"}}>{`{`}</span>
                                <br />&#9;&#9;<span style={{color: "#cccccc"}}>client.self.x</span> <span style={{color: "#3399cc"}}>=</span> <span style={{color: "#cd00cd"}}>Math</span><span style={{color: "#cccccc"}}>.random()</span> <span style={{color: "#3399cc"}}>*</span> <span style={{color: "#cd00cd"}}>500</span><span style={{color: "#cccccc"}}>;</span>
                                <br />&#9;&#9;<span style={{color: "#cccccc"}}>client.self.y</span> <span style={{color: "#3399cc"}}>=</span> <span style={{color: "#cd00cd"}}>Math</span><span style={{color: "#cccccc"}}>.random()</span> <span style={{color: "#3399cc"}}>*</span> <span style={{color: "#cd00cd"}}>500</span><span style={{color: "#cccccc"}}>;</span>
                                <br />
                                <br />&#9;&#9;<span style={{color: "#cccccc"}}>client.self.x.min(</span><span style={{color: "#cd00cd"}}>0</span><span style={{color: "#cccccc"}}>).max(</span><span style={{color: "#cd00cd"}}>500</span><span style={{color: "#cccccc"}}>);</span>
                                <br />&#9;&#9;<span style={{color: "#cccccc"}}>client.self.y.min(</span><span style={{color: "#cd00cd"}}>0</span><span style={{color: "#cccccc"}}>).max(</span><span style={{color: "#cd00cd"}}>500</span><span style={{color: "#cccccc"}}>);</span>
                            <br /><span style={{color: "#cccccc"}}>{`}`});</span>
                            <br />
                            <br /><span style={{color: "#cccccc"}}>multyx.on(Multyx.Event.Update, ()</span> <span style={{color: "#3399cc"}}>=&gt;</span> <span style={{color: "#cccccc"}}>{`{`}</span>
                            <br />&#9;&#9;<span style={{color: "#cccccc"}}>console.log(</span><span style={{color: "#cd0000"}}>&quot;Hello world!&quot;</span><span style={{color: "#cccccc"}}>);</span>

                            <br /><span style={{color: "#cccccc"}}>{`}`});</span>
                        </pre>
                    </div>
                </div>
            </div>
        </div>
        <div className="flex flex-col items-center gap-20 py-32">
            <div className="w-full text-center">
                <h1 className="text-m-black text-4xl font-bold tracking-wide">What is Multyx?</h1>
            </div>
            <div className="grid grid-cols-2 gap-12 w-[800px] items-center">
                <span className="text-lg">Fully fledged framework, simplifying the creation of multiplayer browser games by addressing shared state, server communication, and input handling.</span>
                <div className="flex flex-row gap-4 justify-center items-center"><Code2 className="size-16" /></div>
                <div className="flex flex-row gap-4 justify-center items-center"><Rocket className="size-16" /></div>
                <span className="text-lg">Hosting service for your multiplayer browser games, letting you code, configure, and deploy your games online with minimal hassle.</span>
                <span className="text-lg">Beginner friendly and oriented for the best developer experience, whilst still being a powerful and versatile tool for multiplayer browser games.</span>
                <div className="flex flex-row gap-4 justify-center items-center"><Wind className="size-16" /></div>
            </div>
        </div>

        <div className="flex flex-row bg-m-accent-ultrashallow p-32 w-full">
            <div className="flex-1 flex flex-col gap-4">
                <h1 className="text-m-black text-4xl font-bold">Get 400 Deploy Tokens For Free</h1>
                <p className="text-m-primary-black">When you first sign up, Multyx gives you 400 free deployment tokens; enough to launch a demo project for a whole month.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 items-center justify-center">
                <Link href="/login"><Button className="bg-m-accent-ultradark text-m-white w-72">Sign Up</Button></Link>
                <Link href="/signup"><Button className="bg-m-accent-dark text-m-white w-72">Log In</Button></Link>
            </div>
        </div>

        <div className="flex flex-row bg-m-primary-blueshift w-full p-8 items-center">
            <div className="flex-1 flex justify-start items-center">
                <img className="w-[40vw]" src={"/servercode.png"} alt="Typescript server code" draggable="false" />
            </div>
            <div className="flex-1 flex flex-col text-center justify-center items-center gap-16">
                <h1 className="text-m-accent-light text-4xl font-bold">Handle Client From Server</h1>
                <p className="text-m-white w-[500px]">The Multyx framework allows you to handle client input, events, and state from the server, ultimately leading to a more secure and easier to develop game.</p>
                <Link href="/docs"><Button className="bg-m-accent w-72 text-m-black text-md hover:bg-m-accent-dark">Check the Documentation</Button></Link>
            </div>
        </div>

        <div className="flex flex-row bg-[url(/tessellation_shallow.png)] bg-fixed p-32 w-full">
            <div className="flex-1 flex flex-col gap-4">
                <h1 className="text-m-primary-shallowultralight text-4xl font-bold">Host Browser Games With Ease</h1>
                <p className="text-m-primary-shallowultralight">Multyx hosting service takes on the difficulties of multiplayer game deployment, letting you deploy browser multiplayer with just a few clicks.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 items-center justify-center">
                <Link href="/new"><Button className="bg-m-primary w-72">Deploy a Game <Rocket /></Button></Link>
                <Link href="/new"><Button className="bg-m-primary-light w-72">Explore Games <Compass /></Button></Link>
            </div>
        </div>
        
        <Footer user={session?.user} />
    </main>);
}