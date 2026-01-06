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
            "id": "1d5cb76c-c3e6-4e6a-9458-8faa18751243",
            "body": [
                {
                    "id": "b47d49a0-987a-48da-a5c0-b747372d9a9e",
                    "body": [
                        {
                            "id": "dd6be9b2-92d7-4b8e-8484-7f7de99e984f",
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
                                    "nodeType": "variable",
                                    "ownerNodeId": "1d5cb76c-c3e6-4e6a-9458-8faa18751243",
                                    "variableId": "0045ae36-7427-4b7b-a916-65117cdc11e2.entity.forces.y",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ]
                        },
                        {
                            "id": "70724dbc-7f21-44ed-acb6-e40cb320eb3a",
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
                                            "variableId": "0045ae36-7427-4b7b-a916-65117cdc11e2.entity.position.y",
                                            "ownerNodeId": "1d5cb76c-c3e6-4e6a-9458-8faa18751243"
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
                                    "id": "c5fc7e88-fcd2-4a16-aef7-16d72fb7f849",
                                    "nodeType": "workflow",
                                    "type": "set",
                                    "variables": {},
                                    "parameters": [
                                        {
                                            "nodeType": "variable",
                                            "ownerNodeId": "1d5cb76c-c3e6-4e6a-9458-8faa18751243",
                                            "variableId": "0045ae36-7427-4b7b-a916-65117cdc11e2.entity.forces.y",
                                            "isSpawn": false,
                                            "isLiteral": false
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
                                    "id": "ac40c5b9-2265-4715-9817-a436a0bf44fb",
                                    "nodeType": "workflow",
                                    "type": "set",
                                    "variables": {},
                                    "parameters": [
                                        {
                                            "isSpawn": false,
                                            "nodeType": "variable",
                                            "isLiteral": false,
                                            "variableId": "0045ae36-7427-4b7b-a916-65117cdc11e2.entity.position.y",
                                            "ownerNodeId": "1d5cb76c-c3e6-4e6a-9458-8faa18751243"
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
                                            "ownerNodeId": "1d5cb76c-c3e6-4e6a-9458-8faa18751243",
                                            "variableId": "0045ae36-7427-4b7b-a916-65117cdc11e2.entity.position.y",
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
                    "id": "a8dc236b-354b-4f62-93a2-dade630014cf",
                    "name": "entity",
                    "type": "entity",
                    "isInput": true
                }
            ],
            "nodeType": "workflow",
            "variables": {
                "0045ae36-7427-4b7b-a916-65117cdc11e2": {
                    "name": "Gravity",
                    "type": "function"
                }
            },
            "parameters": [
                {
                    "isSpawn": true,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "0045ae36-7427-4b7b-a916-65117cdc11e2",
                    "ownerNodeId": "1d5cb76c-c3e6-4e6a-9458-8faa18751243"
                }
            ]
        }
    }
];
