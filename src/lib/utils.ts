import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function DateToString(date: Date) {
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",

    });
};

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
export const CalculateTokensPerHour = (vCPU: string, gbRAM: string) => {
    const vcpuTPH = parseFloat(vCPU) * 3.279724529;
    const gbramTPH = parseFloat(gbRAM) * 0.3601377355;
    return vcpuTPH + gbramTPH;
}