"use client";

import type { EditorAction, RecursivePartial } from "../reducer/types";

export type ExpectedAction<T extends EditorAction["type"] = EditorAction["type"]> = RecursivePartial<Extract<EditorAction, { type: T }>>;

export type TutorialStep = {
    identifier?: string; // Unique identifier for the step
    element: string; // CSS selector of the element to interact with
    popover: { // Popover to display when the element is hovered over
        title: string;
        description: string;
        position: "top" | "bottom" | "left" | "right";
        showButtons?: ("previous" | "next")[];
    };
    allowedClickElements?: string[]; // CSS selectors of the elements that can be clicked to move to next step
    disableActiveInteraction?: boolean; // Should we disable interaction with the editor?
    expectedAction?: ExpectedAction; // RecursivePartial<EditorAction> that when dispatched, moves to next step
    clickElement?: string; // CSS selector that when clicked, moves to next step
    wait?: boolean; // Should we wait for this element to appear?
    waitTime?: number; // How long to wait for the element to appear?
};

export const tutorialSteps: TutorialStep[] = [
    {
        element: "#graphview-panel",
        popover: {
            title: "Graph View",
            description: "On the left side, you can see an overview of your game's nodes, workflows, and displays.",
            position: "right",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#client-node",
        clickElement: "#client-node",
        popover: {
            title: "Client Node",
            description: "The Client node represents any player connected to your game. Click it to open the Client modal.",
            position: "right",
            showButtons: ["previous"],
        },
    },
    {
        element: "#modal-panel",
        popover: {
            title: "Modal Panel",
            description: "On the right side, you can see the details of the node you're currently editing.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#add-input-button",
        clickElement: "#add-input-button",
        popover: {
            title: "Add Input",
            description: "Click this button to add an input",
            position: "right",
            showButtons: ["previous"],
        },
    },
    {
        identifier: "mousedown-input",
        element: "#add-input-dialog",
        wait: true,
        popover: {
            title: "Add Clicking Input",
            description: "Click the \"mousedown\" input to add it and then click save.",
            position: "left",
            showButtons: ["previous"],
        },
        allowedClickElements: ["#mousedown-button", "#save-inputs-button"],
        expectedAction: {
            type: "updateNode",
            payload: {
                node: {
                    node: {
                        controller: ["mousedown"],
                    },
                },
            },
        }
    },
    {
        element: "#basis-node-creator",
        popover: {
            title: "Control Panel",
            description: "The section lets you create a new node.",
            position: "left",
            showButtons: ["next"]
        },
        disableActiveInteraction: true,
    },
    {
        element: "#trigger-node-button",
        clickElement: "#trigger-node-button",
        popover: {
            title: "Trigger Node",
            description: "Click here and create a Trigger node.",
            position: "left",
            showButtons: ["previous"],
        }
    },
    {
        identifier: "create-trigger-node",
        element: "#create-node-dialog",
        wait: true,
        popover: {
            title: "Create Node Dialog",
            description: "Choose a name and click create to make the Trigger node.",
            position: "right",
            showButtons: ["previous"],
        },
        expectedAction: {
            type: "createWorkflowInitiator",
            payload: {
                nodeType: "trigger",
            },
        },
    },
    {
        element: "#trigger-node-block",
        clickElement: "#trigger-node-button",
        wait: true,
        waitTime: 600,
        popover: {
            title: "Trigger Node",
            description: "Click the Trigger Node to open its details.",
            position: "right",
            showButtons: [],
        },
        allowedClickElements: [],
    },
    {
        element: "#trigger-condition-block",
        wait: true,
        popover: {
            title: "Trigger Condition",
            description: "Click the condition \"Multyx\" and change it to \"Client\"",
            position: "left",
            showButtons: ["previous"],
        },
        expectedAction: {
            type: "updateTriggerCondition"
        },
        allowedClickElements: ["#trigger-condition-block-node-name-popover-trigger"]
    },
    {
        element: "#trigger-node-block",
        clickElement: "#trigger-then-plus-button",
        popover: {
            title: "Workflow Node Then",
            description: "Click the plus button to add a new node that runs when the condition is true.",
            position: "top",
            showButtons: [],
        },
    },
    {
        identifier: "create-menu-node",
        element: "#create-menu",
        clickElement: "[data-tutorial-id='director']",
        wait: true,
        waitTime: 200,
        popover: {
            title: "Create Director Button",
            description: "Click the Director button, to create a Director node.",
            position: "right",
            showButtons: ["previous"],
        },
        allowedClickElements: []
    },
    {
        identifier: "create-menu-node-director",
        element: "#create-menu",
        wait: true,
        waitTime: 200,
        popover: {
            title: "Choose Display",
            description: "Choose the \"Enter Username\" display and click create.",
            position: "right",
            showButtons: [],
        },
        expectedAction: {
            type: "createWorkflowNode",
            payload: {
                nodeType: "director",
            }
        },
        allowedClickElements: ["#create-menu-create-node-button", "#select-display-button"],
    },
    {
        element: "#director-node-button",
        clickElement: "#director-node-button",
        wait: true,
        waitTime: 600,
        popover: {
            title: "Director Node",
            description: "Click the Director Node to open its details.",
            position: "right",
            showButtons: [],
        },
    },
    {
        element: "#client-context-block",
        popover: {
            title: "Context Blocks?",
            description: "These are context blocks. Any nodes below can access them.",
            position: "right",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#client-context-block",
        popover: {
            title: "Context Blocks",
            description: "Any workflow node that provides context or an output can have a context block.",
            position: "right",
            showButtons: ["previous", "next"],
        },

        disableActiveInteraction: true,
    },
    {
        element: "#client-director-input",
        popover: {
            title: "Enter Client",
            description: "Enter \"client\" (from the context block) into the Director field.",
            position: "right",
            showButtons: ["previous"],
        },
        expectedAction: {
            type: "updateNode",
            payload: {
                node: {
                    node: {
                        sendExpression: "client",
                    }
                },
            },
        },
    },
    {
        element: "#graph-tabs",
        popover: {
            title: "Graph Tabs",
            description: "These tabs let you switch what workflow or display you're editing.",
            position: "bottom",
            showButtons: ["next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#graph-tabs-filter",
        clickElement: "#graph-tabs-filter",
        popover: {
            title: "Filter Tabs",
            description: "Click the filter button to show all display tabs.",
            position: "left",
            showButtons: ["previous"],
        },
    },
    {
        element: "#graph-tabs-filter-content",
        clickElement: "#display-tabs-filter",
        popover: {
            title: "Switch to Display",
            description: "Click the display tabs filter to show all display tabs.",
            position: "left",
            showButtons: ["previous"],
        },
        allowedClickElements: [],
    },
    {
        element: "#enter-username-tab",
        allowedClickElements: ["#enter-username-tab"],
        popover: {
            title: "Open Display",
            description: "Click the Enter Username tab to edit the display.",
            position: "right",
            showButtons: [],
        },
        expectedAction: {
            type: "setActiveTab",
        }
    },
    {
        element: "#graphview-panel",
        popover: {
            title: "Display Editor",
            description: "This is the display editor. You see a preview of what players see here.",
            position: "right",
            showButtons: ["next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#display-button",
        clickElement: "#display-button",
        popover: {
            title: "Button Node",
            description: "Click the button to view the button node's details.",
            position: "top",
            showButtons: ["previous"],
        },
    },
    {
        element: "#action-button",
        clickElement: "#action-button",
        wait: true,
        popover: {
            title: "Button Actions",
            description: "Click the onClick button to see the code ran when the button is clicked.",
            position: "top",
            showButtons: ["previous"],
        },
    },
    {
        element: "#code-editor",
        wait: true,
        popover: {
            title: "Code Editor",
            description: "This is the code editor. Any nodes that have code will be displayed in here.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#code-editor-references",
        popover: {
            title: "Code References",
            description: "This section tells you what extra variables are available.",
            position: "bottom",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#add-frontend-scope-item-button",
        clickElement: "#add-frontend-scope-item-button",
        popover: {
            title: "Add Scope Item",
            description: "Click the Plus icon to add more variables.",
            position: "top",
            showButtons: ["previous"],
        },
    },
    {
        identifier: "display-onclick-add-scope-item",
        element: "#username-scope-item",
        wait: true,
        clickElement: "#username-scope-item",
        popover: {
            title: "Username Box",
            description: "Click the Username Box to add it to the scope.",
            position: "top",
            showButtons: ["previous"],
        },
    },
    {
        element: "#code-editor",
        popover: {
            title: "Send",
            description: "Now the code works and will send the \"join\" signal with the username value.",
            position: "right",
            showButtons: ["next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#graph-tabs-filter",
        clickElement: "#graph-tabs-filter",
        popover: {
            title: "Filter Tabs",
            description: "Click the filter button again.",
            position: "right",
            showButtons: ["previous"],
        },
    },
    {
        element: "#graph-tabs-filter-content",
        clickElement: "#workflow-tabs-filter",
        popover: {
            title: "Switch to Workflow",
            description: "Click the workflow tabs filter to show all workflow tabs.",
            position: "right",
            showButtons: ["previous"],
        },
        allowedClickElements: [],
    },
    {
        element: "#join-tab",
        wait: true,
        clickElement: "#join-tab",
        popover: {
            title: "View Join Tab",
            description: "Click the join tab to view the join workflow.",
            position: "right",
            showButtons: ["previous"],
        },
    },
    {
        element: "#receiver-node-button",
        wait: true,
        waitTime: 600,
        popover: {
            title: "Receiver Node",
            description: "This is a receiver node. It listens for a signal then starts the workflow.",
            position: "right",
            showButtons: ["next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#client-context-block",
        popover: {
            title: "Context Block...s?",
            description: "Receivers have 2 context blocks: the data sent, and the client sending it.",
            position: "left",
            showButtons: ["previous", "next"],
        },
    },
    {
        element: "#script-node-button",
        clickElement: "#script-node-button",
        popover: {
            title: "Script Node",
            description: "Click the Script Node to open its details.",
            position: "right",
            showButtons: ["previous"],
        },
    },
    {
        element: "#code-editor",
        wait: true,
        popover: {
            title: "Script Node",
            description: "Script nodes run whatever code is written here.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#code-editor",
        popover: {
            title: "Client.self",
            description: "Client.self is the client's shared data. Anything in here can be accessed or altered by that client.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#code-editor",
        popover: {
            title: "Client.self",
            description: "The 'self' property has many methods and properties used to hide/share/mutate client data.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#user-clicks-tab",
        clickElement: "#user-clicks-tab",
        popover: {
            title: "User Clicks",
            description: "Click the 'User Clicks' tab to view the click workflow.",
            position: "right",
            showButtons: ["previous"],
        },
    },
    {
        element: "#script-node-button",
        clickElement: "#script-node-button",
        wait: true,
        waitTime: 600,
        popover: {
            title: "Script",
            description: "Click the Script node to open its details.",
            position: "left",
            showButtons: [],
        },
    },
    {
        element: "#code-editor",
        wait: true,
        popover: {
            title: "Teams",
            description: "'ClickingTeam' is the name of a team. A team is just a group of clients that share data.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#code-editor",
        popover: {
            title: "ClickingTeam.self",
            description: "ClickingTeam.self is the team's shared data. Anyone in the team can access or alter it.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#view-tester-button",
        wait: true,
        clickElement: "#view-tester-button",
        popover: {
            title: "Test The Game",
            description: "Click the View Tester button to open the tester.",
            position: "left",
            showButtons: ["previous"],
        },
    },
    {
        element: "#run-game-button",
        clickElement: "#run-game-button",
        popover: {
            title: "Run Game",
            description: "Click the Run Game button to start the game.",
            position: "left",
            showButtons: ["previous"],
        },
    },
    {
        element: "#modal-panel",
        popover: {
            title: "Tester",
            description: "This is the tester. It shows you the game's logs, errors, and runtime.",
            position: "left",
            showButtons: ["next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#client-view-button",
        clickElement: "#client-view-button",
        popover: {
            title: "Client View",
            description: "Click the Client View button to open the client view.",
            position: "left",
            showButtons: ["previous"],
        },
    },
    {
        element: "#graphview-panel",
        popover: {
            title: "Client View",
            description: "This is the client view. This is where you can playtest your game.",
            position: "right",
            showButtons: ["next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#client-display-viewer",
        popover: {
            title: "Try it out!",
            description: "Go ahead have fun! You built it! Click next whenever you're ready.",
            position: "right",
            showButtons: ["previous", "next"],
        },
    },
    {
        element: "#workflow-log-button",
        clickElement: "#workflow-log-button",
        popover: {
            title: "Workflow Log",
            description: "Click the workflow log button.",
            position: "left",
            showButtons: ["previous"],
        },
    },
    {
        element: "#workflow-log-panel",
        wait: true,
        popover: {
            title: "Workflow Log",
            description: "This is the workflow log. It shows you what workflows have been executed.",
            position: "left",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "[workflow-log-initiator-button='true']",
        clickElement: "[workflow-log-initiator-button='true']",
        popover: {
            title: "Workflow Initiator",
            description: "Click the workflow initiator to view the workflow nodes.",
            position: "left",
            showButtons: ["previous"],
        },
    },
    {
        element: "#workflow-log-nodes-list",
        wait: true,
        popover: {
            title: "Workflow Nodes",
            description: "This is a list of each workflow node executed because of the initiator.",
            position: "left",
            showButtons: ["next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#save-button",
        popover: {
            title: "Don't Forget to Save!",
            description: "Either press Ctrl+S or click the save button to save the game.",
            position: "left",
            showButtons: ["previous"],
        },
        expectedAction: {
            type: "markSaved",
        },
    },
    {
        element: "#thereshouldneverbeacomponentwiththisidsoithinkwearechilling",
        popover: {
            title: "Welcome To Multyx!",
            description: "That's it for the tutorial! You're ready to start building your own games.",
            position: "right",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    },
    {
        element: "#ijustneededittonotdisplayanythingexcepttheoverlay",
        popover: {
            title: "Tinker around!",
            description: "Look around, read the docs, and enjoy yourself! Anything you can dream, you can make. We hope you have a great time building on MultyxCreate",
            position: "right",
            showButtons: ["previous", "next"],
        },
        disableActiveInteraction: true,
    }
] as const;