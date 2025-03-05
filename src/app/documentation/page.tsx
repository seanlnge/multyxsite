import { MarkdownAsync } from 'react-markdown';
import rehypeStarryNight from 'rehype-starry-night';
import Navigation from '../components/navigation';
import { auth } from '~/server/auth';
import Footer from '../components/footer';
import fs from 'fs';
import path from 'path';

export default async function Documentation() {
    const session = await auth();

    const md = fs.readFileSync(path.join(process.cwd(), 'public', 'DOCUMENTATION.md')).toString();

    return <main>
        <Navigation user={session?.user} />
        <MarkdownAsync rehypePlugins={[rehypeStarryNight]}>{md}</MarkdownAsync>
        <Footer user={session?.user} />
    </main>
}