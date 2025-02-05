import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Error500({ message, redirect }: { message: string, redirect: string } = { message: "Internal server error", redirect: "/" }) {
    return (
        <div>
            <h1>500 Error</h1>
            <h3>{message}</h3>
            <Button>
                <Link href={ redirect }>Back to Multyx?</Link>
            </Button>
        </div>
    );
}