import { Merge, NodeFlow, WorkspaceNode } from "~/server/db/schema";
import crypto from "crypto";

type TemplateNode = {
    nodes: Merge<Omit<WorkspaceNode, "nodeId" | "createdAt" | "updatedAt" | "workspaceId"> & { code?: string, localId: string }>[];
    flow: { [key: string]: string[] };
};

const BasicTemplate: TemplateNode = {
    nodes: [
        {
            nodeType: "function",
            nodeSettings: {},
            nodeX: 0,
            nodeY: 0,
            localId: "0",
            code: "// bro pretend there is code here lol"
        },
    ],
    flow: {}
}

const ShooterTemplate: TemplateNode = {
    nodes: [
        {
            nodeType: "function",
            nodeSettings: {},
            nodeX: 0,
            nodeY: 0,
            localId: "0",
            code: "// bro pretend there is code here lol"
        },
    ],
    flow: {}
}

const BlackjackTemplate: TemplateNode = {
    nodes:[
        {
            nodeType: "function",
            nodeSettings: { name: "shuffle", description: "Shuffle the deck", arguments: "deck: any[]", returnType: "" },
            nodeX: 0,
            nodeY: 0,
            localId: "0",
            code: "for(let i = 0; i < deck.length; i++) {\n\tconst j = Math.floor(Math.random() * (i + 1));\n\t[deck[i], deck[j]] = [deck[j], deck[i]];\n}"
        },
        {
            nodeType: "function",
            nodeSettings: { name: "handValue", description: "Calculate the value of a hand", arguments: "hand: any[]", returnType: "" },
            nodeX: 0,
            nodeY: 0,
            localId: "1",
            code: "let value = 0, aces = 0;\nfor(const card of hand) {\n\tif(card.number == 'A') { aces++; value += 11; }\n\telse if(card.number == 'J' || card.number == 'Q' || card.number == 'K') value += 10;\n\telse value += parseInt(card.number);\n}\n\nwhile(aces > 0 && value > 21) {\n\tvalue -= 10;\n\taces--;\n}\n\nreturn value;"
        },
        {
            nodeType: "variable",
            nodeSettings: { name: "suits", type: "" },
            nodeX: 0,
            nodeY: 0,
            localId: "2",
            code: "['♠', '♥', '♦', '♣']"
        },
        {
            nodeType: "variable",
            nodeSettings: { name: "numbers", type: "" },
            nodeX: 0,
            nodeY: 0,
            localId: "3",
            code: "['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']"
        },
        {
            nodeType: "function",
            nodeSettings: { name: "createDeck", description: "Create a deck of cards", arguments: "", returnType: "any[]" },
            nodeX: 0,
            nodeY: 0,
            localId: "4",
            code: "const deck = [];\nfor(const suit of suits) for(const number of numbers) deck.push({ number, suit });\nreturn deck;"
        },
        {
            nodeType: "plugin",
            nodeSettings: {
                name: "lobby",
                plugin: "WaitingRoom",
                description: "Waiting room plugin",
                settings: {}
            },
            nodeX: 0,
            nodeY: 0,
            localId: "5"
        },
        {
            nodeType: "plugin",
            nodeSettings: {
                name: "blackjack",
                plugin: "TurnBasedGame",
                description: "Turn based game plugin",
                settings: {
                    minPlayers: 2,
                    maxPlayers: 6,
                    turnOrder: "sequential",
                    turnCount: "player-count",
                    secondsTimeout: 8
                }
            },
            nodeX: 0,
            nodeY: 0,
            localId: "6"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "6", "event": "GameStart" },
            nodeX: 0,
            nodeY: 0,
            localId: "7",
            code: "// bro pretend there is code here lol"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "6", "event": "TurnStart" },
            nodeX: 0,
            nodeY: 0,
            localId: "8",
            code: "// bro pretend there is code here lol"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "6", "event": "GameEnd" },
            nodeX: 0,
            nodeY: 0,
            localId: "9",
            code: "// bro pretend there is code here lol"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "5", "event": "AllReady" },
            nodeX: 0,
            nodeY: 0,
            localId: "10",
            code: "// bro pretend there is code here lol"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "5", "event": "ClientJoin" },
            nodeX: 0,
            nodeY: 0,
            localId: "11",
            code: "// bro pretend there is code here lol"
        },
    ],
    flow: {
        "5": ["10", "11"],
        "6": ["7", "8", "9"],
        "7": ["0", "1"],
        "8": ["0"],
        "9": ["0", "5"],
        "10": ["6"],
    }
};

export function GenerateTemplate(workspaceId: number, template: Template): { nodes: WorkspaceNode[], code: { [key: string]: string }, flow: NodeFlow } {
    const { nodes: templateNodes, flow: templateFlow } = Templates[template];
    const nodes: WorkspaceNode[] = [];
    const code: { [key: string]: string } = {};
    const flow: { [key: string]: string[] } = {};

    for(const templateNode of templateNodes) {
        const id = crypto.randomUUID();

        nodes.push({
            nodeId: id,
            nodeType: templateNode.nodeType,
            nodeSettings: templateNode.nodeSettings,
            nodeX: templateNode.nodeX,
            nodeY: templateNode.nodeY,
            createdAt: new Date(),
            updatedAt: new Date(),
            workspaceId,
        });

        if(templateNode.code) code[id] = templateNode.code;
        if(templateFlow[id]) flow[id] = templateFlow[id];
    }

    return { nodes, code, flow };
}

export const Templates = {
    basic: BasicTemplate,
    shooter: ShooterTemplate,
    blackjack: BlackjackTemplate
};

export type Template = keyof typeof Templates;