import { MarkdownAsync } from 'react-markdown';
import rehypeStarryNight from 'rehype-starry-night';
import Navigation from '../components/navigation';
import { auth } from '~/server/auth';
import Footer from '../components/footer';
import fs from 'fs';
import path from 'path';
import { Separator } from '../components/ui/separator';
import Link from 'next/link';
import { Sidebar } from '../components/ui/sidebar';
import { ScrollArea } from '../components/ui/scroll-area';

export default async function Documentation() {
    const session = await auth();

    const md = fs.readFileSync(path.join(process.cwd(), 'public', 'DOCUMENTATION.md')).toString();

    return <main>
        <Navigation user={session?.user} />
        <div className="size-[72px]"></div>
        <p className="text-center py-4"><Link href="https://github.com/seanlnge/multyx">Documentation also available on Github</Link></p>
        <div>
            <div className="p-32 pt-0">
                <MarkdownAsync components={{
                    h1: ({node, ...props}) => (<h1 className="text-3xl font-bold my-4" {...props} />),
                    h2: ({node, ...props}) => (<h2 className="text-2xl font-bold my-4" {...props} />),
                    h3: ({node, ...props}) => (<h3 className="text-xl font-semibold my-4" {...props} />),
                    h4: ({node, ...props}) => (<h4 className="text-lg font-semibold my-4" {...props} />),
                    h5: ({node, ...props}) => (<h5 className="text-base font-medium my-4" {...props} />),
                    h6: ({node, ...props}) => (<h6 className="text-sm font-medium my-4" {...props} />),
                    p: ({node, ...props}) => (<p className="my-4" {...props} />),
                    ul: ({node, ...props}) => (<ul className="flex flex-col gap-2 my-4 ml-4" {...props} />),
                    li: ({node, ...props}) => (<li className="list-item" {...props} />),
                    a: ({node, ...props}) => (<a className="underline underline-offset-2" {...props} />),
                    hr: ({node, ...props}) => (<Separator className="my-8" {...props} />),
                }} rehypePlugins={[rehypeStarryNight]}>{md}</MarkdownAsync>
            </div>
        </div>
        <Footer user={session?.user} />
    </main>
}