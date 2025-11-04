import type { Merge, WorkspaceNode } from "~/server/db/schema";
import crypto from "crypto";
import type { 
    WorkspaceTriggerCondition, 
    WorkspaceTrigger, 
    WorkspaceTeam, 
    WorkspaceState, 
    WorkspaceFunction, 
    WorkspaceDisplay, 
    WorkspaceClient, 
    WorkspaceSignal,
    WorkspaceRace,
    WorkspaceSwitch,
    WorkspaceCall,
    WorkspaceReceiver,
    WorkspaceScript,
    WorkspaceLoop,
    WorkspaceIf,
    WorkspaceDirector,
    WorkspaceAction,
    WorkspaceRandom,
    WorkspaceRaceCase,
    WorkspaceSwitchCase
} from "./types";

// WorkspaceGroup type definition (not exported from types.ts)
type WorkspaceGroup = {
    description?: string;
    title?: string;
    references: (symbol | string)[];
};

// Template-specific types that allow symbols and extra fields
type TemplateTriggerCondition = {
    positive: boolean;
    uuid: symbol | string;
    state: string;
    and: TemplateTriggerCondition | null;
    or: TemplateTriggerCondition | null;
};

type TemplateCode = Omit<import("./types").WorkspaceCode, 'uuid' | 'references'> & {
    uuid: string; // Code content
    references: (symbol | string)[];
};

type TemplateTeam = Omit<WorkspaceTeam, 'events'> & {
    events?: {
        initialize?: TemplateCode;
        join?: TemplateCode;
        leave?: TemplateCode;
        update?: TemplateCode;
    };
};

type TemplateState = Omit<WorkspaceState, 'code'> & {
    code: TemplateCode;
};

type TemplateFunction = Omit<WorkspaceFunction, 'code'> & {
    code: TemplateCode;
};

type TemplateDisplay = Omit<WorkspaceDisplay, 'code' | 'html' | 'css'> & {
    code: TemplateCode;
    html: TemplateCode;
    css: TemplateCode;
};

type TemplateClient = Omit<WorkspaceClient, 'join' | 'leave' | 'update'> & {
    join: TemplateCode;
    leave: TemplateCode;
    update: TemplateCode;
};

type TemplateSignal = WorkspaceSignal;

// Workflow node template types
type TemplateRace = Omit<WorkspaceRace, 'cases'> & {
    cases: (symbol | string)[];
};

type TemplateSwitch = Omit<WorkspaceSwitch, 'cases'> & {
    cases: (symbol | string)[];
};

type TemplateCall = Omit<WorkspaceCall, 'functionUuid'> & {
    functionUuid: symbol | string;
};

type TemplateReceiver = Omit<WorkspaceReceiver, 'workflowNodes'> & {
    workflowNodes: (symbol | string)[];
};

type TemplateScript = Omit<WorkspaceScript, 'code'> & {
    code: TemplateCode;
};

type TemplateLoop = Omit<WorkspaceLoop, 'body' | 'then'> & {
    body?: symbol | string;
    then?: symbol | string;
};

type TemplateIf = Omit<WorkspaceIf, 'then'> & {
    then?: symbol | string;
};

type TemplateDirector = Omit<WorkspaceDirector, 'displayId'> & {
    displayId: symbol | string;
};

type TemplateAction = Omit<WorkspaceAction, 'action'> & {
    action: Omit<WorkspaceAction['action'], 'basisNode'> & {
        basisNode: symbol | string;
    };
};

type TemplateRandom = Omit<WorkspaceRandom, 'cases'> & {
    cases: (symbol | string)[];
};

type TemplateRaceCase = Omit<WorkspaceRaceCase, 'parentRaceId' | 'functionUuid' | 'then'> & {
    parentRaceId: symbol | string;
    functionUuid: symbol | string;
    then?: symbol | string;
};

type TemplateSwitchCase = Omit<WorkspaceSwitchCase, 'parentSwitchId' | 'then'> & {
    parentSwitchId: symbol | string;
    then?: symbol | string;
};

type TemplateTrigger = Omit<WorkspaceTrigger, 'condition' | 'then' | 'workflowNodes'> & {
    condition: TemplateTriggerCondition;
    code: TemplateCode;
    then?: symbol | string;
    workflowNodes?: (symbol | string)[];
};

type TemplateNodeBase = {
    localId: symbol;
    nodeType: "trigger" | "team" | "state" | "function" | "display" | "client" | "signal" | "group" | "race" | "switch" | "call" | "receiver" | "script" | "loop" | "if" | "director" | "action" | "random" | "raceCase" | "switchCase";
    nodeName: string;
    settings?: Record<string, unknown>;
};

type TemplateNode = (
    TemplateTrigger | 
    TemplateTeam | 
    TemplateState | 
    TemplateFunction | 
    TemplateDisplay | 
    TemplateClient | 
    TemplateSignal | 
    WorkspaceGroup |
    TemplateRace |
    TemplateSwitch |
    TemplateCall |
    TemplateReceiver |
    TemplateScript |
    TemplateLoop |
    TemplateIf |
    TemplateDirector |
    TemplateAction |
    TemplateRandom |
    TemplateRaceCase |
    TemplateSwitchCase
) & TemplateNodeBase;

// Symbol used to mark code content that should be stored separately
export const CODE_SYMBOL = Symbol("CODE_CONTENT");

// Helper function to create a symbol for a node ID
function nodeId(name: string): symbol {
    return Symbol(`node:${name}`);
}

// Create symbols for node references
const CLIENT_NODE = nodeId("client");
const NODE_1 = nodeId("1");
const NODE_2 = nodeId("2");
const NODE_2A = nodeId("2a");
const NODE_2B = nodeId("2b");
const NODE_2C = nodeId("2c");
const NODE_3 = nodeId("3");
const NODE_4 = nodeId("4");
const NODE_5 = nodeId("5");
const NODE_6 = nodeId("6");
const NODE_7 = nodeId("7");
const NODE_8 = nodeId("8");
const NODE_9 = nodeId("9");
const NODE_10 = nodeId("10");
const NODE_11 = nodeId("11");
const NODE_12 = nodeId("12");
const NODE_13 = nodeId("13");
const NODE_14 = nodeId("14");
const NODE_15 = nodeId("15");
const NODE_16 = nodeId("16");
const NODE_17 = nodeId("17");
const NODE_18 = nodeId("18");
const NODE_19 = nodeId("19");
const NODE_20 = nodeId("20");
const NODE_21 = nodeId("21");
const NODE_22 = nodeId("22");
const NODE_23 = nodeId("23");
const NODE_24 = nodeId("24");
const NODE_25 = nodeId("25");
const NODE_26 = nodeId("26");
const NODE_27 = nodeId("27");
const NODE_28 = nodeId("28");
const NODE_29 = nodeId("29");
const NODE_30 = nodeId("30");
const NODE_31 = nodeId("31");
const NODE_32 = nodeId("32");
const NODE_33 = nodeId("33");
const NODE_34 = nodeId("34");
const NODE_35 = nodeId("35");
const NODE_36 = nodeId("36");

const BasicTemplate: TemplateNode[] = [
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
        schema: "interface ClientSchema {\n\tself: {\n\t\tx: number;\n\t\ty: number;\n\t\tdirection: number;\n\t};\n}",
        localId: CLIENT_NODE
    },
    {
        nodeType: "team",
        nodeName: "Game",
        schema: "interface GameSchema {\n\tself: {\n\t\t// Define the schema for Game.self\n\t};\n}",
        localId: NODE_2
    },
    {
        nodeType: "state",
        nodeName: "Ready",
        code: {
            uuid: "return clients.all(client => client.self.ready);",
            references: [],
            language: "ts",
            async: false
        },
        perClient: false,
        localId: NODE_2A
    },
    {
        nodeType: "state",
        nodeName: "Active",
        code: {
            uuid: "return !current.paused;",
            references: [],
            language: "ts",
            async: false
        },
        perClient: false,
        localId: NODE_2C
    },
    {
        nodeType: "function",
        nodeName: "CalculateDistance",
        code: {
            uuid: "return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));",
            references: [],
            language: "ts",
            async: false
        },
        parameters: [
            { name: "x1", typeString: "number" },
            { name: "y1", typeString: "number" },
            { name: "x2", typeString: "number" },
            { name: "y2", typeString: "number" }
        ],
        returnType: "number",
        localId: NODE_5
    },
    {
        nodeType: "display",
        nodeName: "Game Display",
        code: {
            uuid: "// Display code",
            references: [],
            language: "js",
            async: false
        },
        html: {
            uuid: "<div id=\"game-container\"></div>",
            references: [],
            language: "html",
            async: false
        },
        css: {
            uuid: "#game-container { width: 100%; height: 100%; }",
            references: [],
            language: "css",
            async: false
        },
        localId: NODE_12
    },
    {
        nodeType: "signal",
        nodeName: "GameSignal",
        typeString: "string",
        localId: NODE_6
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
        triggerOn: "frame",
        workflowNodes: [NODE_14],
        localId: NODE_1
    },
    {
        nodeType: "script",
        nodeName: "Update Positions",
        code: {
            uuid: "// Update player positions based on movement\nfor(const client of clients) {\n\tif(client.shared.x < 0) client.shared.x = 0;\n\tif(client.shared.x > 600) client.shared.x = 600;\n\tif(client.shared.y < 0) client.shared.y = 0;\n\tif(client.shared.y > 600) client.shared.y = 600;\n}",
            references: [],
            language: "ts",
            async: false
        },
        context: {
            name: "context",
            type: "any"
        },
        then: NODE_15,
        localId: NODE_14
    },
    {
        nodeType: "call",
        nodeName: "Calculate Distances",
        functionUuid: NODE_5,
        arguments: [
            { name: "x1", value: "0" },
            { name: "y1", value: "0" },
            { name: "x2", value: "client.shared.x" },
            { name: "y2", value: "client.shared.y" }
        ],
        context: {
            name: "distance",
            type: "number"
        },
        then: NODE_16,
        localId: NODE_15
    },
    {
        nodeType: "if",
        nodeName: "Check Distance",
        expression: "distance > 100",
        then: NODE_17,
        localId: NODE_16
    },
    {
        nodeType: "action",
        nodeName: "Emit Signal",
        action: {
            basisType: "signal",
            basisNode: NODE_6,
            actionType: "emit",
            arguments: [
                { name: "value", value: "\"player_moved\"" }
            ]
        },
        localId: NODE_17
    },
    {
        nodeType: "trigger",
        nodeName: "Client Join",
        condition: {
            positive: true,
            uuid: CLIENT_NODE,
            state: "join",
            and: null,
            or: null,
        },
        code: {
            uuid: "client.self.ready = false;",
            references: [],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        workflowNodes: [NODE_18],
        localId: NODE_3
    },
    {
        nodeType: "director",
        nodeName: "Set Display",
        displayId: NODE_12,
        then: NODE_19,
        localId: NODE_18
    },
    {
        nodeType: "receiver",
        nodeName: "Receive Signal",
        context: {
            name: "signalData",
            type: "string"
        },
        workflowNodes: [NODE_20],
        localId: NODE_19
    },
    {
        nodeType: "loop",
        nodeName: "Process Clients",
        iterableExpression: "clients",
        context: {
            name: "client",
            type: "any"
        },
        body: NODE_21,
        then: NODE_22,
        localId: NODE_20
    },
    {
        nodeType: "script",
        nodeName: "Process Client",
        code: {
            uuid: "// Process each client\nclient.self.processed = true;",
            references: [],
            language: "ts",
            async: false
        },
        context: {
            name: "result",
            type: "any"
        },
        localId: NODE_21
    },
    {
        nodeType: "switch",
        nodeName: "Switch Signal",
        expression: "signalData",
        cases: [NODE_23, NODE_24],
        localId: NODE_22
    },
    {
        nodeType: "switchCase",
        nodeName: "Case 'start'",
        parentSwitchId: NODE_22,
        caseValue: "'start'",
        isDefault: false,
        then: NODE_25,
        localId: NODE_23
    },
    {
        nodeType: "switchCase",
        nodeName: "Default Case",
        parentSwitchId: NODE_22,
        isDefault: true,
        localId: NODE_24
    },
    {
        nodeType: "random",
        nodeName: "Random Choice",
        weight: [0.5, 0.3, 0.2],
        cases: [NODE_7, NODE_8, NODE_9],
        localId: NODE_25
    },
    {
        nodeType: "race",
        nodeName: "Race Condition",
        context: {
            name: "result",
            type: "any"
        },
        cases: [NODE_10, NODE_11],
        localId: NODE_4
    },
    {
        nodeType: "raceCase",
        nodeName: "First Response",
        parentRaceId: NODE_4,
        functionUuid: NODE_5,
        isDefault: false,
        then: NODE_13,
        localId: NODE_10
    },
    {
        nodeType: "raceCase",
        nodeName: "Timeout",
        parentRaceId: NODE_4,
        functionUuid: NODE_5,
        isDefault: true,
        localId: NODE_11
    },
    {
        nodeType: "script",
        nodeName: "Final Script",
        code: {
            uuid: "// Final processing",
            references: [],
            language: "ts",
            async: false
        },
        context: {
            name: "final",
            type: "any"
        },
        localId: NODE_13
    },
    {
        nodeType: "random",
        nodeName: "Random Path 1",
        weight: [1],
        cases: [],
        localId: NODE_7
    },
    {
        nodeType: "random",
        nodeName: "Random Path 2",
        weight: [1],
        cases: [],
        localId: NODE_8
    },
    {
        nodeType: "random",
        nodeName: "Random Path 3",
        weight: [1],
        cases: [],
        localId: NODE_9
    }
];

const BlackjackTemplate: TemplateNode[] = [
    {
        nodeType: "client",
        nodeName: "Client",
        join: {
            uuid: "client.self.funds = 1000;\nclient.self.bet = 1;\nclient.self.ready = false;",
            references: [],
            language: "ts",
            async: false
        },
        leave: {
            uuid: "// Handle client leaving",
            references: [],
            language: "ts",
            async: false
        },
        update: {
            uuid: "// Handle client updates",
            references: [],
            language: "ts",
            async: false
        },
        controller: [],
        schema: "interface ClientSchema {\n\tself: {\n\t\tfunds: number;\n\t\tbet: number;\n\t\tready: boolean;\n\t\tcards?: any[];\n\t\tcardsValue?: number;\n\t\tresult?: string;\n\t\taction?: string;\n\t};\n}",
        localId: CLIENT_NODE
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
        localId: NODE_1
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
        localId: NODE_2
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
        localId: NODE_3
    },
    {
        nodeType: "team",
        nodeName: "Lobby",
        schema: "interface LobbySchema {\n\tself: {\n\t\t// Lobby state\n\t};\n}",
        localId: NODE_5
    },
    {
        nodeType: "team",
        nodeName: "Blackjack",
        schema: "interface BlackjackSchema {\n\tself: {\n\t\tdeck: any[];\n\t\tactive: boolean;\n\t};\n}",
        localId: NODE_8
    },
    {
        nodeType: "state",
        nodeName: "Ready",
        code: {
            uuid: "return clients.all(client => client.self.ready);",
            references: [],
            language: "ts",
            async: false
        },
        perClient: false,
        localId: NODE_2A
    },
    {
        nodeType: "trigger",
        nodeName: "Join Lobby",
        condition: {
            positive: true,
            uuid: NODE_5,
            state: "join",
            and: null,
            or: null,
        },
        code: {
            uuid: "client.self.bet.int().min(1);",
            references: [],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        workflowNodes: [NODE_14],
        localId: NODE_6
    },
    {
        nodeType: "call",
        nodeName: "Initialize Bet",
        functionUuid: NODE_13,
        arguments: [],
        context: {
            name: "result",
            type: "any"
        },
        then: NODE_15,
        localId: NODE_14
    },
    {
        nodeType: "if",
        nodeName: "Check Funds",
        expression: "client.self.funds >= client.self.bet",
        then: NODE_16,
        localId: NODE_15
    },
    {
        nodeType: "action",
        nodeName: "Set Ready",
        action: {
            basisType: "team",
            basisNode: NODE_5,
            actionType: "setReady",
            arguments: [
                { name: "client", value: "client" }
            ]
        },
        localId: NODE_16
    },
    {
        nodeType: "trigger",
        nodeName: "All Ready",
        condition: {
            positive: true,
            uuid: NODE_5,
            state: "ready",
            and: null,
            or: null,
        },
        code: {
            uuid: "clients.forEach(client => {\n\tblackjack.addClient(client);\n\tcurrent.removeClient(client);\n});",
            references: [NODE_8],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        workflowNodes: [NODE_17],
        localId: NODE_7
    },
    {
        nodeType: "script",
        nodeName: "Move to Game",
        code: {
            uuid: "// Move clients to blackjack team",
            references: [],
            language: "ts",
            async: false
        },
        context: {
            name: "result",
            type: "any"
        },
        then: NODE_18,
        localId: NODE_17
    },
    {
        nodeType: "call",
        nodeName: "Create Deck",
        functionUuid: NODE_3,
        arguments: [],
        context: {
            name: "deck",
            type: "any[]"
        },
        then: NODE_19,
        localId: NODE_18
    },
    {
        nodeType: "call",
        nodeName: "Shuffle Deck",
        functionUuid: NODE_1,
        arguments: [
            { name: "deck", value: "deck" }
        ],
        context: {
            name: "shuffled",
            type: "any[]"
        },
        localId: NODE_19
    },
    {
        nodeType: "trigger",
        nodeName: "GameStart",
        condition: {
            positive: true,
            uuid: NODE_8,
            state: "gameStart",
            and: null,
            or: null,
        },
        code: {
            uuid: "// Initialize game state",
            references: [],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        workflowNodes: [NODE_20],
        localId: NODE_9
    },
    {
        nodeType: "loop",
        nodeName: "Deal Cards",
        iterableExpression: "clients",
        context: {
            name: "client",
            type: "any"
        },
        body: NODE_21,
        then: NODE_22,
        localId: NODE_20
    },
    {
        nodeType: "call",
        nodeName: "Deal Two Cards",
        functionUuid: NODE_12,
        arguments: [
            { name: "client", value: "client" }
        ],
        context: {
            name: "cards",
            type: "any[]"
        },
        then: NODE_23,
        localId: NODE_21
    },
    {
        nodeType: "call",
        nodeName: "Calculate Hand Value",
        functionUuid: NODE_2,
        arguments: [
            { name: "hand", value: "cards" }
        ],
        context: {
            name: "value",
            type: "number"
        },
        localId: NODE_23
    },
    {
        nodeType: "switch",
        nodeName: "Check Hand Value",
        expression: "value",
        cases: [NODE_24, NODE_25],
        localId: NODE_22
    },
    {
        nodeType: "switchCase",
        nodeName: "Case 21",
        parentSwitchId: NODE_22,
        caseValue: "21",
        isDefault: false,
        then: NODE_11,
        localId: NODE_24
    },
    {
        nodeType: "switchCase",
        nodeName: "Default",
        parentSwitchId: NODE_22,
        isDefault: true,
        localId: NODE_25
    },
    {
        nodeType: "trigger",
        nodeName: "TurnStart",
        condition: {
            positive: true,
            uuid: NODE_8,
            state: "turnStart",
            and: null,
            or: null,
        },
        code: {
            uuid: "// Wait for player action",
            references: [],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        workflowNodes: [NODE_4],
        localId: NODE_10
    },
    {
        nodeType: "race",
        nodeName: "Wait for Action",
        context: {
            name: "action",
            type: "string"
        },
        cases: [NODE_10, NODE_11],
        localId: NODE_4
    },
    {
        nodeType: "raceCase",
        nodeName: "Action Received",
        parentRaceId: NODE_4,
        functionUuid: NODE_12,
        isDefault: false,
        then: NODE_26,
        localId: NODE_10
    },
    {
        nodeType: "raceCase",
        nodeName: "Timeout",
        parentRaceId: NODE_4,
        functionUuid: NODE_12,
        isDefault: true,
        localId: NODE_11
    },
    {
        nodeType: "switch",
        nodeName: "Handle Action",
        expression: "action",
        cases: [NODE_27, NODE_28, NODE_29],
        localId: NODE_26
    },
    {
        nodeType: "switchCase",
        nodeName: "Case 'hit'",
        parentSwitchId: NODE_26,
        caseValue: "'hit'",
        isDefault: false,
        then: NODE_30,
        localId: NODE_27
    },
    {
        nodeType: "switchCase",
        nodeName: "Case 'stand'",
        parentSwitchId: NODE_26,
        caseValue: "'stand'",
        isDefault: false,
        localId: NODE_28
    },
    {
        nodeType: "switchCase",
        nodeName: "Default",
        parentSwitchId: NODE_26,
        isDefault: true,
        localId: NODE_29
    },
    {
        nodeType: "call",
        nodeName: "Add Card",
        functionUuid: NODE_12,
        arguments: [
            { name: "client", value: "client" }
        ],
        context: {
            name: "newCards",
            type: "any[]"
        },
        then: NODE_31,
        localId: NODE_30
    },
    {
        nodeType: "call",
        nodeName: "Calculate New Value",
        functionUuid: NODE_2,
        arguments: [
            { name: "hand", value: "newCards" }
        ],
        context: {
            name: "newValue",
            type: "number"
        },
        then: NODE_32,
        localId: NODE_31
    },
    {
        nodeType: "if",
        nodeName: "Check Bust",
        expression: "newValue > 21",
        then: NODE_33,
        localId: NODE_32
    },
    {
        nodeType: "script",
        nodeName: "Set Lose",
        code: {
            uuid: "client.self.result = 'lose';",
            references: [],
            language: "ts",
            async: false
        },
        context: {
            name: "result",
            type: "any"
        },
        localId: NODE_33
    },
    {
        nodeType: "trigger",
        nodeName: "GameEnd",
        condition: {
            positive: true,
            uuid: NODE_8,
            state: "gameEnd",
            and: null,
            or: null,
        },
        code: {
            uuid: "clients.forEach(client => {\n\tif(!client.self.result) client.self.result = 'lose';\n\tclient.self.funds -= client.self.bet;\n\tclient.self.bet = 1;\n\tclient.self.bet.int().min(1);\n\tcurrent.removeClient(client);\n\tlobby.addClient(client);\n});",
            references: [NODE_5],
            language: "ts",
            async: false
        },
        triggerOn: "change",
        workflowNodes: [NODE_34],
        localId: NODE_11
    },
    {
        nodeType: "director",
        nodeName: "Set Display",
        displayId: NODE_36,
        then: NODE_35,
        localId: NODE_34
    },
    {
        nodeType: "random",
        nodeName: "Random End",
        weight: [0.7, 0.3],
        cases: [],
        localId: NODE_35
    },
    {
        nodeType: "function",
        nodeName: "DealCard",
        code: {
            uuid: "return deck.pop();",
            references: [],
            language: "ts",
            async: false
        },
        parameters: [],
        returnType: "any",
        localId: NODE_12
    },
    {
        nodeType: "function",
        nodeName: "InitializeClient",
        code: {
            uuid: "client.self.funds = 1000;\nclient.self.bet = 1;",
            references: [],
            language: "ts",
            async: false
        },
        parameters: [],
        returnType: "",
        localId: NODE_13
    },
    {
        nodeType: "display",
        nodeName: "Blackjack Table",
        code: {
            uuid: "// Display code for blackjack table",
            references: [],
            language: "js",
            async: false
        },
        html: {
            uuid: "<div id=\"blackjack-table\">\n\t<h1>Blackjack Table</h1>\n</div>",
            references: [],
            language: "html",
            async: false
        },
        css: {
            uuid: "#blackjack-table { width: 100%; height: 100%; background: green; }",
            references: [],
            language: "css",
            async: false
        },
        localId: NODE_36
    },
    {
        nodeType: "display",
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
        localId: NODE_13
    }
];

const EmptyTemplate: TemplateNode[] = [
    {
        nodeType: "client",
        nodeName: "Client",
        controller: [],
        schema: "interface ClientSchema {\n\tself: {\n\t\t// Define the schema for Client.self\n\t};\n}",
        localId: CLIENT_NODE
    }
];

export function GenerateTemplate(workspaceId: number, template: Template): {
    nodes: WorkspaceNode[],
    codes: Record<string, string>,
} {
    const templateNodes = Templates[template];
    
    const nodes: WorkspaceNode[] = [];
    const symbolToUuid: Map<symbol, string> = new Map();
    const uuidToCode: Record<string, string> = {};

    // First pass: create nodes and map symbols to UUIDs
    for(const templateNode of templateNodes) {
        const nodeId = crypto.randomUUID();
        symbolToUuid.set(templateNode.localId, nodeId);

        const node = {
            nodeId,
            nodeType: templateNode.nodeType,
            nodeName: templateNode.nodeName,
            createdAt: new Date(),
            updatedAt: new Date(),
            workspaceId,
            node: {}
        };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-assignment
        nodes.push(node as any);
    }

    // Recursive function to process any object and replace symbols with UUIDs
    const processValue = (value: unknown): unknown => {
        if (value === null || value === undefined) {
            return value;
        }

        // If it's a symbol, replace with UUID if found
        if (typeof value === 'symbol') {
            return symbolToUuid.get(value) ?? value;
        }

        // If it's an array, process each element
        if (Array.isArray(value)) {
            return value.map(processValue);
        }

        // If it's an object, process each property
        if (typeof value === 'object') {
            const obj = value as Record<string, unknown>;
            const processed: Record<string, unknown> = {};
            
            // Check if this is a code object (has uuid, references, language, async fields)
            const isCodeObject = 'uuid' in obj && 'references' in obj && 'language' in obj && 'async' in obj;
            
            for (const [key, val] of Object.entries(value)) {
                // Special handling for code objects: extract code content and replace uuid with UUID
                if (isCodeObject && key === 'uuid' && typeof val === 'string') {
                    // This is a code content field in a code object
                    const codeUuid = crypto.randomUUID();
                    uuidToCode[codeUuid] = val;
                    processed[key] = codeUuid;
                } else {
                    processed[key] = processValue(val);
                }
            }
            
            return processed;
        }

        return value;
    };

    // Second pass: process each node's node object
    for(let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const templateNode = templateNodes[i];
        
        if (!node || !templateNode) continue;
        
        // Deep clone the template node (excluding localId and nodeType/nodeName which are already set)
        const nodeData = { ...templateNode };
        delete (nodeData as { localId?: symbol }).localId;
        delete (nodeData as { nodeType?: string }).nodeType;
        delete (nodeData as { nodeName?: string }).nodeName;
        delete (nodeData as { settings?: Record<string, unknown> }).settings;

        // Process the node data recursively
        node.node = processValue(nodeData) as typeof node.node;
    }

    return { nodes, codes: uuidToCode };
}

export const Templates = {
    basic: BasicTemplate,
    blackjack: BlackjackTemplate,
    empty: EmptyTemplate,
};

export type Template = keyof typeof Templates;