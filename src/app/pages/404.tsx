import { Button } from '~/app/components/ui/button';
import Link from 'next/link';

export default function Error404({ message, redirect }: { message: string, redirect: string } = { message: "Page not found", redirect: "/" }) {
    return (
        <div>
            <h1>404 Error</h1>
            <h3>{message}</h3>
            <Button>
                <Link href={ redirect }>Back to Multyx?</Link>
            </Button>
        </div>
    );
}