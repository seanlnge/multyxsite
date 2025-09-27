"use client";

import { MarkdownHooks } from "react-markdown";
import { Separator } from "../components/ui/separator";
import SyntaxHighlighter from "react-syntax-highlighter";
import { nightOwl } from "react-syntax-highlighter/dist/esm/styles/hljs";

export default function Markdown({ md }: { md: string }) {
    const createId = (prop: unknown) => {
        const str = String(prop);
        if(str === '[object Object]') {
        console.log(prop)   
        return createId((prop as { children: unknown }).children);
        }
        return str.replaceAll(' ', '-').replaceAll(/[\(\)\?\!\.]/g, '').toLowerCase();
    };

    return <MarkdownHooks components={{
        h1: ({...props}) => (<h1 id={createId(props.children)} className="text-3xl font-bold my-4" {...props} />),
        h2: ({...props}) => (<h2 id={createId(props.children)} className="text-2xl font-bold my-4" {...props} />),
        h3: ({...props}) => (<h3 id={createId(props.children)} className="text-xl font-semibold my-4" {...props} />),
        h4: ({...props}) => (<h4 id={createId(props.children)} className="text-lg font-semibold my-4" {...props} />),
        h5: ({...props}) => (<h5 id={createId(props.children)} className="text-base font-medium my-4" {...props} />),
        h6: ({...props}) => (<h6 id={createId(props.children)} className="text-sm font-medium my-4" {...props} />),
        pre: ({...props}) => {
            const children = props.children as { props: { children: string; className?: string } };
            return (
                <pre className="my-4">
                    <SyntaxHighlighter
                        code={String(children.props.children).replace(/\n$/, '')}
                        language={/language-(\w+)/.exec(children.props.className ?? '')?.[1] ?? "js"}
                        className="rounded-xl !p-6"
                        style={nightOwl}>{children.props.children}</SyntaxHighlighter>
                </pre>
            );
        },
        //code: ({...props}) => (),
        p: ({...props}) => (<p className="my-4" {...props} />),
        ul: ({...props}) => (<ul className="flex flex-col gap-2 my-4 ml-4" {...props} />),
        li: ({...props}) => (<li className="list-item" {...props} />),
        a: ({...props}) => (<a className="underline underline-offset-2" {...props} />),
        hr: ({...props}) => (<Separator className="my-8" {...props} />),
    }}>{md}</MarkdownHooks>
}