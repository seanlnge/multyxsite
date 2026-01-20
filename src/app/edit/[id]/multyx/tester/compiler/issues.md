Current Input:
```ts
[
    {
        "node": {
            "id": "aabed466-fdc1-44dc-865d-eee1061c0e10",
            "node": {
                "id": "aabed466-fdc1-44dc-865d-eee1061c0e10",
                "name": "Player",
                "schema": {}
            },
            "nodeType": "player"
        }
    },
    {
        "node": {
            "id": "99d62973-5711-4bbb-842d-fd3b76a89d1f",
            "node": {
                "id": "99d62973-5711-4bbb-842d-fd3b76a89d1f",
                "name": "Character"
            },
            "nodeType": "entity"
        }
    },
    {
        "node": {
            "id": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec",
            "body": [
                {
                    "id": "0931786b-f230-4b66-a5b8-acbb73dc9517",
                    "body": [],
                    "type": "create",
                    "schema": [
                        {
                            "id": "33a21d10-066f-4dbf-8588-80394381b2f6",
                            "name": "position",
                            "type": "vector",
                            "isInput": true
                        }
                    ],
                    "metadata": "99d62973-5711-4bbb-842d-fd3b76a89d1f",
                    "nodeType": "workflow",
                    "variables": {
                        "obj": {
                            "name": "box",
                            "type": "entity"
                        },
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
                            "isSpawn": true,
                            "nodeType": "variable",
                            "isLiteral": false,
                            "variableId": "obj",
                            "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517"
                        },
                        {
                            "type": "vector",
                            "nodeType": "value",
                            "isLiteral": false,
                            "operation": "vector",
                            "parameters": [
                                {
                                    "type": "number",
                                    "value": 0,
                                    "nodeType": "value",
                                    "isLiteral": true
                                },
                                {
                                    "type": "number",
                                    "value": 0,
                                    "nodeType": "value",
                                    "isLiteral": true
                                }
                            ]
                        }
                    ]
                },
                {
                    "id": "d7c8f0a8-6575-405a-97cf-fb872f3839e0",
                    "body": [],
                    "type": "start",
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
                    "metadata": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                    "nodeType": "workflow",
                    "variables": {
                        "6bcbabb6-47a7-401d-b3bb-48e55661d6e5": {
                            "name": "function1",
                            "type": "function"
                        }
                    },
                    "parameters": [
                        {
                            "isSpawn": true,
                            "nodeType": "variable",
                            "isLiteral": false,
                            "variableId": "6bcbabb6-47a7-401d-b3bb-48e55661d6e5",
                            "ownerNodeId": "d7c8f0a8-6575-405a-97cf-fb872f3839e0"
                        },
                        {
                            "isSpawn": false,
                            "nodeType": "variable",
                            "isLiteral": false,
                            "variableId": "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8",
                            "ownerNodeId": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec"
                        },
                        {
                            "isSpawn": false,
                            "nodeType": "variable",
                            "isLiteral": false,
                            "variableId": "obj",
                            "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517"
                        },
                        {
                            "type": "number",
                            "value": 4,
                            "nodeType": "value",
                            "isLiteral": true
                        }
                    ]
                },
                {
                    "id": "bfa5c2ed-1d0f-4aec-a2eb-cd19862b1f6b",
                    "nodeType": "workflow",
                    "type": "set",
                    "variables": {},
                    "parameters": [
                        {
                            "isSpawn": false,
                            "nodeType": "variable",
                            "isLiteral": false,
                            "variableId": "763f55ff-f741-4b0e-aba4-2a35a28eb9e8",
                            "ownerNodeId": "bd6cb688-8819-4284-8956-42647d1d3c08"
                        },
                        {
                            "nodeType": "list",
                            "isLiteral": false,
                            "itemType": "any",
                            "operation": "concat",
                            "parameters": [
                                {
                                    "isSpawn": false,
                                    "nodeType": "variable",
                                    "isLiteral": false,
                                    "variableId": "763f55ff-f741-4b0e-aba4-2a35a28eb9e8",
                                    "ownerNodeId": "bd6cb688-8819-4284-8956-42647d1d3c08"
                                },
                                {
                                    "nodeType": "list",
                                    "isLiteral": true,
                                    "itemType": "entity",
                                    "values": [
                                        {
                                            "isSpawn": false,
                                            "nodeType": "variable",
                                            "isLiteral": false,
                                            "variableId": "obj",
                                            "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517"
                                        }
                                    ]
                                }
                            ]
                        }
                    ],
                    "body": []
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
                    "ownerNodeId": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec"
                }
            ]
        }
    },
    {
        "node": {
            "id": "bd6cb688-8819-4284-8956-42647d1d3c08",
            "body": [],
            "type": "createVariable",
            "nodeType": "workflow",
            "variables": {
                "763f55ff-f741-4b0e-aba4-2a35a28eb9e8": {
                    "name": "colliders",
                    "type": {
                        "itemType": "entity",
                        "nodeType": "list"
                    }
                }
            },
            "parameters": [
                {
                    "isSpawn": true,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "763f55ff-f741-4b0e-aba4-2a35a28eb9e8",
                    "ownerNodeId": "bd6cb688-8819-4284-8956-42647d1d3c08"
                }
            ]
        }
    },
    {
        "node": {
            "id": "308c3992-6996-413a-94d9-81e9833d7552",
            "nodeType": "workflow",
            "type": "trigger",
            "variables": {},
            "parameters": [
                {
                    "nodeType": "value",
                    "isLiteral": true,
                    "type": "boolean",
                    "value": true
                }
            ],
            "body": [
                {
                    "id": "55eda10a-fd1b-409f-8aed-7a004a7f56dc",
                    "nodeType": "workflow",
                    "type": "loopOverList",
                    "variables": {
                        "378269a8-54de-4e0c-822b-84d5e9d23914": {
                            "name": "e1",
                            "type": "entity"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "55eda10a-fd1b-409f-8aed-7a004a7f56dc",
                            "variableId": "378269a8-54de-4e0c-822b-84d5e9d23914",
                            "isSpawn": true,
                            "isLiteral": false
                        },
                        {
                            "isSpawn": false,
                            "nodeType": "variable",
                            "isLiteral": false,
                            "variableId": "763f55ff-f741-4b0e-aba4-2a35a28eb9e8",
                            "ownerNodeId": "bd6cb688-8819-4284-8956-42647d1d3c08"
                        }
                    ],
                    "body": [
                        {
                            "id": "6a7631c5-5f71-4117-8224-b8d0d71fd48e",
                            "nodeType": "workflow",
                            "type": "loopOverList",
                            "variables": {
                                "96240793-b617-40d8-97cc-119e0e2e025e": {
                                    "name": "e2",
                                    "type": "entity"
                                }
                            },
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "6a7631c5-5f71-4117-8224-b8d0d71fd48e",
                                    "variableId": "96240793-b617-40d8-97cc-119e0e2e025e",
                                    "isSpawn": true,
                                    "isLiteral": false
                                },
                                {
                                    "isSpawn": false,
                                    "nodeType": "variable",
                                    "isLiteral": false,
                                    "variableId": "763f55ff-f741-4b0e-aba4-2a35a28eb9e8",
                                    "ownerNodeId": "bd6cb688-8819-4284-8956-42647d1d3c08"
                                }
                            ],
                            "body": [
                                {
                                    "id": "b7c44d59-0599-4e1a-a900-281ed6662573",
                                    "nodeType": "workflow",
                                    "type": "if",
                                    "variables": {},
                                    "parameters": [
                                        {
                                            "nodeType": "value",
                                            "isLiteral": false,
                                            "type": "boolean",
                                            "operation": "notEquals",
                                            "parameters": [
                                                {
                                                    "nodeType": "variable",
                                                    "ownerNodeId": "55eda10a-fd1b-409f-8aed-7a004a7f56dc",
                                                    "variableId": "378269a8-54de-4e0c-822b-84d5e9d23914.id",
                                                    "isSpawn": false,
                                                    "isLiteral": false
                                                },
                                                {
                                                    "nodeType": "variable",
                                                    "ownerNodeId": "6a7631c5-5f71-4117-8224-b8d0d71fd48e",
                                                    "variableId": "96240793-b617-40d8-97cc-119e0e2e025e.id",
                                                    "isSpawn": false,
                                                    "isLiteral": false
                                                }
                                            ]
                                        }
                                    ],
                                    "body": [
                                        {
                                            "id": "284c08bf-6111-4658-9aed-908229ab0d87",
                                            "nodeType": "workflow",
                                            "type": "ifTouching",
                                            "variables": {},
                                            "parameters": [
                                                {
                                                    "nodeType": "variable",
                                                    "ownerNodeId": "55eda10a-fd1b-409f-8aed-7a004a7f56dc",
                                                    "variableId": "378269a8-54de-4e0c-822b-84d5e9d23914",
                                                    "isSpawn": false,
                                                    "isLiteral": false
                                                },
                                                {
                                                    "nodeType": "variable",
                                                    "ownerNodeId": "6a7631c5-5f71-4117-8224-b8d0d71fd48e",
                                                    "variableId": "96240793-b617-40d8-97cc-119e0e2e025e",
                                                    "isSpawn": false,
                                                    "isLiteral": false
                                                }
                                            ],
                                            "body": [
                                                {
                                                    "id": "dd9aca9c-d748-4e4e-a286-1c99e7a57b8f",
                                                    "nodeType": "workflow",
                                                    "type": "moveObjectLeft",
                                                    "variables": {},
                                                    "parameters": [
                                                        {
                                                            "nodeType": "variable",
                                                            "ownerNodeId": "55eda10a-fd1b-409f-8aed-7a004a7f56dc",
                                                            "variableId": "378269a8-54de-4e0c-822b-84d5e9d23914",
                                                            "isSpawn": false,
                                                            "isLiteral": false
                                                        },
                                                        {
                                                            "nodeType": "value",
                                                            "isLiteral": true,
                                                            "type": "number",
                                                            "value": 20
                                                        }
                                                    ],
                                                    "body": []
                                                }
                                            ]
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    },
    {
        "node": {
            "id": "d5f56206-e797-410a-9919-f7ea996bf9f3",
            "nodeType": "workflow",
            "type": "set",
            "variables": {},
            "parameters": [
                {
                    "isSpawn": false,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "763f55ff-f741-4b0e-aba4-2a35a28eb9e8",
                    "ownerNodeId": "bd6cb688-8819-4284-8956-42647d1d3c08"
                },
                {
                    "nodeType": "list",
                    "isLiteral": true,
                    "itemType": "any",
                    "values": []
                }
            ],
            "body": []
        }
    },
    {
        "node": {
            "id": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
            "body": [
                {
                    "id": "9a35b5c1-7175-4344-9164-a48039f429dd",
                    "body": [
                        {
                            "id": "85ae41b8-7133-4b7c-99cb-43b88908c601",
                            "body": [],
                            "type": "moveObjectUp",
                            "nodeType": "workflow",
                            "variables": {
                                "a1b02283-7122-4c3b-9fe0-f400a621754e": {
                                    "name": "entity1",
                                    "type": "entity"
                                }
                            },
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "de65f1c2-0b72-498f-9312-3564d543054b",
                                    "isSpawn": false,
                                    "isLiteral": false
                                },
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "3d4a17c7-f4cd-4dbf-92d3-d545032cd723",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ]
                        }
                    ],
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "179cd660-79c2-4425-92b4-827b4b80630d": {
                            "name": "player1",
                            "type": "player"
                        },
                        "179cd660-79c2-4425-92b4-827b4b80630d.mouseDown": {
                            "name": "player1.mouseDown",
                            "type": "boolean"
                        },
                        "179cd660-79c2-4425-92b4-827b4b80630d.mousePosition": {
                            "name": "player1.mousePosition",
                            "type": "vector"
                        },
                        "179cd660-79c2-4425-92b4-827b4b80630d.cameraPosition": {
                            "name": "player1.cameraPosition",
                            "type": "vector"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                            "variableId": "c0b7e30e-7679-4ad9-83ea-692ade363118",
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
                    "id": "a45f0900-0e67-419a-95c2-8a20669586c8",
                    "body": [
                        {
                            "id": "1b3e5fa1-0317-47ad-a0d3-c9a1f6da12e1",
                            "body": [],
                            "type": "moveObjectLeft",
                            "nodeType": "workflow",
                            "variables": {
                                "076f6e75-0b52-4f10-ba1e-a2f6544532b4": {
                                    "name": "entity1",
                                    "type": "entity"
                                }
                            },
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "de65f1c2-0b72-498f-9312-3564d543054b",
                                    "isSpawn": false,
                                    "isLiteral": false
                                },
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "3d4a17c7-f4cd-4dbf-92d3-d545032cd723",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ]
                        }
                    ],
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "9aff43e5-5c03-4783-9d87-0a4350a850d7": {
                            "name": "player1",
                            "type": "player"
                        },
                        "9aff43e5-5c03-4783-9d87-0a4350a850d7.mouseDown": {
                            "name": "player1.mouseDown",
                            "type": "boolean"
                        },
                        "9aff43e5-5c03-4783-9d87-0a4350a850d7.mousePosition": {
                            "name": "player1.mousePosition",
                            "type": "vector"
                        },
                        "9aff43e5-5c03-4783-9d87-0a4350a850d7.cameraPosition": {
                            "name": "player1.cameraPosition",
                            "type": "vector"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                            "variableId": "c0b7e30e-7679-4ad9-83ea-692ade363118",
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
                    "id": "9454d85f-f089-4e37-bf6c-48693f4f68e4",
                    "body": [
                        {
                            "id": "a132d50a-e962-42a6-a9f5-c52d1ba9469b",
                            "body": [],
                            "type": "moveObjectDown",
                            "nodeType": "workflow",
                            "variables": {
                                "4fa70d62-8a0f-44ca-a539-76a697257d23": {
                                    "name": "entity1",
                                    "type": "entity"
                                }
                            },
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "de65f1c2-0b72-498f-9312-3564d543054b",
                                    "isSpawn": false,
                                    "isLiteral": false
                                },
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "3d4a17c7-f4cd-4dbf-92d3-d545032cd723",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ]
                        }
                    ],
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "ddfd3473-b55d-4e59-9c35-a2cf156f4ccb": {
                            "name": "player1",
                            "type": "player"
                        },
                        "ddfd3473-b55d-4e59-9c35-a2cf156f4ccb.mouseDown": {
                            "name": "player1.mouseDown",
                            "type": "boolean"
                        },
                        "ddfd3473-b55d-4e59-9c35-a2cf156f4ccb.mousePosition": {
                            "name": "player1.mousePosition",
                            "type": "vector"
                        },
                        "ddfd3473-b55d-4e59-9c35-a2cf156f4ccb.cameraPosition": {
                            "name": "player1.cameraPosition",
                            "type": "vector"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                            "variableId": "c0b7e30e-7679-4ad9-83ea-692ade363118",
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
                    "id": "e9e09d89-b334-46e6-9b25-bdc8739e115e",
                    "body": [
                        {
                            "id": "a232619a-9370-4cc8-b202-ebf9fd01381e",
                            "body": [],
                            "type": "moveObjectRight",
                            "nodeType": "workflow",
                            "variables": {
                                "97ef37c0-99d6-4de3-92cf-07ac65588d5b": {
                                    "name": "entity1",
                                    "type": "entity"
                                }
                            },
                            "parameters": [
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "de65f1c2-0b72-498f-9312-3564d543054b",
                                    "isSpawn": false,
                                    "isLiteral": false
                                },
                                {
                                    "nodeType": "variable",
                                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                                    "variableId": "3d4a17c7-f4cd-4dbf-92d3-d545032cd723",
                                    "isSpawn": false,
                                    "isLiteral": false
                                }
                            ]
                        }
                    ],
                    "type": "playerIsPressing",
                    "nodeType": "workflow",
                    "variables": {
                        "1f15df79-a331-431d-9b77-6c4f1fb0ad0e": {
                            "name": "player1",
                            "type": "player"
                        },
                        "1f15df79-a331-431d-9b77-6c4f1fb0ad0e.mouseDown": {
                            "name": "player1.mouseDown",
                            "type": "boolean"
                        },
                        "1f15df79-a331-431d-9b77-6c4f1fb0ad0e.mousePosition": {
                            "name": "player1.mousePosition",
                            "type": "vector"
                        },
                        "1f15df79-a331-431d-9b77-6c4f1fb0ad0e.cameraPosition": {
                            "name": "player1.cameraPosition",
                            "type": "vector"
                        }
                    },
                    "parameters": [
                        {
                            "nodeType": "variable",
                            "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                            "variableId": "c0b7e30e-7679-4ad9-83ea-692ade363118",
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
                    "id": "723c3294-6b73-4572-8558-b52630c5a9b5",
                    "name": "player",
                    "type": "player",
                    "isInput": true
                },
                {
                    "id": "c5dde2f6-8075-4115-8db3-bb4f496a9c4c",
                    "name": "entity",
                    "type": "entity",
                    "isInput": true
                },
                {
                    "id": "9a1c2423-10a2-49a2-897f-c51c74fab89c",
                    "name": "speed",
                    "type": "number",
                    "isInput": true
                }
            ],
            "nodeType": "workflow",
            "variables": {
                "b2e6deda-739d-4a54-89ec-7b8eb9c6a10b": {
                    "name": "WASD2",
                    "type": "function"
                },
                "c0b7e30e-7679-4ad9-83ea-692ade363118": {
                    "name": "player",
                    "type": "player"
                },
                "de65f1c2-0b72-498f-9312-3564d543054b": {
                    "name": "entity",
                    "type": "entity"
                },
                "3d4a17c7-f4cd-4dbf-92d3-d545032cd723": {
                    "name": "speed",
                    "type": "number"
                },
                "a705ffd2-0600-43ab-a2a4-97685557c87c": {
                    "name": "arg4",
                    "type": "number"
                }
            },
            "parameters": [
                {
                    "isSpawn": true,
                    "nodeType": "variable",
                    "isLiteral": false,
                    "variableId": "b2e6deda-739d-4a54-89ec-7b8eb9c6a10b",
                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8"
                },
                {
                    "nodeType": "variable",
                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                    "variableId": "c0b7e30e-7679-4ad9-83ea-692ade363118",
                    "isSpawn": true,
                    "isLiteral": false
                },
                {
                    "nodeType": "variable",
                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                    "variableId": "de65f1c2-0b72-498f-9312-3564d543054b",
                    "isSpawn": true,
                    "isLiteral": false
                },
                {
                    "nodeType": "variable",
                    "ownerNodeId": "3c399b40-6259-4e53-b3b3-467e37c0f3e8",
                    "variableId": "3d4a17c7-f4cd-4dbf-92d3-d545032cd723",
                    "isSpawn": true,
                    "isLiteral": false
                }
            ]
        }
    }
]
```

Current Output:
```ts
import _Multyx from "multyx";

function _randomUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8); // Ensures 'y' is 8, 9, A, or B
        return v.toString(16);
    });
}

type _BasePlayerSchema = {
	id: string;
	cameraPosition: { x: number, y: number };
	cameraRotation: number;
	cameraWidth: number;
	cameraHeight: number;
	mousePosition: { x: number, y: number };
	mouseDown: boolean;
};

type _BaseTeamSchema = {
	id: string;
	clients: _Multyx.Client[];
};

type _EntitySchema = {
	id: string;
	sprite: string;
	position: { x: number, y: number };
	forces: { x: number, y: number };
	width: number;
	height: number;
	angle: number;
};

type _Event = { delete: () => void };

class _Engine {
	private multyx: _Multyx.MultyxServer;

	private onJoinCallbacks: ((client: _Multyx.Client) => void)[] = [];
	private onUpdateCallbacks: (() => void)[] = [];
	public variables: { [key: string]: any } = {};

	stop() {}

	private players: { [key: string]: {
		client: _Multyx.Client;
		schema: _PlayerSchema;
	} } = {};

	private teams: { [key: string]: {
		team: _Multyx.MultyxTeam;
		schema: _BaseTeamSchema;
	} } = {};

	private proxifyShared(schema: { _shared: Object, [key: string | symbol]: any }): unknown {
		return new Proxy(schema, {
			get(target, prop) {
				if(prop in target) return target[prop];
				return target._shared[prop];
			},
			set(target, prop, value) {
				if(prop in target) {
					target[prop] = value;
				} else {
					target._shared[prop] = value;
				}
				return true;
			},
		});
	}

	private runForAnyClient(callback: (client: _Multyx.Client) => (() => void) | void) {
		const stoppers = new Map<string, () => void>();
		const wrappedCallback = (client: _Multyx.Client) => {
			const stopper = callback(client);
			if(typeof stopper === "function") stoppers.set(client.uuid, stopper);
		};
		this.multyx.all.clients.forEach(wrappedCallback);
		this.onJoinCallbacks.push(wrappedCallback);

		return () => {
			const index = this.onJoinCallbacks.indexOf(wrappedCallback);
			if(index !== -1) this.onJoinCallbacks.splice(index, 1);
			stoppers.forEach(s => s());
			stoppers.clear();
		};
	}

	constructor() {
		this.multyx = new _Multyx.MultyxServer(() => {
			console.log("Game started at " + new Date().toISOString());
		});

		this.multyx.on(_Multyx.Events.Connect, (client) => {
			client.self.schema = {
				cameraPosition: { x: 0, y: 0 },
				cameraRotation: 0,
				cameraWidth: 160,
				cameraHeight: 80,
			};
			client.self.objects = {};
			this.multyx.all.addClient(client);

			this.players[client.uuid] = {
				client,
				schema: this.proxifyShared({
					_shared: client.self.schema,
					id: client.uuid,
					mousePosition: client.controller.state.mouse,
					get mouseDown() { return client.controller.state.mouse.down },
				}) as _PlayerSchema
			}

			this.onJoinCallbacks.forEach(callback => callback(client));
		});

		this.multyx.all.self.schema = {};
		this.multyx.all.self.objects = {};

		const all = this.multyx.all;
		this.teams[all.uuid] = {
			team: all,
			schema: this.proxifyShared({
				_shared: all.self.schema,
				id: all.uuid,
				get clients() { return all.clients },
			}) as _BaseTeamSchema,
		}
	}

	registerEntity(sprite: string) {
		return {
			id: _randomUUID(),
			sprite,
			position: { x: 0, y: 0 },
			forces: { x: 0, y: 0 },
			width: 10,
			height: 10,
			angle: 0,
		}
	}

	registerTeam(name: string) {
		const team = new _Multyx.MultyxTeam(name);
		team.self.schema = {};
		team.self.objects = {};

		this.teams[team.uuid] = {
			team,
			schema: this.proxifyShared({
				_shared: team.self.schema,
				id: team.uuid,
				get clients() { return team.clients },
			}) as _BaseTeamSchema,
		};
		return this.teams[team.uuid].schema;
	}

	trigger(condition: () => boolean, callback: () => void) {
		const event = this.multyx.on(_Multyx.Events.Update, () => {
			if(condition()) callback();
		});
		return () => event.delete();
	}

	whileEntityExists(entity: _EntitySchema | undefined, callback: (entity: _EntitySchema) => void) {
        const id = entity?.id;
		const event = id ? this.multyx.on(_Multyx.Events.Update, () => {
            if(this.multyx.all.self.objects[id]) {
                callback(this.multyx.all.self.objects[id]);
            }
        }) : this.multyx.on(_Multyx.Events.Update, () => {
            for(const entity of this.multyx.all.self.objects.values()) callback(entity);
        });
		return () => event.delete();
	}

	playerJoin(player: _PlayerSchema | undefined, callback: (player: _PlayerSchema) => void) {
		if(player) return () => {}; // doesn't make sense to join a player already in the game

		const event = this.multyx.on(_Multyx.Events.Connect, (client) => callback(this.players[client.uuid].schema));
		return () => event.delete();
	}

	playerLeave(player: _PlayerSchema | undefined, callback: (player: _PlayerSchema) => void) {
		const event = this.multyx.on(_Multyx.Events.Disconnect, (client) => {
			if(player) {
				if(player.id === client.uuid) callback(player);
			} else {
				callback(this.players[client.uuid].schema)
			}
		});
		return () => event.delete();
	}

	playerClicks(player: _PlayerSchema | undefined, callback: (player: _PlayerSchema) => void) {
		if(player) {
			const event = this.players[player.id].client.controller.listenTo(_Multyx.Input.MouseDown, () => callback(player)) as unknown as _Event;
			return () => event.delete();
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(_Multyx.Input.MouseDown, () => {
					const schema = this.players[client.uuid]?.schema;
					if(schema) callback(schema);
				}) as unknown as _Event;
				return () => event.delete();
			});
		}
	}

	playerMouseMove(player: _PlayerSchema | undefined, callback: (player: _PlayerSchema) => void) {
		if(player) {
			const event = this.players[player.id].client.controller.listenTo(_Multyx.Input.MouseMove, () => callback(player)) as unknown as _Event;
			return () => event.delete();
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(_Multyx.Input.MouseMove, () => {
					const schema = this.players[client.uuid]?.schema;
					if(schema) callback(schema);
				}) as unknown as _Event;
				return () => event.delete();
			});
		}
	}

	playerKeyPress(player: _PlayerSchema | undefined, key: string, callback: (player: _PlayerSchema) => void) {
		if(key.length === 1) key = key.toLowerCase();
		if(player) {
			const event = this.players[player.id].client.controller.listenTo(key, (state) => {
				if(!state.keys[key]) return;
				callback(player);
			}) as unknown as _Event;
			return () => event.delete();
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(key, (state) => {
					if(!state.keys[key]) return;
					callback(this.players[client.uuid].schema);
				}) as unknown as _Event;
				return () => event.delete();
			});
		}
	}

	playerKeyRelease(player: _PlayerSchema | undefined, key: string, callback: (player: _PlayerSchema) => void) {
		if(key.length === 1) key = key.toLowerCase();
		if(player) {
			const event = this.players[player.id].client.controller.listenTo(key, (state) => {
				if(state.keys[key]) return;
				callback(player);
			}) as unknown as _Event;
			return () => event.delete();
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(key, (state) => {
					if(state.keys[key]) return;
					callback(this.players[client.uuid].schema);
				}) as unknown as _Event;
				return () => event.delete();
			});
		}
	}

	playerIsPressing(player: _PlayerSchema | undefined, key: string, callback: (player: _PlayerSchema) => void) {
		if(key.length === 1) key = key.toLowerCase();

		if(player) {
			this.players[player.id].client.controller.listenTo(key);
			const event = this.multyx.on(_Multyx.Events.Update, () => {
				if(this.players[player.id].client.controller.state.keys[key]) {
					callback(player);
				}
			});
			return () => event.delete();
		} else {
			return this.runForAnyClient(client => {
				client.controller.listenTo(key);
				const event = this.multyx.on(_Multyx.Events.Update, () => {
					if(client.controller.state.keys[key]) {
						callback(this.players[client.uuid].schema);
					}
				});
				return () => event.delete();
			});
		};
	}

	playerClicksOn(player: _PlayerSchema | undefined, object: _EntitySchema, callback: (player: _PlayerSchema) => void) {
		if(player) {
			const client = this.players[player.id].client;
			const event = client.controller.listenTo(_Multyx.Input.MouseDown, () => {
				if(client.controller.state.mouse.x >= object.position.x && client.controller.state.mouse.x <= object.position.x + object.width &&
					client.controller.state.mouse.y >= object.position.y && client.controller.state.mouse.y <= object.position.y + object.height) {
					callback(player);
				}
			}) as unknown as _Event;
			return () => event.delete();
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(_Multyx.Input.MouseDown, () => {
					if(client.controller.state.mouse.x >= object.position.x && client.controller.state.mouse.x <= object.position.x + object.width &&
						client.controller.state.mouse.y >= object.position.y && client.controller.state.mouse.y <= object.position.y + object.height) {
						callback(this.players[client.uuid].schema);
					}
				}) as unknown as _Event;
				return () => event.delete();
			});	
		}
	}

	private _isTouching(a: _EntitySchema, b: _EntitySchema) {
		return Math.abs(a.position.x - b.position.x) < (a.width + b.width) / 2 &&
			   Math.abs(a.position.y - b.position.y) < (a.height + b.height) / 2;
	}

	whenStartsTouching(entity1: _EntitySchema | undefined, entity2: _EntitySchema | undefined, callback: () => void) {
		if(!entity1 || !entity2) return () => {};
		let wasTouching = this._isTouching(entity1, entity2);
		const event = this.multyx.on(_Multyx.Events.Update, () => {
			const isTouching = this._isTouching(entity1, entity2);
			if(isTouching && !wasTouching) {
				callback();
			}
			wasTouching = isTouching;
		});
		return () => event.delete();
	}

	async loopFor(times: number, callback: () => void) {
		for(let i = 0; i < times; i++) await callback();
	}

	async loopOverPlayers(_player: any, callback: (player: _PlayerSchema) => void) {
		for (const client of this.multyx.all.clients) {
			const schema = this.players[client.uuid]?.schema;
			if(schema) await callback(schema);
		}
	}

	async loopForIndex(_index: any, start: number, end: number, callback: (index: number) => void) {
		if(start < end) for(let i = start; i < end; i++) await callback(i);
		else for(let i = start; i > end; i--) await callback(i);
	}

	async loopWhile(condition: () => boolean, callback: () => void) {
		while(condition()) await callback();
	}

	async loopOverList(_item: any, list: any[], callback: (item: any) => void) {
		for(const item of list) await callback(item);
	}

	async if(condition: () => boolean, callback: () => void) {
		if(condition()) await callback();
	}

	async ifTouching(entity1: _EntitySchema | undefined, entity2: _EntitySchema | undefined, callback: () => void) {
		if(!entity1 || !entity2) return;
		if(this._isTouching(entity1, entity2)) await callback();
	}

	waitForSeconds(seconds: number) {
		return new Promise<void>(resolve => setTimeout(resolve, seconds * 1000));
	}

	waitForMilliseconds(milliseconds: number) {
		return new Promise<void>(resolve => setTimeout(resolve, milliseconds));
	}

	waitUntil(condition: () => boolean) {
		return new Promise<void>(resolve => {
			const event = this.multyx.on(_Multyx.Events.Update, () => {
				if(condition()) {
					event.delete();
					resolve();
				}
			});
		});
	}

	create(entity: _EntitySchema, params: { [key: string]: any }) {
		const id = _randomUUID();
		const obj = {
			id,
			sprite: entity.sprite,
			position: params.position ?? { x: 0, y: 0 },
			forces: { x: 0, y: 0 },
			width: params.width ?? entity.width,
			height: params.height ?? entity.height,
			angle: params.angle ?? entity.angle,
			...params,
		};

		this.multyx.all.self.objects[id] = obj;
		const multyxObj = this.multyx.all.self.objects[id];
		this.multyx.on(_Multyx.Events.Update, () => {
			multyxObj.position.x += multyxObj.forces.x * this.multyx.deltaTime;
			multyxObj.position.y += multyxObj.forces.y * this.multyx.deltaTime;
		})

		return this.multyx.all.self.objects[id];
	}

	destroy(object: _EntitySchema) {
		delete this.multyx.all.self.objects[object.id];
	}

	moveObject(object: _EntitySchema, position: { x: number, y: number }) {
		object.position = position;
	}

	moveObjectLeft = (object: _EntitySchema, units: number) => object.position.x -= units;
	moveObjectRight = (object: _EntitySchema, units: number) => object.position.x += units;
	moveObjectUp = (object: _EntitySchema, units: number) => object.position.y += units;
	moveObjectDown = (object: _EntitySchema, units: number) => object.position.y -= units;

	rotateObject(object: _EntitySchema, degrees: number) {
		object.angle += degrees;
	}

	rotateObjectTo(object: _EntitySchema, degrees: number) {
		object.angle = degrees;
	}

	faceObject(object: _EntitySchema, target: { x: number, y: number }) {
		object.angle = Math.atan2(target.y - object.position.y, target.x - object.position.x) * (180 / Math.PI);
	}

	moveObjectDirection(object: _EntitySchema, units: number, direction: { x: number, y: number }) {
		const angle = Math.atan2(direction.y, direction.x);
		object.position.x += units * Math.cos(angle);
		object.position.y += units * Math.sin(angle);
	}
	
	cameraFollow(player: _PlayerSchema | undefined, object: _EntitySchema) {
		const obj = object.position as unknown as _Multyx.MultyxObject<{ x: number, y: number }>;
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => {
			player.cameraPosition.x = object.position.x;
			player.cameraPosition.y = object.position.y;
		});
		obj.onWrite("x", value => players.forEach(player => player.cameraPosition.x = value));
		obj.onWrite("y", value => players.forEach(player => player.cameraPosition.y = value));
	}

	cameraLookAt(player: _PlayerSchema | undefined, object: _EntitySchema) {
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => player.cameraPosition.x = object.position.x);
		players.forEach(player => player.cameraPosition.y = object.position.y);
	}

	cameraZoom(player: _PlayerSchema | undefined, amount: number) {
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => player.cameraWidth *= amount);
		players.forEach(player => player.cameraHeight *= amount);
	}

	cameraSetPosition(player: _PlayerSchema | undefined, position: { x: number, y: number }) {
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => player.cameraPosition = position);
	}
}

const _operations = {
	number: {
		add: (a: number, b: number) => a + b,
		subtract: (a: number, b: number) => a - b,
		multiply: (a: number, b: number) => a * b,
		divide: (a: number, b: number) => a / b,
		modulo: (a: number, b: number) => a % b,
		round: (a: number) => Math.round(a),
		abs: (a: number) => Math.abs(a),
		floor: (a: number) => Math.floor(a),
		ceil: (a: number) => Math.ceil(a),
		sqrt: (a: number) => Math.sqrt(a),
		power: (a: number, b: number) => Math.pow(a, b),
		sin: (a: number) => Math.sin(a * Math.PI / 180),
		cos: (a: number) => Math.cos(a * Math.PI / 180),
		toNumber: (a: any) => Number(a),
		random: (min: number, max: number) => Math.random() * (max - min) + min,
		randomInt: (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min,
		getDirection: (x: number, y: number) => Math.atan2(y, x),
		getX: (v: { x: number; y: number }) => v.x,
		getY: (v: { x: number; y: number }) => v.y,
		distance: (v1: { x: number; y: number }, v2: { x: number; y: number }) => Math.sqrt((v1.x - v2.x) ** 2 + (v1.y - v2.y) ** 2),
		length: (list: any[]) => list.length,
		magnitude: (v: { x: number; y: number }) => Math.sqrt(v.x ** 2 + v.y ** 2),
	},
	string: {
		concat: (a: string, b: string) => a + b,
		substring: (s: string, start: number, end: number) => s.substring(start, end),
		toString: (a: any) => String(a),
		getId: (obj: { id: string }) => obj.id,
	},
	boolean: {
		and: (a: any, b: any): boolean => a && b,
		or: (a: any, b: any): boolean => a || b,
		not: (a: any): boolean => !a,
		equals: (a: any, b: any): boolean => a == b,
		notEquals: (a: any, b: any): boolean => a != b,
		greaterThan: (a: any, b: any): boolean => a > b,
		lessThan: (a: any, b: any): boolean => a < b,
		toBoolean: (a: any): boolean => !!a,
		contains: (list: any[], item: any): boolean => list.includes(item),
	},
	vector: {
		vector: (x: number, y: number) => ({ x, y }),
		add: (v1: { x: number; y: number }, v2: { x: number; y: number }) => ({ x: v1.x + v2.x, y: v1.y + v2.y }),
		subtract: (v1: { x: number; y: number }, v2: { x: number; y: number }) => ({ x: v1.x - v2.x, y: v1.y - v2.y }),
		multiply: (v: { x: number; y: number }, n: number) => ({ x: v.x * n, y: v.y * n }),
		divide: (v: { x: number; y: number }, n: number) => ({ x: v.x / n, y: v.y / n }),
		randomVectorCircle: (radius: number) => {
			const angle = Math.random() * Math.PI * 2;
			const r = Math.sqrt(Math.random()) * radius;
			return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
		},
		normalize: (v: { x: number; y: number }) => {
			const mag = Math.sqrt(v.x ** 2 + v.y ** 2);
			return mag === 0 ? { x: 0, y: 0 } : { x: v.x / mag, y: v.y / mag };
		},
		getPosition: (obj: { position: { x: number; y: number } }) => obj.position,
	},
	list: {
		concat: (a: any[], b: any[]) => a.concat(b),
		slice: (list: any[], start: number, end: number) => list.slice(start, end),
	},
	team: {},
	entity: {},
	player: {},
	agent: {},
	any: {},
	function: {},
};

const _baseEngine = new _Engine();
const _engine = _baseEngine;

function listenerProxy(engine: _Engine) {
	const _stoppers: (() => void)[] = [];
	return new Proxy(engine, {
		get(target, prop) {
			if(prop === "_stoppers") return _stoppers;
			if(prop === "stop") return () => {
				_stoppers.forEach(s => s());
				_stoppers.length = 0;
			};
			const value = (target as any)[prop];
			if(typeof value === "function") {
				return (...args: any[]) => {
					const res = value.apply(target, args);
					if(typeof res === "function") _stoppers.push(res);
					return res;
				};
			}
			return value;
		},
	}) as _Engine & { _stoppers: (() => void)[], stop: () => void };
}

/* START GENERATED CODE */
type _PlayerSchema = _BasePlayerSchema & Partial<{  }>;
_engine.variables["99d62973-5711-4bbb-842d-fd3b76a89d1f"] = _engine.registerEntity("99d62973-5711-4bbb-842d-fd3b76a89d1f");
_engine.playerJoin(undefined, async (ff12e28dF22a4f9b8fe1Ff7d482918c8) => {
	_engine.variables["ff12e28d-f22a-4f9b-8fe1-ff7d482918c8"] = ff12e28dF22a4f9b8fe1Ff7d482918c8;
	_engine.variables["obj"] = _engine.create(_engine.variables["99d62973-5711-4bbb-842d-fd3b76a89d1f"], { "33a21d10-066f-4dbf-8588-80394381b2f6": _operations.vector.vector(0, 0) });
	_engine.variables["6bcbabb6-47a7-401d-b3bb-48e55661d6e5"] = await _engine.variables["3c399b40-6259-4e53-b3b3-467e37c0f3e8"]({ "1aa9166a-1cc8-476b-812d-c49afd4e8da9": _engine.variables["ff12e28d-f22a-4f9b-8fe1-ff7d482918c8"], "d7b76af9-71b1-40da-a6ff-9289f4c1983a": _engine.variables["obj"], "d80f186c-81a0-47e9-9352-d13610dcb308": 4 });
	_engine.variables["763f55ff-f741-4b0e-aba4-2a35a28eb9e8"] = _operations.list.concat(_engine.variables["763f55ff-f741-4b0e-aba4-2a35a28eb9e8"], [_engine.variables["obj"]]);
});
_engine.variables["763f55ff-f741-4b0e-aba4-2a35a28eb9e8"];
_engine.trigger(() => true, async () => {
	
	await _engine.loopOverList(undefined, _engine.variables["763f55ff-f741-4b0e-aba4-2a35a28eb9e8"], async (a854de4e0c822b84d5e9d23914) => {
		_engine.variables["378269a8-54de-4e0c-822b-84d5e9d23914"] = a854de4e0c822b84d5e9d23914;
		await _engine.loopOverList(undefined, _engine.variables["763f55ff-f741-4b0e-aba4-2a35a28eb9e8"], async (B61740d897cc119e0e2e025e) => {
			_engine.variables["96240793-b617-40d8-97cc-119e0e2e025e"] = B61740d897cc119e0e2e025e;
			await _engine.if(() => _operations.boolean.notEquals(_engine.variables["378269a8-54de-4e0c-822b-84d5e9d23914"].id, _engine.variables["96240793-b617-40d8-97cc-119e0e2e025e"].id), async () => {
				
				await _engine.ifTouching(_engine.variables["378269a8-54de-4e0c-822b-84d5e9d23914"], _engine.variables["96240793-b617-40d8-97cc-119e0e2e025e"], async () => {
					
					_engine.moveObjectLeft(_engine.variables["378269a8-54de-4e0c-822b-84d5e9d23914"], 20);
				});
			});
		});
	});
});
_engine.variables["763f55ff-f741-4b0e-aba4-2a35a28eb9e8"] = [];
_engine.variables["3c399b40-6259-4e53-b3b3-467e37c0f3e8"] = _engine.variables["b2e6deda-739d-4a54-89ec-7b8eb9c6a10b"] = async function WASD2(args: { [key: string]: any }, WASD2: { [key: string]: any } = {}) {
	const _engine = listenerProxy(_baseEngine);
	_engine.variables["723c3294-6b73-4572-8558-b52630c5a9b5"] = args["723c3294-6b73-4572-8558-b52630c5a9b5"]; WASD2["723c3294-6b73-4572-8558-b52630c5a9b5"] = _engine.variables["723c3294-6b73-4572-8558-b52630c5a9b5"];
	_engine.variables["c5dde2f6-8075-4115-8db3-bb4f496a9c4c"] = args["c5dde2f6-8075-4115-8db3-bb4f496a9c4c"]; WASD2["c5dde2f6-8075-4115-8db3-bb4f496a9c4c"] = _engine.variables["c5dde2f6-8075-4115-8db3-bb4f496a9c4c"];
	_engine.variables["9a1c2423-10a2-49a2-897f-c51c74fab89c"] = args["9a1c2423-10a2-49a2-897f-c51c74fab89c"]; WASD2["9a1c2423-10a2-49a2-897f-c51c74fab89c"] = _engine.variables["9a1c2423-10a2-49a2-897f-c51c74fab89c"];
	_engine.playerIsPressing(_engine.variables["c0b7e30e-7679-4ad9-83ea-692ade363118"], "W", async () => {
		
		_engine.moveObjectUp(_engine.variables["de65f1c2-0b72-498f-9312-3564d543054b"], _engine.variables["3d4a17c7-f4cd-4dbf-92d3-d545032cd723"]);
	});
	_engine.playerIsPressing(_engine.variables["c0b7e30e-7679-4ad9-83ea-692ade363118"], "A", async () => {
		
		_engine.moveObjectLeft(_engine.variables["de65f1c2-0b72-498f-9312-3564d543054b"], _engine.variables["3d4a17c7-f4cd-4dbf-92d3-d545032cd723"]);
	});
	_engine.playerIsPressing(_engine.variables["c0b7e30e-7679-4ad9-83ea-692ade363118"], "S", async () => {
		
		_engine.moveObjectDown(_engine.variables["de65f1c2-0b72-498f-9312-3564d543054b"], _engine.variables["3d4a17c7-f4cd-4dbf-92d3-d545032cd723"]);
	});
	_engine.playerIsPressing(_engine.variables["c0b7e30e-7679-4ad9-83ea-692ade363118"], "D", async () => {
		
		_engine.moveObjectRight(_engine.variables["de65f1c2-0b72-498f-9312-3564d543054b"], _engine.variables["3d4a17c7-f4cd-4dbf-92d3-d545032cd723"]);
	});
	return {
		stop: () => _engine.stop()
	};
}
```