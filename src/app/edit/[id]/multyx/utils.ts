import type { WorkspaceFunction, WorkspaceTeam, WorkspaceState, WorkspaceDisplay, WorkspaceClient, WorkspaceCode } from "~/lib/types";
import { isBasisNode, isWorkflowNode } from "~/lib/types";
import type { WorkspaceNode } from "./reducer/types";

export function getNodeFromCodeUuid(codeUuid: string, nodes: Record<string, WorkspaceNode>) {
    return Object.values(nodes).find(node => {
        return getAllCodes(node).find(code => code.uuid == codeUuid) !== undefined;
    });
}

export function getCodeObject(codeUuid: string, nodes: WorkspaceNode[]): WorkspaceCode | undefined {
    for(const node of nodes) {  
        if(node.nodeType == "function") {
            const functionNode = node.node as WorkspaceFunction;
            if(functionNode.code.uuid == codeUuid) return functionNode.code;
        } else if(node.nodeType == "team") {
            // Team nodes no longer have events - they are separate workflows
            return undefined;
        } else if(node.nodeType == "state") {
            const stateNode = node.node as WorkspaceState;
            if(stateNode.code.uuid == codeUuid) return stateNode.code;
        } else if(node.nodeType == "display") {
            const displayNode = node.node as WorkspaceDisplay;
            if(displayNode.code.uuid == codeUuid) return displayNode.code;
            if(displayNode.html.uuid == codeUuid) return displayNode.html;
            if(displayNode.css.uuid == codeUuid) return displayNode.css;
        } else if(node.nodeType == "client") {
            // Client nodes no longer have join/leave/update events - they are separate workflows
            return undefined;
        }
    }
    return undefined;
}

export function getAllCodes(node: WorkspaceNode): { uuid: string; codeName: string; language: "ts" | "js" | "html" | "css"; references: string[]; async: boolean }[] {
    if(node.nodeType == "function") {
        const functionNode = node.node as WorkspaceFunction;
        return [{ uuid: functionNode.code.uuid, codeName: "Function", language: "ts" as const, references: functionNode.code.references, async: functionNode.code.async }];
    } else if(node.nodeType == "team") {
        // Team nodes no longer have events - they are separate workflows
        return [];
    } else if(node.nodeType == "state") {
        const stateNode = node.node as WorkspaceState;
        return [
            { uuid: stateNode.code.uuid, codeName: "State", language: "ts" as const, references: stateNode.code.references, async: stateNode.code.async }
        ];
    } else if(node.nodeType == "display") {
        const displayNode = node.node as WorkspaceDisplay;
        const code = { uuid: displayNode.code.uuid, codeName: "JavaScript", language: "js" as const, references: displayNode.code.references, async: displayNode.code.async };
        const htmlCode = { uuid: displayNode.html.uuid, codeName: "HTML", language: "html" as const, references: [], async: displayNode.html.async };
        const cssCode = { uuid: displayNode.css.uuid, codeName: "CSS", language: "css" as const, references: [], async: displayNode.css.async };
        return [code, htmlCode, cssCode];
    } else if(node.nodeType == "client") {
        // Client nodes no longer have join/leave/update events - they are separate workflows
        return [];
    }

    // Groups and signals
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
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase()) // capitalize after non-alphanum
        .replace(/^[^a-zA-Z]+/, "") // remove leading non-letters
        .replace(/[^a-zA-Z0-9_]/g, ""); // remove all non-alphanum or underscore characters
    if(capitalizeFirst) return capitalize(result);
    return result;
}

export function capitalize(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export function TypeToBorderColor(type: string) {
    if(type === "Client") return "border-cyan-500";
    if(type === "Client[]") return "border-cyan-500";
    if(type === "Team") return "border-emerald-500";
    if(type === "State") return "border-rose-500";
    if(type === "Function") return "border-stone-500";
    if(type === "Trigger") return "border-fuchsia-500";
    if(type === "Display") return "border-amber-500";
    if(type === "Signal") return "border-slate-400";
    if(type === "Race") return "border-orange-500";
    if(type === "Switch") return "border-indigo-500";
    if(type === "Call") return "border-green-500";
    if(type === "Receiver") return "border-red-500";
    if(type === "Multyx") return "border-purple-500";
    return "border-m-black dark:border-m-white";
}

export function TypeToBgColor(type: string) {
    if(type === "Client") return "bg-cyan-500/50";
    if(type === "Client[]") return "bg-cyan-500/50";
    if(type === "Team") return "bg-emerald-500/50";
    if(type === "State") return "bg-rose-500/50";
    if(type === "Function") return "bg-stone-500/50";
    if(type === "Trigger") return "bg-fuchsia-500/50";
    if(type === "Display") return "bg-amber-500/50";
    if(type === "Signal") return "bg-slate-400/50";
    if(type === "Race") return "bg-orange-500/50";
    if(type === "Switch") return "bg-indigo-500/50";
    if(type === "Call") return "bg-green-500/50";
    if(type === "Receiver") return "bg-red-500/50";
    if(type === "Multyx") return "bg-purple-500/50";
    return "bg-m-black dark:bg-m-white";
}

export function TypeToTextColor(type: string) {
    if(type === "Client") return "text-cyan-500";
    if(type === "Client[]") return "text-cyan-500";
    if(type === "Team") return "text-emerald-500";
    if(type === "State") return "text-rose-500";
    if(type === "Function") return "text-stone-500";
    if(type === "Trigger") return "text-fuchsia-500";
    if(type === "Display") return "text-amber-500";
    if(type === "Signal") return "text-slate-400";
    if(type === "Race") return "text-orange-500";
    if(type === "Switch") return "text-indigo-500";
    if(type === "Call") return "text-green-500";
    if(type === "Receiver") return "text-red-500";
    if(type === "Multyx") return "text-purple-500";
    return "text-m-black dark:text-m-white";
}

export function MultyxTypeToColor(type: string, styles: string[]) {
    const nType = type.charAt(0).toUpperCase() + type.slice(1);
    const colors: string[] = [];
    const AddColor = (color: string) => colors.push(color, "hover:" + color);
    if(styles.includes("bg")) AddColor(TypeToBgColor(nType));
    if(styles.includes("text")) AddColor(TypeToTextColor(nType));
    if(styles.includes("border")) AddColor(TypeToBorderColor(nType));
    return colors.join(" ");
}

// Helper function to identify workflow initiators
export const isWorkflowInitiator = (nodeType: string): boolean => {
    return ["trigger", "receiver"].includes(nodeType);
};

// Re-export the helper functions from types.ts for convenience
export { isBasisNode, isWorkflowNode };

