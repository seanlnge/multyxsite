"use client";

import { useState, useEffect } from "react";
import Markdown from "~/app/documentation/markdown";

type NodeType = "trigger" | "team" | "state" | "function" | "display" | "client" | "signal" | "group";

interface DocumentationWidgetProps {
    nodeType: NodeType | null;
    onClose?: () => void;
}

export default function DocumentationWidget({ nodeType }: DocumentationWidgetProps) {
    const [markdown, setMarkdown] = useState<string>("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!nodeType) {
            setMarkdown("");
            return;
        }

        const fetchMarkdown = async () => {
            setLoading(true);
            try {
                const response = await fetch(`/documentation/nodes/${nodeType.toUpperCase()}.md`);
                if (response.ok) {
                    const text = await response.text();
                    setMarkdown(text);
                } else {
                    setMarkdown(`# ${nodeType.charAt(0).toUpperCase() + nodeType.slice(1)} Node\n\nDocumentation coming soon...`);
                }
            } catch (error) {
                console.error("Error fetching documentation:", error);
                setMarkdown(`# ${nodeType.charAt(0).toUpperCase() + nodeType.slice(1)} Node\n\nError loading documentation.`);
            } finally {
                setLoading(false);
            }
        };

        void fetchMarkdown();
    }, [nodeType]);

    if (!nodeType) return null;

    return loading ? (
        <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 dark:border-purple-400"></div>
        </div>
    ) : (
        <Markdown md={markdown} />
    );
}

