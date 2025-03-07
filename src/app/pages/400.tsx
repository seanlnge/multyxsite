import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Navigation from '../components/navigation';
import Footer from '../components/footer';

export default function Error400({ message, redirect }: { message: string, redirect: string } = { message: "Internal server error", redirect: "/" }) {
    return (<main>
        <Navigation />
        <div className="size-[72px]" />
        <div className="w-full h-[calc(100svh-122px)] flex flex-col justify-center items-center gap-8">
            <h1 className="font-bold text-3xl">400 Error</h1>
            <h3>{message}</h3>
            <Link href={redirect}><Button>Back to Multyx?</Button></Link>
        </div>
        <Footer />
    </main>);
}