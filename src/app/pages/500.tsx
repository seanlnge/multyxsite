import { Button } from '~/app/components/ui/button';
import Link from 'next/link';
import Navigation from '~/app/components/navigation';
import Footer from '~/app/components/footer';

export default function Error500({ message, redirect }: { message: string, redirect: string } = { message: "Internal server error", redirect: "/" }) {
    return (<main>
        <Navigation />
        <div className="w-full h-[calc(100svh-122px)] flex flex-col justify-center items-center gap-8">
            <h1 className="font-bold text-3xl">500 Error</h1>
            <h3>{message}</h3>
            <Link href={redirect}><Button>Back to Multyx?</Button></Link>
        </div>
        <Footer />
    </main>);
}