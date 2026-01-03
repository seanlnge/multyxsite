import { type WorkspaceNode, type WorkspaceNodeType } from "~/server/workspace/nodes";

export type DeploymentConfiguration = {
    gameId: number;
    vCPU: "0.125" | "0.25" | "0.5" | "1" | "2";
    gbRAM: "0.5" | "1" | "2" | "4" | "8" | "16";
    terminationMinutes: number;
    maxPlayers: number;
    forceSignIn: boolean;
    version: string;
};

export const isNodeType = <T extends WorkspaceNodeType>(node: WorkspaceNode, nodeType: T): node is WorkspaceNode<T> => {
    return node.nodeType === nodeType;
}

export class File {
    public content: string;
    public name: string;
    public location: "server" | "client";

    constructor(content: string, name: string, location: "server" | "client") {
        this.content = content;
        this.name = name;
        this.location = location;
    }
}