import type { WorkspaceFunction, WorkspaceTeam, WorkspaceState, WorkspaceTrigger, WorkspaceDisplay, WorkspaceClient } from "~/lib/types";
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
        } else if(node.nodeType == "team") {
            const teamNode = node.node as WorkspaceTeam;
            if(teamNode.events.join.uuid == codeUuid) return teamNode.events.join;
            if(teamNode.events.leave.uuid == codeUuid) return teamNode.events.leave;
            if(teamNode.events.update.uuid == codeUuid) return teamNode.events.update;
            if(teamNode.events.initialize.uuid == codeUuid) return teamNode.events.initialize;
        } else if(node.nodeType == "state") {
            const stateNode = node.node as WorkspaceState;
            if(stateNode.code.uuid == codeUuid) return stateNode.code;
        } else if(node.nodeType == "display") {
            const displayNode = node.node as WorkspaceDisplay;
            if(displayNode.code.uuid == codeUuid) return displayNode.code;
            if(displayNode.html.uuid == codeUuid) return displayNode.html;
            if(displayNode.css.uuid == codeUuid) return displayNode.css;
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
    } else if(node.nodeType == "team") {
        const teamNode = node.node as WorkspaceTeam;
        return [
            { uuid: teamNode.events.join.uuid, codeName: "Join", language: "ts" as const, references: teamNode.events.join.references, async: teamNode.events.join.async },
            { uuid: teamNode.events.leave.uuid, codeName: "Leave", language: "ts" as const, references: teamNode.events.leave.references, async: teamNode.events.leave.async },
            { uuid: teamNode.events.update.uuid, codeName: "Update", language: "ts" as const, references: teamNode.events.update.references, async: teamNode.events.update.async },
            { uuid: teamNode.events.initialize.uuid, codeName: "Initialize", language: "ts" as const, references: teamNode.events.initialize.references, async: teamNode.events.initialize.async }
        ];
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
    if(type === "Client") return "border-cyan-500";
    if(type === "Client[]") return "border-cyan-500";
    if(type === "Team") return "border-emerald-500";
    if(type === "State") return "border-rose-500";
    if(type === "Function") return "border-stone-500";
    if(type === "Trigger") return "border-fuchsia-500";
    if(type === "Display") return "border-amber-500";
    if(type === "Signal") return "border-slate-400";
    if(type === "Multyx") return "border-purple-500";
    return "border-m-black dark:border-m-white";
}

function TypeToBgColor(type: string) {
    if(type === "Client") return "bg-cyan-500/50";
    if(type === "Client[]") return "bg-cyan-500/50";
    if(type === "Team") return "bg-emerald-500/50";
    if(type === "State") return "bg-rose-500/50";
    if(type === "Function") return "bg-stone-500/50";
    if(type === "Trigger") return "bg-fuchsia-500/50";
    if(type === "Display") return "bg-amber-500/50";
    if(type === "Signal") return "bg-slate-400/50";
    if(type === "Multyx") return "bg-purple-500/50";
    return "bg-m-black dark:bg-m-white";
}

function TypeToTextColor(type: string) {
    if(type === "Client") return "text-cyan-500";
    if(type === "Client[]") return "text-cyan-500";
    if(type === "Team") return "text-emerald-500";
    if(type === "State") return "text-rose-500";
    if(type === "Function") return "text-stone-500";
    if(type === "Trigger") return "text-fuchsia-500";
    if(type === "Display") return "text-amber-500";
    if(type === "Signal") return "text-slate-400";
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

