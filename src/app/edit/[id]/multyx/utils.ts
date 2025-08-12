import type { WorkspaceFunction, WorkspaceInteractive, WorkspaceTrigger, WorkspaceSpace } from "~/lib/templates";
import type { WorkspaceNode } from "./reducer/types";

export function getAllCodes(node: WorkspaceNode): {
    uuid: string;
    codeName: string;
    language: "ts" | "js" | "html" | "css";
    references: string[];
}[] {
    console.log(node);
    if(node.nodeType == "function") {
        const functionNode = node.node as WorkspaceFunction;
        return [{ uuid: functionNode.code.uuid, codeName: "Function", language: "ts" as const, references: functionNode.code.references }];
    } else if(node.nodeType == "trigger") {
        const triggerNode = node.node as WorkspaceTrigger;
        return [{ uuid: triggerNode.code.uuid, codeName: "Trigger", language: "ts" as const, references: triggerNode.code.references }];
    } else if(node.nodeType == "interactive") {
        const interactiveNode = node.node as WorkspaceInteractive;
        const eventCodes = [
            { uuid: interactiveNode.events.join.uuid, codeName: "Join", language: "ts" as const, references: interactiveNode.events.join.references },
            { uuid: interactiveNode.events.leave.uuid, codeName: "Leave", language: "ts" as const, references: interactiveNode.events.leave.references },
            { uuid: interactiveNode.events.update.uuid, codeName: "Update", language: "ts" as const, references: interactiveNode.events.update.references },
            { uuid: interactiveNode.events.initialize.uuid, codeName: "Initialize", language: "ts" as const, references: interactiveNode.events.initialize.references }
        ];
        const stateCodes = Object.entries(interactiveNode.states).map(([key, value]) => ({ uuid: value.uuid, codeName: key, language: "ts" as const, references: [] }));
        return [...eventCodes, ...stateCodes];
    } else if(node.nodeType == "space") {
        const spaceNode = node.node as WorkspaceSpace;
        const code = { uuid: spaceNode.code.uuid, codeName: "JavaScript", language: "js" as const, references: spaceNode.code.references };
        const htmlCode = { uuid: spaceNode.html.uuid, codeName: "HTML", language: "html" as const, references: [] };
        const cssCode = { uuid: spaceNode.css.uuid, codeName: "CSS", language: "css" as const, references: [] };
        return [code, htmlCode, cssCode];
    }

    return [];
}

export function randomUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8); // Ensures 'y' is 8, 9, A, or B
    return v.toString(16);
  });
}

export function capitalize(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function TypeToBorderColor(type: string) {
    if(type === "Client") return "border-green-500";
    if(type === "Client[]") return "border-green-500";
    if(type === "Interactive") return "border-yellow-500";
    if(type === "Function") return "border-blue-500";
    if(type === "Trigger") return "border-red-500";
    if(type === "Space") return "border-orange-500";
    if(type === "Multyx") return "border-purple-500";
    return "border-m-black dark:border-m-white";
}

function TypeToBgColor(type: string) {
    if(type === "Client") return "bg-green-500/50";
    if(type === "Client[]") return "bg-green-500/50";
    if(type === "Interactive") return "bg-yellow-500/50";
    if(type === "Function") return "bg-blue-500/50";
    if(type === "Trigger") return "bg-red-500/50";
    if(type === "Space") return "bg-orange-500/50";
    if(type === "Multyx") return "bg-purple-500/50";
    return "bg-m-black dark:bg-m-white";
}

function TypeToTextColor(type: string) {
    if(type === "Client") return "text-green-500";
    if(type === "Client[]") return "text-green-500";
    if(type === "Interactive") return "text-yellow-500";
    if(type === "Function") return "text-blue-500";
    if(type === "Trigger") return "text-red-500";
    if(type === "Space") return "text-orange-500";
    if(type === "Multyx") return "text-purple-500";
    return "text-m-black dark:text-m-white";
} 

function TypeToHoverTextColor(type: string) {
    if(type === "Client") return "hover:text-green-500";
    if(type === "Client[]") return "hover:text-green-500";
    if(type === "Interactive") return "hover:text-yellow-500";
    if(type === "Function") return "hover:text-blue-500";
    if(type === "Trigger") return "hover:text-red-500";
    if(type === "Space") return "hover:text-orange-500";
    if(type === "Multyx") return "hover:text-purple-500";
    return "hover:text-m-black dark:hover:text-m-white";
}
// Note: Tailwind JIT classes are now defined in tailwind-jit.tsx

function TypeToHoverBorderColor(type: string) {
    if(type === "Client") return "hover:border-green-500";
    if(type === "Client[]") return "hover:border-green-500";
    if(type === "Interactive") return "hover:border-yellow-500";
    if(type === "Function") return "hover:border-blue-500";
    if(type === "Trigger") return "hover:border-red-500";
    if(type === "Space") return "hover:border-orange-500";
    if(type === "Multyx") return "hover:border-purple-500";
    return "hover:border-m-black dark:hover:border-m-white";
}

function TypeToHoverBgColor(type: string) {
    if(type === "Client") return "hover:bg-green-500";
    if(type === "Client[]") return "hover:bg-green-500";
    if(type === "Interactive") return "hover:bg-yellow-500";
    if(type === "Function") return "hover:bg-blue-500";
    if(type === "Trigger") return "hover:bg-red-500";
    if(type === "Space") return "hover:bg-orange-500";
    if(type === "Multyx") return "hover:bg-purple-500";
    return "hover:bg-m-black dark:hover:bg-m-white";
}

export function MultyxTypeToColor(type: string, styles: string[]) {
    const nType = type.charAt(0).toUpperCase() + type.slice(1);
    const colors = [];
    if(styles.includes("bg")) colors.push(TypeToBgColor(nType), TypeToHoverBgColor(nType));
    if(styles.includes("text")) colors.push(TypeToTextColor(nType), TypeToHoverTextColor(nType));
    if(styles.includes("border")) colors.push(TypeToBorderColor(nType), TypeToHoverBorderColor(nType));
    return colors.join(" ");
}

