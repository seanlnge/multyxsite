"use client";

import { MarkdownHooks } from "react-markdown";
import { Separator } from "../components/ui/separator";
import SyntaxHighlighter from "react-syntax-highlighter";
import { atomOneDarkReasonable, nightOwl } from "react-syntax-highlighter/dist/esm/styles/hljs";

export default function Markdown({ md }: { md: string }) {
    const createId = (prop: any) => {
        let str = prop.toString();
        if(str == ({}).toString) {
        console.log(prop)   
        return createId(prop.children);
        }
        return str.toString().replaceAll(' ', '-').replaceAll(/[\(\)\?\!\.]/g, '').toLowerCase();
    };

    return <MarkdownHooks components={{
        h1: ({node, ...props}) => (<h1 id={createId(props.children)} className="text-3xl font-bold my-4" {...props} />),
        h2: ({node, ...props}) => (<h2 id={createId(props.children)} className="text-2xl font-bold my-4" {...props} />),
        h3: ({node, ...props}) => (<h3 id={createId(props.children)} className="text-xl font-semibold my-4" {...props} />),
        h4: ({node, ...props}) => (<h4 id={createId(props.children)} className="text-lg font-semibold my-4" {...props} />),
        h5: ({node, ...props}) => (<h5 id={createId(props.children)} className="text-base font-medium my-4" {...props} />),
        h6: ({node, ...props}) => (<h6 id={createId(props.children)} className="text-sm font-medium my-4" {...props} />),
        pre: ({node, ...props}) => (<pre className="my-4">
            <SyntaxHighlighter
                //@ts-ignore
                children={String(props.children.props.children).replace(/\n$/, '')}
                // @ts-ignore
                language={/language-(\w+)/.exec(props.children.props.className || '')?.[1] || "js"}
                className="rounded-xl !p-6"
                style={nightOwl} />
        </pre>),
        //code: ({node, ...props}) => (),
        p: ({node, ...props}) => (<p className="my-4" {...props} />),
        ul: ({node, ...props}) => (<ul className="flex flex-col gap-2 my-4 ml-4" {...props} />),
        li: ({node, ...props}) => (<li className="list-item" {...props} />),
        a: ({node, ...props}) => (<a className="underline underline-offset-2" {...props} />),
        hr: ({node, ...props}) => (<Separator className="my-8" {...props} />),
    }}>{md}</MarkdownHooks>
}