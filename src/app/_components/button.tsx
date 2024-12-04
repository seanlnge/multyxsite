"use client";

export default function Button({ callback, text }: { callback: () => void, text: string }) {
    return <button onClick={callback}>{text}</button>
}