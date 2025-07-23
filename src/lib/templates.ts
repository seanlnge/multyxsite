import { Merge, WorkspaceNode } from "~/server/db/schema";
import crypto from "crypto";

export type WorkspaceTriggerCondition = {
    positive: boolean;
    uuid: string;
    state: string;
    and: WorkspaceTriggerCondition | null;
    or: WorkspaceTriggerCondition | null;
}
export type WorkspaceTrigger = {
    condition: WorkspaceTriggerCondition,
    code: string,
}

export type WorkspaceInteractive = {
    states: string[];
    methods: {
        initialize: string;
        join: string;
        leave: string;
        update: string;
    };
}

export type WorkspaceFunction = {
    code: string;
    parameters: {
        name: string;
        typeString: string;
    }[];
    returnType: string;
}


type TemplateNode = {
    backend: {
        client: TemplateClient;
        nodes: Merge<(WorkspaceTrigger | WorkspaceInteractive | WorkspaceFunction) & {
            localId: string,
            nodeType: "trigger" | "interactive" | "function",
            nodeName: string,
            settings?: { [key: string]: any };
        }>[];
    };
    frontend: TemplateSpace[];
};

type TemplateClient = {
    methods: {
        join: string;
        leave: string;
        update: string;
    }
    initialSpace: string;
    nodeSettings?: { [key: string]: any };
};

type TemplateSpace = {
    nodeType: "space";
    nodeName: string;
    code: string;
}

const BasicTemplate: TemplateNode = {
    backend: {
        client: {
            methods: {
                join: "shared.direction = 0;\nshared.x = Math.round(Math.random() * 600);\nshared.y = Math.round(Math.random() * 600);\nshared.x.min(0).max(600).addPublic(multyx.all);\nshared.y.min(0).max(600).addPublic(multyx.all);\ncontroller.listenTo(Multyx.Input.MouseMove);",
                leave: "",
                update: ""
            },
            initialSpace: "global",
            nodeSettings: {}
        },
        nodes: [
            {
                nodeType: "trigger",
                nodeName: "Move Players",
                condition: {
                    positive: true,
                    uuid: "multyx",
                    state: "update",
                    and: null,
                    or: null,
                },
                code: "for(const client of clients) {\n\tclient.shared.direction = Math.atan2(client.controller.mouse.y - client.shared.y, client.controller.mouse.x - client.shared.x);\n\tclient.shared.x += Math.cos(client.shared.direction) * 100 * multyx.deltaTime;\n\tclient.shared.y += Math.sin(client.shared.direction) * 100 * multyx.deltaTime;\n}",
                localId: "1"
            },
            {
                nodeType: "interactive",
                nodeName: "Game Chat",
                states: ["paused", "active"],
                methods: {
                    initialize: "self.chat = [];",
                    join: "self.chat.push({ message: client.uuid + 'joined the game', type: 'join' });",
                    leave: "self.chat.push({ message: client.uuid + 'left the game', type: 'leave' });",
                    update: "self.chat.slice(-100);",
                },
                localId: "2"
            },
            {
                nodeType: "interactive",
                nodeName: "Waiting Room",
                states: ["paused", "active", "ready"],
                methods: {
                    initialize: "// broo mfw",
                    join: "",
                    leave: "",
                    update: "// this is update",
                },
                localId: "4"
            },
            {
                nodeType: "trigger",
                nodeName: "Test one with ands and ors",
                condition: {
                    positive: true,
                    uuid: "client",
                    state: "join",
                    and: {
                        positive: true,
                        uuid: "2",
                        state: "active",
                        and: null,
                        or: {
                            positive: false,
                            uuid: "4",
                            state: "ready",
                            and: null,
                            or: null,
                        }
                    },
                    or: null,
                },
                code: "// lmao there is no code here\n// this is just a test trigger that lowk does nothing",
                localId: "3"
            },
            {
                nodeType: "function",
                nodeName: "Addition",
                code: "return a + b;",
                parameters: [
                    {
                        name: "a",
                        typeString: "number"
                    },
                    {
                        name: "b",
                        typeString: "number"
                    }
                ],
                returnType: "number",
                localId: "5"
            }
        ]
    },
    frontend: [
        {
            nodeType: "space",
            nodeName: "global",
            code: "ctx.fillStyle = 'red';\nctx.fillRect(0, 0, 200, 200);"
        }
    ]
};
/* 
const ShooterTemplate: TemplateNode = {
    backend: {
        nodes: [
        {
            nodeType: "function",
            nodeSettings: {},
            localId: "0",
            code: "// bro pretend there is code here lol"
        },
    ],
    flow: {}
}

const BlackjackTemplate: TemplateNode = {
    nodes:[
        {
            nodeType: "plugin",
            nodeSettings: { plugin: "multyx" },
            localId: "0",
            code: "blackjack.self.deck = createDeck(); // Create a new deck if the old one is out of cards\nshuffle(blackjack.self.deck);\nblackjack.self.deck.unrelay(); // Hide the deck from the clients"
        },
        {
            nodeType: "function",
            nodeSettings: { name: "shuffle", description: "Shuffle the deck", arguments: "deck: any[]", returnType: "" },
            localId: "1",
            code: "\tfor(let i = 0; i < deck.length; i++) {\n\t\tconst j = Math.floor(Math.random() * (i + 1));\n\t\t[deck[i], deck[j]] = [deck[j], deck[i]];\n\t}"
        },
        {
            nodeType: "function",
            nodeSettings: { name: "handValue", description: "Calculate the value of a hand", arguments: "hand: any[]", returnType: "" },
            localId: "2",
            code: "\tlet value = 0, aces = 0;\n\tfor(const card of hand) {\n\t\tif(card.number == 'A') { aces++; value += 11; }\n\t\telse if(card.number == 'J' || card.number == 'Q' || card.number == 'K') value += 10;\n\t\telse value += parseInt(card.number);\n\t}\n\n\twhile(aces > 0 && value > 21) {\n\t\tvalue -= 10;\n\t\taces--;\n\t}\n\n\treturn value;"
        },
        {
            nodeType: "variable",
            nodeSettings: { name: "suits", type: "" },
            localId: "3",
            code: "['♠', '♥', '♦', '♣']"
        },
        {
            nodeType: "variable",
            nodeSettings: { name: "numbers", type: "" },
            localId: "4",
            code: "['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']"
        },
        {
            nodeType: "function",
            nodeSettings: { name: "createDeck", description: "Create a deck of cards", arguments: "", returnType: "any[]" },
            localId: "5",
            code: "\tconst deck = [];\n\tfor(const suit of suits) for(const number of numbers) deck.push({ number, suit });\n\treturn deck;"
        },
        {
            nodeType: "plugin",
            nodeSettings: {
                name: "lobby",
                plugin: "WaitingRoom",
                description: "Waiting room plugin",
                settings: {}
            },
            localId: "6"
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
            localId: "7"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "7", "event": "GameStart" },
            localId: "8",
            code: '\n\t// Shuffle deck if low on cards\n\tif(blackjack.self.deck.length < 26) shuffle(blackjack.self.deck);\n\n\t// Deal cards to the dealer\n\tblackjack.self.cards = [blackjack.self.deck.pop(), blackjack.self.deck.pop()]; // Deal two cards to the dealer\n\tblackjack.self.cards[1].unrelay(); // Hide the second card from the clients\n\tblackjack.self.cardsValue = handValue([blackjack.self.cards[0]]); // Calculate the value of the first card\n\n\t// Deal cards to the clients\n\tfor(const client of clients) {\n\t\tclient.self.funds -= client.self.bet;\n\t\tclient.self.cards = [blackjack.self.deck.pop(), blackjack.self.deck.pop()]; // Deal two cards to the client\n\t\tclient.self.cardsValue = handValue(client.self.cards); // Calculate the value of the cards\n\t\tclient.self.cards.disable(); // Disable the cards from being changed\n\t\tclient.self.cardsValue.disable(); // Disable the value from being changed\n\t\tclient.self.bet.disable(); // Disable the bet from being changed\n\t\tclient.self.cards.addPublic(blackjack.team); // Let all clients on team see the cards\n\t\tclient.self.cardsValue.addPublic(blackjack.team); // Let all clients on team see the value\n\t\tclient.self.bet.addPublic(blackjack.team); // Let all clients on team see the bet\n\t}'
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "7", "event": "TurnStart" },
            localId: "9",
            code: '\tconst data = await client.self.await("action"); // Wait for the client to send an action\n\n\tdelete client.self.action; // Delete the action from the client\n\t\n\tif(data == \'hit\' || data == \'double\') {\n\t\tclient.self.cards.push(blackjack.self.deck.pop()); // Deal a card to the client\n\t\tclient.self.cardsValue = handValue(client.self.cards); // Calculate the value of the cards\n\t\t\n\t\tif(client.self.cardsValue > 21) { // If the client has busted\n\t\t\tclient.self.result = \'lose\'; // Set the result to lose\n\t\t\treturn nextTurn(); // Move to the next turn\n\t\t}\n\t}\n\n\tif(data == \'double\') {\n\t\tclient.self.funds -= client.self.bet;\n\t\tclient.self.bet *= 2;\n\t}\n\n\tif(data == \'hit\') return repeatTurn(); // If the client hits, repeat the turn\n\treturn nextTurn(); // Move to the next turn'
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "7", "event": "GameEnd" },
            localId: "10",
            code: "\tblackjack.self.cards[1].relay(); // Reveal the second card to the clients\n\tblackjack.self.cardsValue = handValue(blackjack.self.cards); // Calculate the value of the cards\n\n\twhile(blackjack.self.cardsValue < 17) {\n\t\tawait new Promise(resolve => setTimeout(resolve, 1000)); // Wait for 1 second per card\n\t\tblackjack.self.cards.push(blackjack.self.deck.pop()); // Deal a card to the dealer\n\t\tblackjack.self.cardsValue = handValue(blackjack.self.cards); // Calculate the value of the cards\n\t}\n\n\tawait new Promise(resolve => setTimeout(resolve, 1000)); // Wait for 1 second to reveal results\n\tclients.forEach(client => {\n\t\tif(client.self.cardsValue <= 21 && (client.self.cardsValue > blackjack.self.cardsValue || blackjack.self.cardsValue > 21)) {\n\t\t\tclient.self.result = 'win';\n\t\t\tclient.self.funds += 2 * client.self.bet;\n\t\t} else if(client.self.cardsValue <= 21 && (client.self.cardsValue == blackjack.self.cardsValue)) {\n\t\t\tclient.self.result = 'push';\n\t\t\tclient.self.funds += client.self.bet;\n\t\t} else {\n\t\t\tclient.self.result = 'lose';\n\t\t}\n\t});\n\n\tawait new Promise(resolve => setTimeout(resolve, 5000)); // Wait for 5 seconds before moving to next game\n\tclients.forEach(client => {\n\t\t// Reset client state\n\t\tdelete client.self.result;\n\t\tdelete client.self.cards;\n\t\tdelete client.self.cardsValue;\n\t\tclient.self.bet.enable();\n\t\tblackjack.removeClient(client);\n\t\twaitingRoom.addClient(client);\n\t});"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "6", "event": "AllReady", "arguments": ["clients"] },
            localId: "11",
            code: "\tclients.forEach(client => {\n\t\twaitingRoom.removeClient(client);\n\t\tblackjack.addClient(client);\n\t});"
        },
        {
            nodeType: "event",
            nodeSettings: { "parentId": "6", "event": "ClientJoin" },
            localId: "12",
            code: "\tclient.self.funds = 1000;\n\n\t// Ensure the bet can only be a positive integer\n\tclient.self.bet = 1;\n\tclient.self.bet.int().min(1);"
        },
    ],
    flow: {
        "0": ["1", "5", "7"],
        "5": ["3", "4"],
        "8": ["1", "2", "7"],
        "9": ["2", "7"],
        "10": ["7"],
        "11": ["6", "7"],
        "12": ["6"]
    }
}; */

export function GenerateTemplate(workspaceId: number, template: Template): {
    backend: {
        nodes: WorkspaceNode[],
        codes: { [key: string]: string },
    }, 
    frontend: TemplateSpace[]
} {
    const templateData = Templates[template];
    const templateFrontend = templateData.frontend;
    const templateNodes = templateData.backend.nodes;
    
    const nodes: WorkspaceNode[] = [];
    const localIdToNode: { [key: string]: WorkspaceNode } = {};

    const uuidToCode: { [key: string]: string } = {};

    for(const templateNode of templateNodes) {
        const id = crypto.randomUUID();

        const node = {
            nodeId: id,
            nodeType: templateNode.nodeType,
            nodeName: templateNode.nodeName,
            createdAt: new Date(),
            updatedAt: new Date(),
            workspaceId,
            node: {}
        };

        if(templateNode.nodeType == "interactive") {
            const templateInteractive = templateNode as WorkspaceInteractive;

            const methods: { [key: string]: string } = {};
            for(const method in templateInteractive.methods) {
                const methodName = method as keyof typeof templateInteractive.methods;
                const uuid = crypto.randomUUID();
                uuidToCode[uuid] = templateInteractive.methods[methodName];
                methods[methodName] = uuid;
            }

            node.node = {
                states: templateInteractive.states,
                methods
            };
        } else if(templateNode.nodeType == "trigger") {
            const templateTrigger = templateNode as WorkspaceTrigger;

            uuidToCode[node.nodeId] = templateTrigger.code;

            node.node = {
                condition: templateTrigger.condition,
                code: node.nodeId
            }
        } else if(templateNode.nodeType == "function") {
            const templateFunction = templateNode as WorkspaceFunction;

            uuidToCode[node.nodeId] = templateFunction.code;
            node.node = { code: node.nodeId, parameters: templateFunction.parameters, returnType: templateFunction.returnType };
        }

        nodes.push(node as WorkspaceNode);
        localIdToNode[templateNode.localId] = node as WorkspaceNode;
    }

    
    const recurseTriggerId = (condition: WorkspaceTriggerCondition) => {
        condition.uuid = localIdToNode[condition.uuid]?.nodeId ?? condition.uuid;
        if(condition.and) recurseTriggerId(condition.and);
        if(condition.or) recurseTriggerId(condition.or);
    }

    // Update references to local ids to node ids
    for(const node of nodes) {
        if(node.nodeType == "trigger") {
            recurseTriggerId((node.node as WorkspaceTrigger).condition);
        }
    }

    return { backend: { nodes, codes: uuidToCode }, frontend: templateFrontend };
}

export const Templates = {
    basic: BasicTemplate,
};

export type Template = keyof typeof Templates;