import type { Merge, WorkspaceNode } from "~/server/db/schema";
import crypto from "crypto";
import type { WorkspaceTriggerCondition, WorkspaceTrigger, WorkspaceInteractive, WorkspaceFunction, WorkspaceSpace, WorkspaceClient, WorkspaceSignal } from "./types";

type TemplateNode = Merge<(WorkspaceTrigger | WorkspaceInteractive | WorkspaceFunction | WorkspaceSpace | WorkspaceClient | WorkspaceSignal) & {
    localId: string,
    nodeType: "trigger" | "interactive" | "function" | "space" | "client" | "signal",
    nodeName: string,
    settings?: Record<string, unknown>;
}>[];

const BasicTemplate: TemplateNode = [
    {
        nodeType: "client",
        nodeName: "Client",
        join: {
            uuid: "shared.direction = 0;\nshared.x = Math.round(Math.random() * 600);\nshared.y = Math.round(Math.random() * 600);\nshared.x.min(0).max(600).addPublic(multyx.all);\nshared.y.min(0).max(600).addPublic(multyx.all);\ncontroller.listenTo(Multyx.Input.MouseMove);",
            references: [],
            language: "ts",
            async: false
        },
        leave: {
            uuid: "// Code to run when client leaves",
            references: [],
            language: "ts",
            async: false
        },
        update: {
            uuid: "// Code to run when client updates",
            references: [],
            language: "ts",
            async: false
        },
        controller: ["mousemove"],
        schema: "interface ClientSchema {\n\tself: {\n\t\t// Define the schema for Client.self\n\t};\n}",
        localId: "client"
    },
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
        code: {
            uuid: "for(const client of clients) {\n\tclient.shared.direction = Math.atan2(client.controller.mouse.y - client.shared.y, client.controller.mouse.x - client.shared.x);\n\tclient.shared.x += Math.cos(client.shared.direction) * 100 * multyx.deltaTime;\n\tclient.shared.y += Math.sin(client.shared.direction) * 100 * multyx.deltaTime;\n}",
            references: [],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        localId: "1"
    },
    {
        nodeType: "interactive",
        nodeName: "Game Chat",
        states: {
            "ready": {
                uuid: "return clients.all(client => client.self.ready);",
                references: [],
                language: "ts",
                async: false,
            },
            "paused": {
                uuid: "return current.paused;",
                references: [],
                language: "ts",
                async: false,
            },
            "active": {
                uuid: "return !current.paused;",
                references: [],
                language: "ts",
                async: false,
            }
        },
        events: {
            initialize: {
                uuid: "// lmao there is no code here\n// this is just a test trigger that lowk does nothing",
                references: [],
                language: "ts",
                async: false,
            },
            join: {
                uuid: "self.chat.push({ message: client.uuid + 'joined the game', type: 'join' });",
                references: [],
                language: "ts",
                async: false,
            },
            leave: {
                uuid: "self.chat.push({ message: client.uuid + 'left the game', type: 'leave' });",
                references: [],
                language: "ts",
                async: false,
            },
            update: {
                uuid: "self.chat.slice(-100);",
                references: [],
                language: "ts",
                async: false,
            }
        },
        settings: {},
        localId: "2"
    },
    {
        nodeType: "interactive",
        nodeName: "Waiting Room",
        states: {
            "paused": {
                uuid: "return current.paused;",
                references: [],
                language: "ts",
                async: false,
            },
            "active": {
                uuid: "return !current.paused;",
                references: [],
                language: "ts",
                async: false,
            },
            "ready": {
                uuid: "return clients.all(client => client.self.ready);",
                references: [],
                language: "ts",
                async: false,
            }
        },
        events: {
            initialize: {
                uuid: "// lmao there is no code here\n// this is just a test trigger that lowk does nothing",
                references: [],
                language: "ts",
                async: false,
            },
            join: {
                uuid: "// Handle client joining",
                references: [],
                language: "ts",
                async: false,
            },
            leave: {
                uuid: "// Handle client leaving",
                references: [],
                language: "ts",
                async: false,
            },
            update: {
                uuid: "// Handle updates",
                references: [],
                language: "ts",
                async: false,
            }
        },
        settings: {},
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
        code: {
            uuid: "// lmao there is no code here\n// this is just a test trigger that lowk does nothing",
            references: [],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        localId: "3"
    },
    {
        nodeType: "function",
        nodeName: "Addition",
        code: {
            uuid: "return a + b;",
            references: [],
            language: "ts",
            async: false
        },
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
    },
    {
        nodeType: "signal",
        nodeName: "Game Signal",
        typeString: "string",
        localId: "6"
    }
];

const BlackjackTemplate: TemplateNode = [
    {
        nodeType: "client",
        nodeName: "Client",
        join: {
            uuid: "",
            references: [],
            language: "ts",
            async: false
        },
        leave: {
            uuid: "",
            references: [],
            language: "ts",
            async: false
        },
        update: {
            uuid: "",
            references: [],
            language: "ts",
            async: false
        },
        controller: [],
        schema: "interface ClientSchema {\n\tself: {\n\t\t// Define the schema for Client.self\n\t};\n}",
        localId: "client"
    },
    {
        nodeType: "function",
        nodeName: "shuffle",
        code: {
            uuid: "for(let i = 0; i < deck.length; i++) {\n\tconst j = Math.floor(Math.random() * (i + 1));\n\t[deck[i], deck[j]] = [deck[j], deck[i]];\n}",
            references: [],
            language: "ts",
            async: false
        },
        parameters: [
            {
                name: "deck",
                typeString: "any[]"
            }
        ],
        returnType: "",
        localId: "1"
    },
    {
        nodeType: "function",
        nodeName: "handValue",
        code: {
            uuid: "let value = 0, aces = 0;\nfor(const card of hand) {\n\tif(card.number == 'A') { aces++; value += 11; }\n\telse if(card.number == 'J' || card.number == 'Q' || card.number == 'K') value += 10;\n\telse value += parseInt(card.number);\n}\n\nwhile(aces > 0 && value > 21) {\n\tvalue -= 10;\n\taces--;\n}\n\nreturn value;",
            references: [],
            language: "ts",
            async: false
        },
        parameters: [
            {
                name: "hand",
                typeString: "any[]"
            }
        ],
        returnType: "number",
        localId: "2"
    },
    {
        nodeType: "function",
        nodeName: "createDeck",
        code: {
            uuid: "const deck = [];\nfor(const suit of suits) for(const number of numbers) deck.push({ number, suit });\nreturn deck;",
            references: [],
            language: "ts",
            async: false
        },
        parameters: [],
        returnType: "any[]",
        localId: "3"
    },
    {
        nodeType: "interactive",
        nodeName: "Lobby",
        states: {
            "paused": {
                uuid: "return current.paused;",
                references: [],
                language: "ts",
                async: false,
            },
            "active": {
                uuid: "return !current.paused;",
                references: [],
                language: "ts",
                async: false,
            },
            "ready": {
                uuid: "return clients.all(client => client.self.ready);",
                references: [],
                language: "ts",
                async: false,
            }
        },
        events: {
            initialize: {
                uuid: "// Initialize lobby",
                references: [],
                language: "ts",
                async: false,
            },
            join: {
                uuid: "// Handle client joining lobby",
                references: [],
                language: "ts",
                async: false,
            },
            leave: {
                uuid: "// Handle client leaving lobby",
                references: [],
                language: "ts",
                async: false,
            },
            update: {
                uuid: "// Handle lobby updates",
                references: [],
                language: "ts",
                async: false,
            }
        },
        localId: "5"
    },
    {
        nodeType: "trigger",
        nodeName: "Join Lobby",
        code: {
            uuid: "client.self.funds = 1000;\nclient.self.bet = 1;\nclient.self.bet.int().min(1);",
            references: [],
            language: "ts",
            async: false
        },
        condition: {
            positive: true,
            uuid: "5",
            state: "join",
            and: null,
            or: null,
        },
        triggerOn: "change",
        localId: "6"
    },
    {
        nodeType: "trigger",
        nodeName: "All Ready",
        code: {
            uuid: "clients.forEach(client => {\n\tblackjack.addClient(client);\n\tcurrent.removeClient(client);\n});",
            references: ["8"],
            language: "ts",
            async: false
        },
        condition: {
            positive: true,
            uuid: "5",
            state: "ready",
            and: null,
            or: null,
        },
        triggerOn: "change",
        localId: "7"
    },
    {
        nodeType: "interactive",
        nodeName: "Blackjack",
        states: {
            "inactive": {
                uuid: "return !current.active;",
                references: [],
                language: "ts",
                async: false,
            },
            "active": {
                uuid: "return current.active;",
                references: [],
                language: "ts",
                async: false,
            },
            "ready": {
                uuid: "return clients.all(client => client.self.ready);",
                references: [],
                language: "ts",
                async: false,
            }
        },
        events: {
            initialize: {
                uuid: "current.active = false;\ncurrent.self.deck = createDeck();\nshuffle(current.self.deck);",
                references: ["3", "1"],
                language: "ts",
                async: false,
            },
            join: {
                uuid: "// Handle client joining blackjack game",
                references: [],
                language: "ts",
                async: false,
            },
            leave: {
                uuid: "// Handle client leaving blackjack game",
                references: [],
                language: "ts",
                async: false,
            },
            update: {
                uuid: "// Handle blackjack game updates",
                references: [],
                language: "ts",
                async: false,
            }
        },
        localId: "8"
    },
    {
        nodeType: "trigger",
        nodeName: "GameStart",
        code: {
            uuid: "// Shuffle deck if low on cards\nif(deck.length < 26) shuffle(deck);\n\n// Deal cards to the dealer\ncards = [deck.pop(), deck.pop()]; // Deal two cards to the dealer\ncards[1].unrelay(); // Hide the second card from the clients\ncardsValue = handValue(cards); // Calculate the value of the first card\n\n// Deal cards to the clients\nfor(const client of clients) {\n\tclient.self.funds -= client.self.bet;\n\tclient.self.cards = [deck.pop(), deck.pop()]; // Deal two cards to the client\n\tclient.self.cardsValue = handValue(client.self.cards); // Calculate the value of the cards\n\tclient.self.cards.disable(); // Disable the cards from being changed\n\tclient.self.cardsValue.disable(); // Disable the value from being changed\n\tclient.self.bet.disable(); // Disable the bet from being changed\n\tclient.self.cards.addPublic(team); // Let all clients on team see the cards\n\tclient.self.cardsValue.addPublic(team); // Let all clients on team see the value\n\tclient.self.bet.addPublic(team); // Let all clients on team see the bet\n}",
            references: ["3", "1", "2"],
            language: "ts",
            async: false
        },
        condition: {
            positive: true,
            uuid: "8",
            state: "gameStart",
            and: null,
            or: null,
        },
        triggerOn: "change",
        localId: "9"
    },
    {
        nodeType: "trigger",
        nodeName: "TurnStart",
        code: {
            uuid: "// Wait for the client to send an action\nconst data = await client.self.await('action'); // Wait for the client to send an action\n\n// Delete the action from the client\ndelete client.self.action;\n\n// If the client hits, deal a card to the client\nif(data == 'hit') {\n\tclient.self.cards.push(deck.pop()); // Deal a card to the client\n\tclient.self.cardsValue = handValue(client.self.cards); // Calculate the value of the cards\n\n\t// If the client has busted, set the result to lose and move to the next turn\n\tif(client.self.cardsValue > 21) {\n\t\tclient.self.result = 'lose';\n\t\treturn nextTurn();\n\t}\n}\n\n// If the client doubles, double the bet\nif(data == 'double') {\n\tclient.self.funds -= client.self.bet;\n\tclient.self.bet *= 2;\n}\n\n// If the client hits, repeat the turn\nif(data == 'hit') return repeatTurn();\n\n// Move to the next turn\nreturn nextTurn();",
            references: ["3", "1", "2"],
            language: "ts",
            async: false
        },
        condition: {
            positive: true,
            uuid: "8",
            state: "turnStart",
            and: null,
            or: null,
        },
        triggerOn: "change",
        localId: "10"
    },
    {
        nodeType: "trigger",
        nodeName: "GameEnd",
        code: {
            uuid: "clients.forEach(client => {\n\tclient.self.result = 'lose';\n\tclient.self.funds -= client.self.bet;\n\tclient.self.bet = 1;\n\tclient.self.bet.int().min(1);\n\tcurrent.removeClient(client);\n\tlobby.addClient(client);\n});",
            references: ["5"],
            language: "ts",
            async: false
        },
        condition: {
            positive: true,
            uuid: "8",
            state: "gameEnd",
            and: null,
            or: null,
        },
        triggerOn: "change",
        localId: "11"
    },
    {
        nodeType: "space",
        nodeName: "Blackjack Table",
        code: {
            uuid: "// add code here at some point lmao",
            references: [],
            language: "js",
            async: false
        },
        html: {
            uuid: "<div>\n\t<h1>This is the HTML for my blackjack table space!</h1>\n</div>",
            references: [],
            language: "html",
            async: false
        },
        css: {
            uuid: "h1 { color: blue; }",
            references: [],
            language: "css",
            async: false
        },
        localId: "12"
    },
    {
        nodeType: "space",
        nodeName: "Waiting Room",
        code: {
            uuid: "// add code here at some point lmao",
            references: [],
            language: "js",
            async: false
        },
        html: {
            uuid: "<div>\n\t<h1>This is the HTML for my waiting room space!</h1>\n</div>",
            references: [],
            language: "html",
            async: false
        },
        css: {
            uuid: "h1 { color: red; }",
            references: [],
            language: "css",
            async: false
        },
        localId: "13"
    }
];

export function GenerateTemplate(workspaceId: number, template: Template): {
    nodes: WorkspaceNode[],
    codes: Record<string, string>,
} {
    const templateNodes = Templates[template];
    
    const nodes: WorkspaceNode[] = [];
    const localIdToNode: Record<string, WorkspaceNode> = {};

    const uuidToCode: Record<string, string> = {};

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

            const states: Record<string, { uuid: string, references: string[] }> = {};
            for(const stateName in templateInteractive.states) {
                // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
                const stateCode = templateInteractive.states[stateName as keyof typeof templateInteractive.states] ?? templateInteractive.states[Object.keys(templateInteractive.states)[0]!]!;
                const uuid = crypto.randomUUID();
                uuidToCode[uuid] = stateCode.uuid;
                states[stateName] = { ...stateCode, uuid };
            }

            const events: Record<string, { uuid: string, references: string[] }> = {};
            for(const eventName in templateInteractive.events) {
                const eventCode = templateInteractive.events[eventName as keyof typeof templateInteractive.events];
                const uuid = crypto.randomUUID();
                uuidToCode[uuid] = eventCode.uuid;
                events[eventName] = { ...eventCode, uuid };
            }

            node.node = {
                events,
                states,
                schema: templateInteractive.schema
            };
        } else if(templateNode.nodeType == "trigger") {
            const templateTrigger = templateNode as WorkspaceTrigger;

            uuidToCode[node.nodeId] = templateTrigger.code.uuid;

            node.node = {
                condition: templateTrigger.condition,
                code: { ...templateTrigger.code, uuid: node.nodeId },
                triggerOn: "change"
            }
        } else if(templateNode.nodeType == "function") {
            const templateFunction = templateNode as WorkspaceFunction;

            uuidToCode[node.nodeId] = templateFunction.code.uuid;
            node.node = {
                code: { ...templateFunction.code, uuid: node.nodeId }, 
                parameters: templateFunction.parameters,
                returnType: templateFunction.returnType
            };
        } else if(templateNode.nodeType == "space") {
            const templateSpace = templateNode as WorkspaceSpace;

            const htmlUuid = crypto.randomUUID();
            const cssUuid = crypto.randomUUID();
            uuidToCode[htmlUuid] = templateSpace.html.uuid;
            uuidToCode[cssUuid] = templateSpace.css.uuid;

            uuidToCode[node.nodeId] = templateSpace.code.uuid;
            node.node = { 
                code: { ...templateSpace.code, uuid: node.nodeId }, 
                html: { ...templateSpace.html, uuid: htmlUuid }, 
                css: { ...templateSpace.css, uuid: cssUuid } 
            };
        } else if(templateNode.nodeType == "client") {
            const templateClient = templateNode as WorkspaceClient;

            const joinUuid = crypto.randomUUID();
            const leaveUuid = crypto.randomUUID();
            const updateUuid = crypto.randomUUID();
            uuidToCode[joinUuid] = templateClient.join.uuid;
            uuidToCode[leaveUuid] = templateClient.leave.uuid;
            uuidToCode[updateUuid] = templateClient.update.uuid;

            node.node = { 
                join: { ...templateClient.join, uuid: joinUuid }, 
                leave: { ...templateClient.leave, uuid: leaveUuid },
                update: { ...templateClient.update, uuid: updateUuid },
                controller: templateClient.controller,
                schema: templateClient.schema
            };
        } else if(templateNode.nodeType == "signal") {
            const templateSignal = templateNode as WorkspaceSignal;
            node.node = {
                typeString: templateSignal.typeString
            };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-assignment
        nodes.push(node as any);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
        localIdToNode[templateNode.localId] = node as any;
    }

    
    const recurseTriggerId = (condition: WorkspaceTriggerCondition) => {
        condition.uuid = localIdToNode[condition.uuid]?.nodeId ?? condition.uuid;
        if(condition.and) recurseTriggerId(condition.and);
        if(condition.or) recurseTriggerId(condition.or);
    }

    // Update references to local ids to node ids
    for(const node of nodes) {
        if(node.nodeType == "trigger") {
            const trigger = node.node as WorkspaceTrigger;
            recurseTriggerId(trigger.condition);
        } else if(node.nodeType == "interactive") {
            const interactiveNode = node.node as WorkspaceInteractive;
            for(const eventName in interactiveNode.events) {
                const eventCodeUuid = interactiveNode.events[eventName as keyof typeof interactiveNode.events];
                if (typeof eventCodeUuid === 'string') {
                    (interactiveNode.events as Record<string, unknown>)[eventName] = localIdToNode[eventCodeUuid]?.nodeId ?? eventCodeUuid;
                }
            }
        } else if(node.nodeType == "function") {
            const functionNode = node.node as WorkspaceFunction;
            functionNode.code.references = functionNode.code.references.map(reference => localIdToNode[reference]?.nodeId ?? reference);
        } else if(node.nodeType == "space") {
            const spaceNode = node.node as WorkspaceSpace;
            spaceNode.code.references = spaceNode.code.references.map(reference => localIdToNode[reference]?.nodeId ?? reference);
        }
    }

    return { nodes, codes: uuidToCode };
}

export const Templates = {
    basic: BasicTemplate,
    blackjack: BlackjackTemplate,
};

export type Template = keyof typeof Templates;