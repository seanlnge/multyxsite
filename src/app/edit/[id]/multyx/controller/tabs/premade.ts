import type { WorkflowNode } from "@edit/reducer/types";

export type PresetItem = {
    id: string;
    name: string;
    description: string;
    subtree: WorkflowNode;
};

export const PRE_MADE_ITEMS: PresetItem[] = [
    {
        id: "wasd-movement",
        name: "WASD Movement",
        description: "Move an entity with WASD keys",
        subtree: {
            "id": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
            "type": "describe",
            "nodeType": "workflow",
            "variables": {
                "142e494b-2b11-4ac9-9217-6b26947a0661": {
                    "name": "WASD",
                    "type": "function"
                }
            },
            "parameters": [
                {
                    "nodeType": "variable",
                    "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661",
                    "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                    "isSpawn": true,
                    "isLiteral": false
                }
            ],
            "schema": [
                {
                    "id": "p1",
                    "name": "player",
                    "type": "player",
                    "isInput": true
                },
                {
                    "id": "e1",
                    "name": "entity",
                    "type": "entity",
                    "isInput": true
                },
                {
                    "id": "s1",
                    "name": "speed",
                    "type": "number",
                    "isInput": true
                }
            ],
            "body": [
                {
                    "id": "764fb616-f93c-4213-a219-ca16a6799d9b",
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "cd132b5d-57f4-4d51-9ee1-867d4df4b034": {
                            "name": "p",
                            "type": "player"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                            "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.player",
                            "isSpawn": false,
                            "isLiteral": false
                        },
                        {
                            "nodeType": "value",
                            "type": "string",
                            "isLiteral": true,
                            "value": "W"
                        }
                    ],
                    "body": [
                        {
                            "id": "6447e717-f126-4d25-af2f-e0db01b12bf6",
                            "type": "moveObjectUp",
                            "nodeType": "workflow",
                            "variables": {},
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                    "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.entity",
                                    "isSpawn": false,
                                    "isLiteral": false
                                },
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                    "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.speed",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ],
                            "body": []
                        }
                    ]
                },
                {
                    "id": "d7fb7d75-ad6f-439d-b0df-971b724d5740",
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "5dc7fc89-815b-4812-8fdf-908503a1a0a0": {
                            "name": "p",
                            "type": "player"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                            "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.player",
                            "isSpawn": false,
                            "isLiteral": false
                        },
                        {
                            "nodeType": "value",
                            "type": "string",
                            "isLiteral": true,
                            "value": "a"
                        }
                    ],
                    "body": [
                        {
                            "id": "053d3baf-e146-42f6-9ec1-96f7b4efa8db",
                            "type": "moveObjectLeft",
                            "nodeType": "workflow",
                            "variables": {},
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                    "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.entity",
                                    "isSpawn": false,
                                    "isLiteral": false
                                },
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                    "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.speed",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ],
                            "body": []
                        }
                    ]
                },
                {
                    "id": "91498f09-794e-46b3-b1fc-23690cba20ba",
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "87d85569-9cfc-4137-b682-ff984247415a": {
                            "name": "p",
                            "type": "player"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                            "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.player",
                            "isSpawn": false,
                            "isLiteral": false
                        },
                        {
                            "nodeType": "value",
                            "type": "string",
                            "isLiteral": true,
                            "value": "S"
                        }
                    ],
                    "body": [
                        {
                            "id": "afd6ec1c-a9df-4f4e-810a-36be3417c98b",
                            "type": "moveObjectDown",
                            "nodeType": "workflow",
                            "variables": {},
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                    "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.entity",
                                    "isSpawn": false,
                                    "isLiteral": false
                                },
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                    "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.speed",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ],
                            "body": []
                        }
                    ]
                },
                {
                    "id": "a995d163-c93f-4593-b076-47bf23f32e3b",
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "d1f1cfe7-0bf2-45e2-a95a-71c07345e8e8": {
                            "name": "p",
                            "type": "player"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                            "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.player",
                            "isSpawn": false,
                            "isLiteral": false
                        },
                        {
                            "nodeType": "value",
                            "type": "string",
                            "isLiteral": true,
                            "value": "d"
                        }
                    ],
                    "body": [
                        {
                            "id": "cec31054-54a2-417c-8010-1972fccefb70",
                            "type": "moveObjectRight",
                            "nodeType": "workflow",
                            "variables": {},
                            "parameters": [
                                {
                                "nodeType": "variable",
                                "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.entity",
                                "isSpawn": false,
                                "isLiteral": false
                                },
                                {
                                "nodeType": "variable",
                                "ownerNodeId": "174862d0-a3eb-4cdc-823c-2aebe15cabf4",
                                "variableId": "142e494b-2b11-4ac9-9217-6b26947a0661.speed",
                                "isSpawn": false,
                                "isLiteral": false
                                }
                            ],
                            "body": []
                        }
                    ]
                }
            ],
        }
    },
    {
        id: "gravity-movement",
        name: "Gravity Movement",
        description: "Give entity gravity",
        subtree: {
            "id": "8d8d939e-b77b-4df3-bda3-235f30df19d6",
            "body": [
                {
                    "id": "ac79db57-aadc-474c-b99b-5397b00b8445",
                    "body": [],
                    "type": "set",
                    "nodeType": "workflow",
                    "variables": {},
                    "parameters": [
                        {
                            "isSpawn": false,
                            "nodeType": "variable",
                            "isLiteral": false,
                            "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.vy",
                            "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                        },
                        {
                            "type": "number",
                            "value": 0,
                            "nodeType": "value",
                            "isLiteral": true
                        }
                    ]
                },
                {
                    "id": "e33d4db7-8ff1-432b-9d44-871c07b7a321",
                    "body": [
                        {
                            "id": "3eda0368-ccfe-49f1-b3c9-0ab0fe7e8712",
                            "body": [],
                            "type": "subtractFrom",
                            "nodeType": "workflow",
                            "variables": {},
                            "parameters": [
                                {
                                    "type": "number",
                                    "value": 3,
                                    "nodeType": "value",
                                    "isLiteral": true
                                },
                                {
                                    "isSpawn": false,
                                    "nodeType": "variable",
                                    "isLiteral": false,
                                    "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.vy",
                                    "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                                }
                            ]
                        },
                        {
                            "id": "2e18ddeb-af82-485e-8c7f-8d9260b9da6b",
                            "body": [],
                            "type": "moveObjectUp",
                            "nodeType": "workflow",
                            "variables": {},
                            "parameters": [
                                {
                                    "isSpawn": false,
                                    "nodeType": "variable",
                                    "isLiteral": false,
                                    "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.entity",
                                    "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                                },
                                {
                                    "isSpawn": false,
                                    "nodeType": "variable",
                                    "isLiteral": false,
                                    "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.vy",
                                    "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                                }
                            ]
                        },
                        {
                            "id": "c3b41196-f87a-42dc-9f24-27512d100ffe",
                            "nodeType": "workflow",
                            "type": "if",
                            "variables": {},
                            "parameters": [
                                {
                                    "type": "boolean",
                                    "nodeType": "value",
                                    "isLiteral": false,
                                    "operation": "lessThan",
                                    "parameters": [
                                        {
                                            "isSpawn": false,
                                            "nodeType": "variable",
                                            "isLiteral": false,
                                            "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.entity.position.y",
                                            "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                                        },
                                        {
                                            "type": "number",
                                            "value": 0,
                                            "nodeType": "value",
                                            "isLiteral": true
                                        }
                                    ]
                                }
                            ],
                            "body": [
                                {
                                    "id": "8dc26d8d-2687-4082-8619-eed474f3acc2",
                                    "nodeType": "workflow",
                                    "type": "set",
                                    "variables": {},
                                    "parameters": [
                                        {
                                            "isSpawn": false,
                                            "nodeType": "variable",
                                            "isLiteral": false,
                                            "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.vy",
                                            "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                                        },
                                        {
                                            "type": "number",
                                            "value": 0,
                                            "nodeType": "value",
                                            "isLiteral": true
                                        }
                                    ],
                                    "body": []
                                },
                                {
                                    "id": "384861e1-5b21-48ca-beef-045795722dce",
                                    "nodeType": "workflow",
                                    "type": "set",
                                    "variables": {},
                                    "parameters": [
                                        {
                                            "isSpawn": false,
                                            "nodeType": "variable",
                                            "isLiteral": false,
                                            "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.entity.position.y",
                                            "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                                        },
                                        {
                                            "type": "number",
                                            "value": 0,
                                            "nodeType": "value",
                                            "isLiteral": true
                                        }
                                    ],
                                    "body": []
                                }
                            ]
                        }
                    ],
                    "type": "trigger",
                    "nodeType": "workflow",
                    "variables": {},
                    "parameters": [
                        {
                            "nodeType": "value",
                            "isLiteral": false,
                            "type": "boolean",
                            "operation": "not",
                            "parameters": [
                                {
                                    "nodeType": "value",
                                    "isLiteral": false,
                                    "type": "boolean",
                                    "operation": "greaterThan",
                                    "parameters": [
                                        {
                                            "nodeType": "value",
                                            "isLiteral": true,
                                            "type": "number",
                                            "value": 0
                                        },
                                        {
                                            "nodeType": "variable",
                                            "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6",
                                            "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e.entity.position.y",
                                            "isSpawn": false,
                                            "isLiteral": false
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ],
            "type": "describe",
            "schema": [
                {
                    "id": "80e44fc0-81b7-465b-8a27-a0b36c759bab",
                    "name": "entity",
                    "type": "entity",
                    "isInput": true
                },
                {
                    "id": "8b6e056e-fbad-470d-b135-28d313db49e6",
                    "name": "vy",
                    "type": "number",
                    "isInput": false
                }
            ],
            "nodeType": "workflow",
            "variables": {
                "ed3d1975-8da5-400e-9b24-22a61be0e95e": {
                    "name": "Gravity",
                    "type": "function"
                }
            },
            "parameters": [
                {
                    "isSpawn": true,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "ed3d1975-8da5-400e-9b24-22a61be0e95e",
                    "ownerNodeId": "8d8d939e-b77b-4df3-bda3-235f30df19d6"
                }
            ]
        }
    }
];
