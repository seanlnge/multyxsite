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