import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

/**
 * Create a readable date given a Date object
 * @param date Date to create readable date for
 * @returns Readable date
 */
export function DateToString(date: Date) {
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",

    });
};

/**
 * Create readable time and date given a Date object 
 * @param date Date to create timestamp for
 * @returns Readable time and date
 */
export function TimeToString(date: Date) {
    return date.toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour12: true,
        hour: "numeric",
        minute: "numeric"
    });
}

/**
 * Create readable time string given a Unix timestamp
 * @param unix Unix timestamp
 * @returns Readable time string
 */
export function UnixToHourString(unix: number) {
    const hrs = Math.floor(unix / 1000 / 60 / 60).toString();
    const mins = Math.floor((unix % (1000 * 60 * 60)) / (1000 * 60)).toString();
    const secs = Math.floor((unix % (1000 * 60)) / 1000).toString();
    return `${hrs}h${mins}m${secs}s`;
}

/**
 * Calculate the number of tokens per hour the deployment will cost
 */
export function CalculateTokensPerHour(vCPU: string, gbRAM: string) {
    const vcpuTPH = parseFloat(vCPU) * 3.279724529;
    const gbramTPH = parseFloat(gbRAM) * 0.3601377355;
    return vcpuTPH + gbramTPH;
}

/**
 * Get the programming language from a file extension
 * @param extension File extension
 * @returns Programming language name
 */
export function ExtensionToLanguage(extension: string) {
    if(extension == "html") return "html";
    if(extension == "css") return "css";
    if(extension == "py") return "python";
    if(extension == "js") return "javascript";
    if(extension == "ts") return "typescript";

    return "text";
}

/**
 * Map file extension to content type
 * @param extension File extension
 * @returns Content type
 */
export const ExtensionToContentType: Record<string, string> = {
    "html": "text/html",
    "css": "text/css",
    "js": "text/javascript",
    "json": "application/json",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "webp": "image/webp",
    "ts": "application/x-typescript",
    "py": "text/x-python",
    "rb": "text/x-ruby",
    "php": "text/x-php",
    "java": "text/x-java",
    "c": "text/x-c",
    "cpp": "text/x-c++",
    "cs": "text/x-csharp",
    "tsx": "application/x-typescript",
    "jsx": "application/x-javascript",
    "md": "text/markdown",
    "txt": "text/plain",
    "csv": "text/csv",
    "xml": "application/xml",
    "yaml": "text/yaml",
    "yml": "text/yaml",
    "toml": "text/toml",
    "lock": "text/plain",
};

export function getTagColor(tag: string) {
    let hash = 0;
    for (let i = 0; i < tag.length; i++) {
        hash = tag.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 45%)`;
}