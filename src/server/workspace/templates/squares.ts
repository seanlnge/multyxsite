export const SquaresTemplate = {
    "configuration": {
        "gameId": 1,
        "version": "this doesn't matter lol"
    },
    "workspaceNodes": [
        {
        "workspaceId": 1,
        "nodeId": "94297d49-9179-4fbd-9452-0af0325c2a35",
        "node": {
            "id": "94297d49-9179-4fbd-9452-0af0325c2a35",
            "node": {
            "id": "94297d49-9179-4fbd-9452-0af0325c2a35",
            "name": "Player",
            "schema": {}
            },
            "nodeType": "player"
        },
        "createdAt": "2026-01-03T23:54:35.965Z",
        "updatedAt": "2026-01-03T23:54:35.965Z"
        },
        {
        "workspaceId": 1,
        "nodeId": "85acc934-541d-4d8c-acdb-5dbd987fcfc2",
        "node": {
            "id": "85acc934-541d-4d8c-acdb-5dbd987fcfc2",
            "node": {
            "id": "85acc934-541d-4d8c-acdb-5dbd987fcfc2",
            "name": "Character"
            },
            "nodeType": "entity"
        },
        "createdAt": "2026-01-03T23:57:30.267Z",
        "updatedAt": "2026-01-03T23:57:30.267Z"
        },
        {
        "workspaceId": 1,
        "nodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef",
        "node": {
            "id": "00cc3213-8444-4c6b-bd80-8edaffdf47ef",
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
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.entity",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
                    },
                    {
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.speed",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.player",
                    "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.entity",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
                    },
                    {
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.speed",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.player",
                    "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.entity",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
                    },
                    {
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.speed",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.player",
                    "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.entity",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
                    },
                    {
                        "isSpawn": false,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.speed",
                        "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a.player",
                    "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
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
            }
            },
            "parameters": [
            {
                "isSpawn": true,
                "nodeType": "variable",
                "isLiteral": false,
                "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a",
                "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
            }
            ]
        },
        "createdAt": "2026-01-03T23:57:30.276Z",
        "updatedAt": "2026-01-04T00:02:34.512Z"
        },
        {
        "workspaceId": 1,
        "nodeId": "566f4e97-fe13-4bc0-82f7-2f692e6a7e5b",
        "node": {
            "id": "566f4e97-fe13-4bc0-82f7-2f692e6a7e5b",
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
                }
                },
                "parameters": [
                {
                    "type": "entity",
                    "value": "85acc934-541d-4d8c-acdb-5dbd987fcfc2",
                    "nodeType": "value",
                    "isLiteral": true
                },
                {
                    "isSpawn": true,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "1df096b1-d961-45ea-af20-e9b25cf84324",
                    "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517"
                },
                {
                    "type": "vector",
                    "nodeType": "value",
                    "isLiteral": false,
                    "operation": "randomVectorCircle",
                    "parameters": [
                    {
                        "type": "number",
                        "value": 20,
                        "nodeType": "value",
                        "isLiteral": true
                    }
                    ]
                }
                ]
            },
            {
                "id": "68aedf3b-1a71-4748-82d8-3e42be729bd9",
                "body": [],
                "type": "start",
                "nodeType": "workflow",
                "variables": {
                "a6a2d929-2652-4f5f-9fb5-9cb75ec15d3f": {
                    "name": "function1",
                    "type": "function"
                }
                },
                "parameters": [
                {
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "8024b5ad-a832-4fea-a48d-51ab8167d19a",
                    "ownerNodeId": "00cc3213-8444-4c6b-bd80-8edaffdf47ef"
                },
                {
                    "isSpawn": true,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "a6a2d929-2652-4f5f-9fb5-9cb75ec15d3f",
                    "ownerNodeId": "68aedf3b-1a71-4748-82d8-3e42be729bd9"
                },
                {
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8",
                    "ownerNodeId": "566f4e97-fe13-4bc0-82f7-2f692e6a7e5b"
                },
                {
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "1df096b1-d961-45ea-af20-e9b25cf84324",
                    "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517"
                },
                {
                    "type": "number",
                    "value": 4,
                    "nodeType": "value",
                    "isLiteral": true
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
                "ownerNodeId": "566f4e97-fe13-4bc0-82f7-2f692e6a7e5b"
            }
            ]
        },
        "createdAt": "2026-01-03T23:57:30.256Z",
        "updatedAt": "2026-01-04T03:49:58.966Z"
        }
    ],
    "groups": [
        {
            "id":"default-workflow",
            "label":"Workflows",
            "headIds":["566f4e97-fe13-4bc0-82f7-2f692e6a7e5b","00cc3213-8444-4c6b-bd80-8edaffdf47ef"],
            "headPositions":{
                "00cc3213-8444-4c6b-bd80-8edaffdf47ef": {
                    "x": 244.28433363999727,
                    "y":-524.7642282006715
                },
                "566f4e97-fe13-4bc0-82f7-2f692e6a7e5b" : {
                    "x":-498.3744755901415,
                    "y":-490.27578205915387
                }
            }
        }
    ],
} as const;