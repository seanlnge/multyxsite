import type { WorkspaceFunction, WorkspaceInteractive, WorkspaceTrigger, WorkspaceSpace, WorkspaceClient } from "~/lib/types";
import type { WorkspaceNode } from "./reducer/types";

export function getNodeFromCodeUuid(codeUuid: string, nodes: Record<string, WorkspaceNode>) {
    return Object.values(nodes).find(node => {
        return getAllCodes(node).find(code => code.uuid == codeUuid) !== undefined;
    });
}

export function getCodeObject(codeUuid: string, nodes: WorkspaceNode[]): WorkspaceNode<"trigger">["node"]["code"] | undefined {
    for(const node of nodes) {
        if(node.nodeType == "function") {
            const functionNode = node.node as WorkspaceFunction;
            if(functionNode.code.uuid == codeUuid) return functionNode.code;
        } else if(node.nodeType == "trigger") {
            const triggerNode = node.node as WorkspaceTrigger;
            if(triggerNode.code.uuid == codeUuid) return triggerNode.code;
        } else if(node.nodeType == "interactive") {
            const interactiveNode = node.node as WorkspaceInteractive;
            if(interactiveNode.events.join.uuid == codeUuid) return interactiveNode.events.join;
            if(interactiveNode.events.leave.uuid == codeUuid) return interactiveNode.events.leave;
            if(interactiveNode.events.update.uuid == codeUuid) return interactiveNode.events.update;
            if(interactiveNode.events.initialize.uuid == codeUuid) return interactiveNode.events.initialize;
        } else if(node.nodeType == "space") {
            const spaceNode = node.node as WorkspaceSpace;
            if(spaceNode.code.uuid == codeUuid) return spaceNode.code;
            if(spaceNode.html.uuid == codeUuid) return spaceNode.html;
            if(spaceNode.css.uuid == codeUuid) return spaceNode.css;
        } else if(node.nodeType == "client") {
            const clientNode = node.node as WorkspaceClient;
            if(clientNode.join.uuid == codeUuid) return clientNode.join;
            if(clientNode.leave.uuid == codeUuid) return clientNode.leave;
            if(clientNode.update.uuid == codeUuid) return clientNode.update;
        }
    }
    return undefined;
}

export function getAllCodes(node: WorkspaceNode): { uuid: string; codeName: string; language: "ts" | "js" | "html" | "css"; references: string[]; async: boolean }[] {
    if(node.nodeType == "function") {
        const functionNode = node.node as WorkspaceFunction;
        return [{ uuid: functionNode.code.uuid, codeName: "Function", language: "ts" as const, references: functionNode.code.references, async: functionNode.code.async }];
    } else if(node.nodeType == "trigger") {
        const triggerNode = node.node as WorkspaceTrigger;
        return [{ uuid: triggerNode.code.uuid, codeName: "Trigger", language: "ts" as const, references: triggerNode.code.references, async: triggerNode.code.async }];
    } else if(node.nodeType == "interactive") {
        const interactiveNode = node.node as WorkspaceInteractive;
        const eventCodes = [
            { uuid: interactiveNode.events.join.uuid, codeName: "Join", language: "ts" as const, references: interactiveNode.events.join.references, async: interactiveNode.events.join.async },
            { uuid: interactiveNode.events.leave.uuid, codeName: "Leave", language: "ts" as const, references: interactiveNode.events.leave.references, async: interactiveNode.events.leave.async },
            { uuid: interactiveNode.events.update.uuid, codeName: "Update", language: "ts" as const, references: interactiveNode.events.update.references, async: interactiveNode.events.update.async },
            { uuid: interactiveNode.events.initialize.uuid, codeName: "Initialize", language: "ts" as const, references: interactiveNode.events.initialize.references, async: interactiveNode.events.initialize.async }
        ];
        const stateCodes = Object.entries(interactiveNode.states).map(([key, value]) => ({ uuid: value.uuid, codeName: key, language: "ts" as const, references: [], async: value.async }));
        return [...eventCodes, ...stateCodes];
    } else if(node.nodeType == "space") {
        const spaceNode = node.node as WorkspaceSpace;
        const code = { uuid: spaceNode.code.uuid, codeName: "JavaScript", language: "js" as const, references: spaceNode.code.references, async: spaceNode.code.async };
        const htmlCode = { uuid: spaceNode.html.uuid, codeName: "HTML", language: "html" as const, references: [], async: spaceNode.html.async };
        const cssCode = { uuid: spaceNode.css.uuid, codeName: "CSS", language: "css" as const, references: [], async: spaceNode.css.async };
        return [code, htmlCode, cssCode];
    } else if(node.nodeType == "client") {
        const clientNode = node.node as WorkspaceClient;
        const joinCode = { uuid: clientNode.join.uuid, codeName: "Join", language: "ts" as const, references: clientNode.join.references, async: clientNode.join.async };
        const leaveCode = { uuid: clientNode.leave.uuid, codeName: "Leave", language: "ts" as const, references: clientNode.leave.references, async: clientNode.leave.async };
        const updateCode = { uuid: clientNode.update.uuid, codeName: "Update", language: "ts" as const, references: clientNode.update.references, async: clientNode.update.async };
        return [joinCode, leaveCode, updateCode];
    } else if(node.nodeType == "signal") {
        // Signal nodes don't have code, they only have a typeString
        return [];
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

// Converts any string into a camelCase variable name
export function variableName(name: string, capitalizeFirst = false) {
    const result = name
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
            return chr?.toUpperCase() ?? "";
        }) // capitalize after non-alphanum
        .replace(/^[^a-zA-Z]+/, "") // remove leading non-letters
        .replace(/^([A-Z])/, (m) => m.toLowerCase()); // ensure first char is lowercase
    if(capitalizeFirst) return capitalize(result);
    return result;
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
    if(type === "Signal") return "border-teal-400";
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
    if(type === "Signal") return "bg-teal-400/50";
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
    if(type === "Signal") return "text-teal-400";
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
    if(type === "Signal") return "hover:text-teal-400";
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
    if(type === "Signal") return "hover:border-teal-400";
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
    if(type === "Signal") return "hover:bg-teal-400";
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

