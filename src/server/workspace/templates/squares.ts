export const SquaresTemplate = {
    "configuration": {
        "gameId": 1,
        "version": "this doesn't matter lol"
    },
    "workspaceNodes": [
        {
            "workspaceId": 1,
            "nodeId": "601dd02a-08bc-4ac1-9ce7-d6fbd326d2c5",
            "createdAt": "2026-01-16T00:00:00.000Z",
            "updatedAt": "2026-01-16T00:00:00.000Z",
            "node": {
                "id": "601dd02a-08bc-4ac1-9ce7-d6fbd326d2c5",
                "node": {
                    "id": "601dd02a-08bc-4ac1-9ce7-d6fbd326d2c5",
                    "name": "Player",
                    "schema": {}
                },
                "nodeType": "player"
            }
        },
        {
            "workspaceId": 1,
            "nodeId": "85acc934-541d-4d8c-acdb-5dbd987fcfc2",
            "createdAt": "2026-01-16T00:00:00.000Z",
            "updatedAt": "2026-01-16T00:00:00.000Z",
            "node": {
                "id": "85acc934-541d-4d8c-acdb-5dbd987fcfc2",
                "node": {
                    "id": "85acc934-541d-4d8c-acdb-5dbd987fcfc2",
                    "name": "Character"
                },
                "nodeType": "entity"
            }
        },
        {
            "workspaceId": 1,
            "nodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
            "createdAt": "2026-01-16T00:00:00.000Z",
            "updatedAt": "2026-01-16T00:00:00.000Z",
            "node": {
                "id": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                "body": [
                    {
                        "id": "b900f8fb-95d8-4e29-aa89-88f0924cecf7",
                        "body": [
                            {
                                "id": "92ae27ec-5fe5-4b97-b467-d7139b5d2409",
                                "body": [],
                                "type": "moveObjectUp",
                                "nodeType": "workflow",
                                "variables": {
                                    "6f3d30ef-a7ca-40c4-a615-b2418ab61547": {
                                        "name": "entity1",
                                        "type": "entity"
                                    }
                                },
                                "parameters": [
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "entity",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    },
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "speed",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    }
                                ]
                            }
                        ],
                        "type": "playerIsPressing",
                        "nodeType": "workflow",
                        "variables": {
                            "70571c68-cbbe-4f3b-b457-3b26766adf5e": {
                                "name": "player1",
                                "type": "player"
                            },
                            "70571c68-cbbe-4f3b-b457-3b26766adf5e.mouseDown": {
                                "name": "player1.mouseDown",
                                "type": "boolean"
                            },
                            "70571c68-cbbe-4f3b-b457-3b26766adf5e.mousePosition": {
                                "name": "player1.mousePosition",
                                "type": "vector"
                            },
                            "70571c68-cbbe-4f3b-b457-3b26766adf5e.cameraPosition": {
                                "name": "player1.cameraPosition",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                "variableId": "player",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "type": "string",
                                "value": "W",
                                "nodeType": "value",
                                "isLiteral": true
                            }
                        ]
                    },
                    {
                        "id": "40655ccb-8e6c-451f-82fb-ee832557f079",
                        "body": [
                            {
                                "id": "f3e2f53d-b4a2-47c7-8d01-2ac18a284838",
                                "body": [],
                                "type": "moveObjectLeft",
                                "nodeType": "workflow",
                                "variables": {
                                    "e58ccd47-710b-419f-ab98-a11c757e1b7b": {
                                        "name": "entity1",
                                        "type": "entity"
                                    }
                                },
                                "parameters": [
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "entity",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    },
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "speed",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    }
                                ]
                            }
                        ],
                        "type": "playerIsPressing",
                        "nodeType": "workflow",
                        "variables": {
                            "17137bca-4c36-4ca6-8c29-42149ba691d9": {
                                "name": "player1",
                                "type": "player"
                            },
                            "17137bca-4c36-4ca6-8c29-42149ba691d9.mouseDown": {
                                "name": "player1.mouseDown",
                                "type": "boolean"
                            },
                            "17137bca-4c36-4ca6-8c29-42149ba691d9.mousePosition": {
                                "name": "player1.mousePosition",
                                "type": "vector"
                            },
                            "17137bca-4c36-4ca6-8c29-42149ba691d9.cameraPosition": {
                                "name": "player1.cameraPosition",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                "variableId": "player",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "type": "string",
                                "value": "A",
                                "nodeType": "value",
                                "isLiteral": true
                            }
                        ]
                    },
                    {
                        "id": "f19b739f-698a-4317-b028-b8bf04502fbe",
                        "body": [
                            {
                                "id": "f182afa1-9a69-4863-81a8-3c94ffb43743",
                                "body": [],
                                "type": "moveObjectDown",
                                "nodeType": "workflow",
                                "variables": {
                                    "2082b1ac-d2a0-49ce-a6cc-5ca7449fa56c": {
                                        "name": "entity1",
                                        "type": "entity"
                                    }
                                },
                                "parameters": [
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "entity",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    },
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "speed",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    }
                                ]
                            }
                        ],
                        "type": "playerIsPressing",
                        "nodeType": "workflow",
                        "variables": {
                            "bda78218-4d8f-4aa0-852b-67127f55987c": {
                                "name": "player1",
                                "type": "player"
                            },
                            "bda78218-4d8f-4aa0-852b-67127f55987c.mouseDown": {
                                "name": "player1.mouseDown",
                                "type": "boolean"
                            },
                            "bda78218-4d8f-4aa0-852b-67127f55987c.mousePosition": {
                                "name": "player1.mousePosition",
                                "type": "vector"
                            },
                            "bda78218-4d8f-4aa0-852b-67127f55987c.cameraPosition": {
                                "name": "player1.cameraPosition",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                "variableId": "player",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "type": "string",
                                "value": "S",
                                "nodeType": "value",
                                "isLiteral": true
                            }
                        ]
                    },
                    {
                        "id": "17996e1d-8fc9-4b9a-966f-2b2840d5feae",
                        "body": [
                            {
                                "id": "80ee263d-4c78-4f47-b308-bc484ddf016a",
                                "body": [],
                                "type": "moveObjectRight",
                                "nodeType": "workflow",
                                "variables": {
                                    "128736fd-44cc-4d56-bca3-c3bc66e28f28": {
                                        "name": "entity1",
                                        "type": "entity"
                                    }
                                },
                                "parameters": [
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "entity",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    },
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                        "variableId": "speed",
                                        "isSpawn": false,
                                        "isLiteral": false
                                    }
                                ]
                            }
                        ],
                        "type": "playerIsPressing",
                        "nodeType": "workflow",
                        "variables": {
                            "600e6d7f-18a5-47be-beb4-14e055dc27e6": {
                                "name": "player1",
                                "type": "player"
                            },
                            "600e6d7f-18a5-47be-beb4-14e055dc27e6.mouseDown": {
                                "name": "player1.mouseDown",
                                "type": "boolean"
                            },
                            "600e6d7f-18a5-47be-beb4-14e055dc27e6.mousePosition": {
                                "name": "player1.mousePosition",
                                "type": "vector"
                            },
                            "600e6d7f-18a5-47be-beb4-14e055dc27e6.cameraPosition": {
                                "name": "player1.cameraPosition",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                                "variableId": "player",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "type": "string",
                                "value": "D",
                                "nodeType": "value",
                                "isLiteral": true
                            }
                        ]
                    }
                ],
                "type": "describe",
                "schema": [
                    {
                        "id": "1aa9166a-1cc8-476b-812d-c49afd4e8da9",
                        "name": "player",
                        "type": "player",
                        "isInput": true
                    },
                    {
                        "id": "d7b76af9-71b1-40da-a6ff-9289f4c1983a",
                        "name": "entity",
                        "type": "entity",
                        "isInput": true
                    },
                    {
                        "id": "d80f186c-81a0-47e9-9352-d13610dcb308",
                        "name": "speed",
                        "type": "number",
                        "isInput": true
                    }
                ],
                "nodeType": "workflow",
                "variables": {
                    "8024b5ad-a832-4fea-a48d-51ab8167d19a": {
                        "name": "WASD",
                        "type": "function"
                    },
                    "player": {
                        "name": "player",
                        "type": "player"
                    },
                    "entity": {
                        "name": "entity",
                        "type": "entity"
                    },
                    "speed": {
                        "name": "speed",
                        "type": "number"
                    },
                    "arg4": {
                        "name": "arg4",
                        "type": "number"
                    }
                },
                "parameters": [
                    {
                        "isSpawn": true,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a",
                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17"
                    },
                    {
                        "nodeType": "variable",
                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                        "variableId": "player",
                        "isSpawn": true,
                        "isLiteral": false
                    },
                    {
                        "nodeType": "variable",
                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                        "variableId": "entity",
                        "isSpawn": true,
                        "isLiteral": false
                    },
                    {
                        "nodeType": "variable",
                        "ownerNodeId": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                        "variableId": "speed",
                        "isSpawn": true,
                        "isLiteral": false
                    }
                ]
            }
        },
        {
            "workspaceId": 1,
            "nodeId": "86749edf-42c0-4718-b91b-d0bd8559704f",
            "createdAt": "2026-01-16T00:00:00.000Z",
            "updatedAt": "2026-01-16T00:00:00.000Z",
            "node": {
                "id": "86749edf-42c0-4718-b91b-d0bd8559704f",
                "body": [
                    {
                        "id": "0931786b-f230-4b66-a5b8-acbb73dc9517",
                        "body": [],
                        "type": "create",
                        "nodeType": "workflow",
                        "variables": {
                            "1df096b1-d961-45ea-af20-e9b25cf84324": {
                                "name": "entity1",
                                "type": "entity"
                            },
                            "1df096b1-d961-45ea-af20-e9b25cf84324.position": {
                                "name": "entity1.position",
                                "type": "vector"
                            },
                            "obj": {
                                "name": "box",
                                "type": "entity"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517",
                                "variableId": "obj",
                                "isSpawn": true,
                                "isLiteral": false
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": false,
                                "type": "vector",
                                "operation": "vector",
                                "parameters": [
                                    { "nodeType": "value", "isLiteral": true, "type": "number", "value": 0 },
                                    { "nodeType": "value", "isLiteral": true, "type": "number", "value": 0 }
                                ]
                            }
                        ],
                        "schema": [
                            {
                                "id": "33a21d10-066f-4dbf-8588-80394381b2f6",
                                "name": "position",
                                "type": "vector",
                                "isInput": true
                            }
                        ],
                        "metadata": "85acc934-541d-4d8c-acdb-5dbd987fcfc2"
                    },
                    {
                        "id": "d7c8f0a8-6575-405a-97cf-fb872f3839e0",
                        "nodeType": "workflow",
                        "type": "start",
                        "variables": {
                            "6bcbabb6-47a7-401d-b3bb-48e55661d6e5": {
                                "name": "function1",
                                "type": "function"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "d7c8f0a8-6575-405a-97cf-fb872f3839e0",
                                "variableId": "6bcbabb6-47a7-401d-b3bb-48e55661d6e5",
                                "isSpawn": true,
                                "isLiteral": false
                            },
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8",
                                "ownerNodeId": "86749edf-42c0-4718-b91b-d0bd8559704f"
                            },
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517",
                                "variableId": "obj",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 4
                            }
                        ],
                        "body": [],
                        "metadata": "c8502fc8-6e30-41a2-a73b-c685f6ceec17",
                        "schema": [
                            {
                                "id": "1aa9166a-1cc8-476b-812d-c49afd4e8da9",
                                "name": "player",
                                "type": "player",
                                "isInput": true
                            },
                            {
                                "id": "d7b76af9-71b1-40da-a6ff-9289f4c1983a",
                                "name": "entity",
                                "type": "entity",
                                "isInput": true
                            },
                            {
                                "id": "d80f186c-81a0-47e9-9352-d13610dcb308",
                                "name": "speed",
                                "type": "number",
                                "isInput": true
                            }
                        ]
                    }
                ],
                "type": "playerJoin",
                "nodeType": "workflow",
                "variables": {
                    "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8": {
                        "name": "Player",
                        "type": "player"
                    },
                    "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8.mouseDown": {
                        "name": "Player.mouseDown",
                        "type": "boolean"
                    },
                    "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8.mousePosition": {
                        "name": "Player.mousePosition",
                        "type": "vector"
                    },
                    "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8.cameraPosition": {
                        "name": "Player.cameraPosition",
                        "type": "vector"
                    }
                },
                "parameters": [
                    {
                        "isSpawn": true,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8",
                        "ownerNodeId": "86749edf-42c0-4718-b91b-d0bd8559704f"
                    }
                ]
            }
        }
    ],
    "groups": [
        {
            "id":"default-workflow",
            "label":"Workflows",
            "headIds":["c8502fc8-6e30-41a2-a73b-c685f6ceec17","86749edf-42c0-4718-b91b-d0bd8559704f"],
            "headPositions":{
                "c8502fc8-6e30-41a2-a73b-c685f6ceec17": {
                    "x": 244.28433363999727,
                    "y":-524.7642282006715
                },
                "86749edf-42c0-4718-b91b-d0bd8559704f" : {
                    "x":-498.3744755901415,
                    "y":-490.27578205915387
                }
            }
        }
    ],
} as const;