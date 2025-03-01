import NavigationBar from "@/components/navigation";
import { Code, Code2, Compass, Rocket } from "lucide-react";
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
            <div className="bg-[url(/hero_bg.png)] p-24 h-[85vh] flex flex-row gap-6 items-center border-m-primary-light">
                <div className="flex-1 pr-24 flex flex-col gap-8">
                    <h1 className="text-m-accent font-bold text-6xl">Multiplayer Made Easy &gt;&gt;&gt;</h1>   
                    <p className="text-m-white font-normal text-md">Multyx is a multiplayer browser space hoster and framework, letting you build the space, while we handle the rest.</p>
                    <div className="flex flex-row justify-start gap-8">
                        <Link href="/docs">
                            <Button className="bg-m-primary-light text-m-white w-48">
                                Learn the Framework &gt;
                           </Button>
                        </Link>
                        <Link href="/new">
                            <Button className="bg-m-primary-ultralight text-m-black w-48">
                                Build A Space &gt;
                            </Button>
                        </Link>
                    </div>
                </div>
                <div className="flex-1 pl-24 flex justify-center items-center">
                    <div className="bg-m-primary-ultradark rounded-lg p-8 w-[440px] h-[380px] font-mono text-white">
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
            <div className="grid grid-cols-2 gap-8 w-[800px] items-center">
                <span className="">Fully fledged framework, simplifying the creation of multiplayer browser games by addressing shared state, server communication, and input handling.</span>
                <div className="flex flex-row gap-4 justify-center"><Code2 /><Rocket /></div>
                <div className="flex flex-row gap-4 justify-center"><Code2 /><Rocket /></div>
                <span>Hosting service for your multiplayer browser games, letting you code, configure, and deploy your games online with minimal hassle.</span>
                <span>Beginner friendly and oriented for the best developer experience, whilst still being a powerful and versatile tool for multiplayer browser games.</span>
                <div className="flex flex-row gap-4 justify-center"><Code2 /><Rocket /></div>
            </div>
        </div>
        <div className="flex flex-row bg-m-primary-ultralight p-32 w-full">
            <div className="flex-1 flex flex-col gap-4">
                <h1 className="text-m-primary-dark text-4xl font-bold">Host Browser Games With Ease</h1>
                <p className="text-m-black">Multyx hosting service takes on the difficulties of multiplayer game deployment, letting you deploy browser multiplayer for up to 6 players for free.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 items-center justify-center">
                <Link href="/new"><Button className="bg-m-primary w-72">Deploy a Game <Rocket /></Button></Link>
                <Link href="/new"><Button className="bg-m-primary-light w-72">Explore Games <Compass /></Button></Link>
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
        <Footer user={session?.user} />
    </main>);
}