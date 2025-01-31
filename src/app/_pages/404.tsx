import { redirect } from 'next/navigation';
import Button from '../_components/button';

export default function Error404({ message, redirect: toreturn }: { message: string, redirect: string }) {
    return (
        <div>
            <h1>404 Error</h1>
            <h3>{message}</h3>
            <Button text="Return to site" callback={() => redirect(toreturn) } ></Button>
        </div>
    );
}