import { MarkdownAsync, MarkdownHooks } from 'react-markdown';
import Navigation from '../components/navigation';
import { auth } from '~/server/auth';
import Footer from '../components/footer';
import fs from 'fs';
import path from 'path';
import { Separator } from '../components/ui/separator';
import Link from 'next/link';
import rehypeStarryNight from 'rehype-starry-night';
import Markdown from './markdown';
import { ScrollArea } from '../components/ui/scroll-area';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';

type Node = string | Node[];

const createId = (prop: any) => {
    let str = prop.toString();
    if(str == ({}).toString) return createId(prop.children);
    return str.toString().replaceAll(' ', '-').replaceAll(/[\(\)\?\!\.]/g, '').toLowerCase();
};

function ListNode({ node, outer }: { node: Node[], outer?: boolean }) {
    return <ul className={'flex flex-col gap-2' + (outer ? '' : ' ml-4')}>
        {node.map((child, i) =>
            Array.isArray(child) ?
                <ListNode node={child} key={i} />
            : <li key={i}><Link href={"#" + createId(child)}>
                <Button variant="link" className="font-sans text-sm text-m-primary-shallowultralight">{child}</Button>
            </Link></li>
        )}
    </ul>
}

const contents: Node[] = [
    "What is Multyx?",
    "Why Multyx?",
    ["Shared State between Client and Server", "Input Controller", "Helpful Functionalities"],
    "Overview",
    ["Shared State", "Teams and Clients"],
    "Installation",
    "Server-Side Documentation",
    [
        "MultyxServer",
        "Events",
        "Event",
        "MultyxItem",
        "MultyxValue",
        "MultyxObject",
        "MultyxList",
        "Agent",
        "Client",
        "ControllerState",
        "Input",
        "MultyxTeam"
    ],
    "Client-Side Documentation",
    [
        "Multyx (client)",
        "Controller (client)",
        "MultyxClientItem",
        "MultyxClientValue",
        "MultyxClientObject",
        "MultyxClientList"
    ],
    "Starter Project Walkthrough",
    "Common Mistakes and Best Practices"
];

export default async function Documentation() {
    const session = await auth();

    const md = fs.readFileSync(path.join(process.cwd(), 'public', 'DOCUMENTATION.md')).toString();

    return <main>
        <Navigation user={session?.user} />
        <div className="size-[72px]"></div>
        <div className="flex flex-row overflow-hidden">
            <aside className="bg-m-primary-black max-h-[calc(100vh-72px)] w-80 text-m-white font-header font-medium text-sm">
                <nav className="flex flex-col p-6 gap-6">
                    <h1>Table of Contents</h1>
                    <ScrollArea className="h-[calc(100vh-150px)]">
                        <ListNode node={contents} outer={true} />
                    </ScrollArea>
                </nav>
            </aside>
            <ScrollArea className="h-[calc(100vh-72px)] w-[calc(100vw-288px)] t-[72px] pt-0 bg-[url(/gradient_dream.png)]">
                <div className="p-32 pt-8 min-h-[calc(100vh-72px)]">
                    <Markdown md={md} />
                </div>
                <Footer user={session?.user} />
            </ScrollArea>
        </div>
    </main>
}