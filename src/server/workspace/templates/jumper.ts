export const JumperTemplate = {
    "configuration": {
        "gameId": 69,
        "version": "ts not matter tqt mdr"
    },
    "workspaceNodes": [
        {
            "workspaceId": 69,
            "nodeId": "99d62973-5711-4bbb-842d-fd3b76a89d1f",
            "node": {
                "id": "99d62973-5711-4bbb-842d-fd3b76a89d1f",
                "node": {
                    "id": "99d62973-5711-4bbb-842d-fd3b76a89d1f",
                    "name": "Character"
                },
                "nodeType": "entity"
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "aabed466-fdc1-44dc-865d-eee1061c0e10",
            "node": {
                "id": "aabed466-fdc1-44dc-865d-eee1061c0e10",
                "node": {
                    "id": "aabed466-fdc1-44dc-865d-eee1061c0e10",
                    "name": "Player",
                    "schema": {
                        "score": {
                            "id": null,
                            "type": "number",
                            "description": ""
                        },
                        "isDead": {
                            "id": null,
                            "type": "boolean",
                            "description": ""
                        }
                    }
                },
                "nodeType": "player"
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "205ab783-1163-4941-9896-6358fb98e4dd",
            "node": {
                "id": "205ab783-1163-4941-9896-6358fb98e4dd",
                "node": {
                    "id": "205ab783-1163-4941-9896-6358fb98e4dd",
                    "name": "BlackBox"
                },
                "nodeType": "entity"
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "ee03e11a-1334-4c0d-aab3-6a28c417b9e9",
            "node": {
                "id": "ee03e11a-1334-4c0d-aab3-6a28c417b9e9",
                "body": [],
                "type": "createVariable",
                "nodeType": "workflow",
                "variables": {
                    "2f453afa-253c-4e66-b080-cec14a0fccad": {
                        "name": "characters",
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
                        "variableId": "2f453afa-253c-4e66-b080-cec14a0fccad",
                        "ownerNodeId": "ee03e11a-1334-4c0d-aab3-6a28c417b9e9"
                    },
                    {
                        "values": [],
                        "itemType": "any",
                        "nodeType": "list",
                        "isLiteral": true
                    }
                ]
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec",
            "node": {
                "id": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec",
                "body": [
                    {
                        "id": "b5f59168-8318-4ef7-a78e-8a8bd1895978",
                        "body": [],
                        "type": "set",
                        "nodeType": "workflow",
                        "variables": {},
                        "parameters": [
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8.score",
                                "ownerNodeId": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec"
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
                        "id": "c4feb204-fee0-4bce-871a-3be06b7b4661",
                        "body": [],
                        "type": "createUi",
                        "metadata": "c552e781-9ae4-44b6-8081-1c918b4821a4",
                        "nodeType": "workflow",
                        "variables": {
                            "e70be0e0-a868-448d-b9b0-ae05ccb08efe": {
                                "name": "score",
                                "type": "ui"
                            }
                        },
                        "parameters": [
                            {
                                "isSpawn": true,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "e70be0e0-a868-448d-b9b0-ae05ccb08efe",
                                "ownerNodeId": "c4feb204-fee0-4bce-871a-3be06b7b4661"
                            }
                        ]
                    },
                    {
                        "id": "21e41698-49e5-4a83-9d4f-b72edbd1045c",
                        "body": [],
                        "type": "anchorUi",
                        "nodeType": "workflow",
                        "variables": {},
                        "parameters": [
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "e70be0e0-a868-448d-b9b0-ae05ccb08efe",
                                "ownerNodeId": "c4feb204-fee0-4bce-871a-3be06b7b4661"
                            },
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "obj",
                                "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517"
                            }
                        ]
                    },
                    {
                        "id": "82f0dd01-0f30-4a04-b8ad-1f375b7a500c",
                        "body": [],
                        "type": "setUiPosition",
                        "nodeType": "workflow",
                        "variables": {},
                        "parameters": [
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "e70be0e0-a868-448d-b9b0-ae05ccb08efe",
                                "ownerNodeId": "c4feb204-fee0-4bce-871a-3be06b7b4661"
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
                                        "value": 10,
                                        "nodeType": "value",
                                        "isLiteral": true
                                    }
                                ]
                            }
                        ]
                    },
                    {
                        "id": "49ae302a-9774-4a91-b0b2-948d33185f7a",
                        "body": [],
                        "type": "linkUiText",
                        "nodeType": "workflow",
                        "variables": {},
                        "parameters": [
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "e70be0e0-a868-448d-b9b0-ae05ccb08efe",
                                "ownerNodeId": "c4feb204-fee0-4bce-871a-3be06b7b4661"
                            },
                            {
                                "type": "string",
                                "nodeType": "value",
                                "isLiteral": false,
                                "operation": "toString",
                                "parameters": [
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "ff12e28d-f22a-4f9b-8fe1-ff7d482918c8.score",
                                        "ownerNodeId": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec"
                                    }
                                ]
                            }
                        ]
                    },
                    {
                        "id": "e8559674-c858-4ee1-a217-c417e3eb5a92",
                        "nodeType": "workflow",
                        "type": "waitForMilliseconds",
                        "variables": {},
                        "parameters": [
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 800
                            }
                        ],
                        "body": []
                    },
                    {
                        "id": "6a94334f-5805-4e14-9b46-682d8208b4f8",
                        "body": [],
                        "type": "addToList",
                        "nodeType": "workflow",
                        "variables": {},
                        "parameters": [
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "obj",
                                "ownerNodeId": "0931786b-f230-4b66-a5b8-acbb73dc9517"
                            },
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "2f453afa-253c-4e66-b080-cec14a0fccad",
                                "ownerNodeId": "ee03e11a-1334-4c0d-aab3-6a28c417b9e9"
                            }
                        ]
                    },
                    {
                        "id": "962636f0-87a7-4e19-9c98-488081ea0018",
                        "body": [],
                        "type": "start",
                        "schema": [
                            {
                                "id": "1925a21c-5938-4128-b5d4-42559e3bf408",
                                "name": "player",
                                "type": "player",
                                "isInput": true
                            },
                            {
                                "id": "efaea93d-6665-42c7-834e-490c78a928cb",
                                "name": "character",
                                "type": "entity",
                                "isInput": true
                            },
                            {
                                "id": "a89b678e-3b65-4145-a02e-e38aecb042b0",
                                "name": "score",
                                "type": "ui",
                                "isInput": true
                            }
                        ],
                        "metadata": "2a4998dc-7082-4133-b008-f1f204549b7b",
                        "nodeType": "workflow",
                        "variables": {
                            "97a90689-37e8-42e3-9adc-98a32259ef2a": {
                                "name": "JumpMechanism",
                                "type": "function"
                            }
                        },
                        "parameters": [
                            {
                                "isSpawn": true,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "97a90689-37e8-42e3-9adc-98a32259ef2a",
                                "ownerNodeId": "962636f0-87a7-4e19-9c98-488081ea0018"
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
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "e70be0e0-a868-448d-b9b0-ae05ccb08efe",
                                "ownerNodeId": "c4feb204-fee0-4bce-871a-3be06b7b4661"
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
                        "ownerNodeId": "235c64e7-4623-49c6-a0d2-a7ca2854a3ec"
                    }
                ]
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "c552e781-9ae4-44b6-8081-1c918b4821a4",
            "node": {
                "id": "c552e781-9ae4-44b6-8081-1c918b4821a4",
                "node": {
                    "id": "c552e781-9ae4-44b6-8081-1c918b4821a4",
                    "name": "Score",
                    "text": "Score",
                    "type": "text",
                    "color": "#000",
                    "width": 240,
                    "height": 80,
                    "padding": 8,
                    "fontSize": 24,
                    "fontFamily": "Arial",
                    "borderRadius": 8,
                    "backgroundColor": "#fff"
                },
                "nodeType": "ui"
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "0f0675f6-9572-485b-a7bf-febbcd274ba4",
            "node": {
                "id": "0f0675f6-9572-485b-a7bf-febbcd274ba4",
                "body": [
                    {
                        "id": "2fe86b85-5a7f-4a91-82ed-06ea0b146b83",
                        "body": [
                            {
                                "id": "0143c331-3773-4829-91fe-b86db10d71bc",
                                "nodeType": "workflow",
                                "type": "start",
                                "variables": {
                                    "5f21529b-3ab2-44a5-96c8-883d24cc6648": {
                                        "name": "function1",
                                        "type": "function"
                                    }
                                },
                                "parameters": [
                                    {
                                        "nodeType": "variable",
                                        "ownerNodeId": "0143c331-3773-4829-91fe-b86db10d71bc",
                                        "variableId": "5f21529b-3ab2-44a5-96c8-883d24cc6648",
                                        "isSpawn": true,
                                        "isLiteral": false
                                    }
                                ],
                                "body": [],
                                "metadata": "d97eee49-c261-4603-9d0b-47a7ab8f02b3"
                            }
                        ],
                        "type": "loopEverySeconds",
                        "nodeType": "workflow",
                        "variables": {},
                        "parameters": [
                            {
                                "type": "number",
                                "value": 3,
                                "nodeType": "value",
                                "isLiteral": true
                            }
                        ]
                    },
                    {
                        "id": "8b184972-8aa1-47c7-93eb-6989a3485e07",
                        "nodeType": "workflow",
                        "type": "create",
                        "variables": {
                            "c0f044c4-0e6b-43ed-8348-fdebfac2bb78": {
                                "name": "bg",
                                "type": "entity"
                            },
                            "c0f044c4-0e6b-43ed-8348-fdebfac2bb78.position": {
                                "name": "bg.position",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "8b184972-8aa1-47c7-93eb-6989a3485e07",
                                "variableId": "c0f044c4-0e6b-43ed-8348-fdebfac2bb78",
                                "isSpawn": true,
                                "isLiteral": false
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": false,
                                "type": "vector",
                                "operation": "vector",
                                "parameters": [
                                    {
                                        "nodeType": "value",
                                        "isLiteral": true,
                                        "type": "number",
                                        "value": 0
                                    },
                                    {
                                        "nodeType": "value",
                                        "isLiteral": true,
                                        "type": "number",
                                        "value": 0
                                    }
                                ]
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 200
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 100
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": -1
                            }
                        ],
                        "body": [],
                        "schema": [
                            {
                                "id": "048a1bb3-c99e-49a0-85b5-28b3e387e3cc",
                                "name": "position",
                                "type": "vector",
                                "isInput": true
                            },
                            {
                                "id": "1b930713-1bee-46ac-bd66-efa3ff54799c",
                                "name": "width",
                                "type": "number",
                                "isInput": true
                            },
                            {
                                "id": "4e96bd9f-cb2d-4f88-9467-e157cd6ba156",
                                "name": "height",
                                "type": "number",
                                "isInput": true
                            },
                            {
                                "id": "ea294203-d63e-4d20-8ab6-f7cbc2191ce4",
                                "name": "layer",
                                "type": "number",
                                "isInput": true
                            }
                        ],
                        "metadata": "b2a5e6fb-eab4-4611-9c72-f9d6900b7f0c"
                    }
                ],
                "type": "gameStart",
                "nodeType": "workflow",
                "variables": {},
                "parameters": []
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a",
            "node": {
                "id": "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a",
                "body": [],
                "type": "createVariable",
                "nodeType": "workflow",
                "variables": {
                    "492c585d-1ec4-48b2-8f2e-bd79975dd1a1": {
                        "name": "blocks",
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
                        "variableId": "492c585d-1ec4-48b2-8f2e-bd79975dd1a1",
                        "ownerNodeId": "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a"
                    },
                    {
                        "values": [],
                        "itemType": "any",
                        "nodeType": "list",
                        "isLiteral": true
                    }
                ]
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "48864825-77f5-4649-afb6-c9f449b16d07",
            "node": {
                "id": "48864825-77f5-4649-afb6-c9f449b16d07",
                "body": [
                    {
                        "id": "e5b1bee0-5f6b-44ca-aedb-a5d973bf50a8",
                        "body": [
                            {
                                "id": "b4b24153-c96c-499b-a978-12d765024a11",
                                "body": [],
                                "type": "addTo",
                                "nodeType": "workflow",
                                "variables": {},
                                "parameters": [
                                    {
                                        "type": "number",
                                        "value": 1,
                                        "nodeType": "value",
                                        "isLiteral": true
                                    },
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "81efa799-85ae-4807-bb8f-329230a96df4.score",
                                        "ownerNodeId": "e5b1bee0-5f6b-44ca-aedb-a5d973bf50a8"
                                    }
                                ]
                            }
                        ],
                        "type": "loopOverPlayers",
                        "nodeType": "workflow",
                        "variables": {
                            "81efa799-85ae-4807-bb8f-329230a96df4": {
                                "name": "player",
                                "type": "player"
                            },
                            "81efa799-85ae-4807-bb8f-329230a96df4.mouseDown": {
                                "name": "player.mouseDown",
                                "type": "boolean"
                            },
                            "81efa799-85ae-4807-bb8f-329230a96df4.mousePosition": {
                                "name": "player.mousePosition",
                                "type": "vector"
                            },
                            "81efa799-85ae-4807-bb8f-329230a96df4.cameraPosition": {
                                "name": "player.cameraPosition",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "isSpawn": true,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "81efa799-85ae-4807-bb8f-329230a96df4",
                                "ownerNodeId": "e5b1bee0-5f6b-44ca-aedb-a5d973bf50a8"
                            }
                        ]
                    },
                    {
                        "id": "eb8eb020-5294-4cb8-bce2-e4cf52b163b7",
                        "body": [
                            {
                                "id": "4c980ab9-4987-458e-8c7f-1e903a7282e0",
                                "body": [
                                    {
                                        "id": "95904ae3-05b7-4836-8d3b-cc2c8a8a838c",
                                        "body": [
                                            {
                                                "id": "30d8a2cf-8ef8-4c2d-8c69-e9e1f854b782",
                                                "body": [],
                                                "type": "moveObjectDown",
                                                "nodeType": "workflow",
                                                "variables": {},
                                                "parameters": [
                                                    {
                                                        "isSpawn": false,
                                                        "nodeType": "variable",
                                                        "isLiteral": false,
                                                        "variableId": "03921257-e550-428c-9f0f-390c713680ad",
                                                        "ownerNodeId": "eb8eb020-5294-4cb8-bce2-e4cf52b163b7"
                                                    },
                                                    {
                                                        "type": "number",
                                                        "value": 100,
                                                        "nodeType": "value",
                                                        "isLiteral": true
                                                    }
                                                ]
                                            }
                                        ],
                                        "type": "ifTouching",
                                        "nodeType": "workflow",
                                        "variables": {},
                                        "parameters": [
                                            {
                                                "isSpawn": false,
                                                "nodeType": "variable",
                                                "isLiteral": false,
                                                "variableId": "5d5d66a4-b99c-46ff-a5ce-8a1791d68371",
                                                "ownerNodeId": "4c980ab9-4987-458e-8c7f-1e903a7282e0"
                                            },
                                            {
                                                "isSpawn": false,
                                                "nodeType": "variable",
                                                "isLiteral": false,
                                                "variableId": "03921257-e550-428c-9f0f-390c713680ad",
                                                "ownerNodeId": "eb8eb020-5294-4cb8-bce2-e4cf52b163b7"
                                            }
                                        ]
                                    }
                                ],
                                "type": "loopOverList",
                                "nodeType": "workflow",
                                "variables": {
                                    "5d5d66a4-b99c-46ff-a5ce-8a1791d68371": {
                                        "name": "block",
                                        "type": "entity"
                                    }
                                },
                                "parameters": [
                                    {
                                        "isSpawn": true,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "5d5d66a4-b99c-46ff-a5ce-8a1791d68371",
                                        "ownerNodeId": "4c980ab9-4987-458e-8c7f-1e903a7282e0"
                                    },
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "492c585d-1ec4-48b2-8f2e-bd79975dd1a1",
                                        "ownerNodeId": "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a"
                                    }
                                ]
                            }
                        ],
                        "type": "loopOverList",
                        "nodeType": "workflow",
                        "variables": {
                            "03921257-e550-428c-9f0f-390c713680ad": {
                                "name": "character",
                                "type": "entity"
                            }
                        },
                        "parameters": [
                            {
                                "isSpawn": true,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "03921257-e550-428c-9f0f-390c713680ad",
                                "ownerNodeId": "eb8eb020-5294-4cb8-bce2-e4cf52b163b7"
                            },
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "2f453afa-253c-4e66-b080-cec14a0fccad",
                                "ownerNodeId": "ee03e11a-1334-4c0d-aab3-6a28c417b9e9"
                            }
                        ]
                    }
                ],
                "type": "gameUpdate",
                "nodeType": "workflow",
                "variables": {},
                "parameters": []
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "2a4998dc-7082-4133-b008-f1f204549b7b",
            "node": {
                "id": "2a4998dc-7082-4133-b008-f1f204549b7b",
                "body": [
                    {
                        "id": "ad5e9ea5-81bd-4e75-bb51-8cba46a92e14",
                        "body": [],
                        "type": "applyGravity",
                        "nodeType": "workflow",
                        "variables": {},
                        "parameters": [
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "character",
                                "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                            },
                            {
                                "type": "number",
                                "value": 100,
                                "nodeType": "value",
                                "isLiteral": true
                            }
                        ]
                    },
                    {
                        "id": "a42b8204-9481-4d5a-8fd5-dec0aa6c03df",
                        "body": [
                            {
                                "id": "9c9cf50b-9edf-42b3-8a15-5c4f233181de",
                                "body": [],
                                "type": "setForce",
                                "nodeType": "workflow",
                                "variables": {},
                                "parameters": [
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "character",
                                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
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
                                                "value": 90,
                                                "nodeType": "value",
                                                "isLiteral": true
                                            }
                                        ]
                                    }
                                ]
                            }
                        ],
                        "type": "playerClicks",
                        "nodeType": "workflow",
                        "variables": {
                            "145bb267-0366-4ea6-a5ae-881ac44e6876": {
                                "name": "player1",
                                "type": "player"
                            },
                            "145bb267-0366-4ea6-a5ae-881ac44e6876.mouseDown": {
                                "name": "player1.mouseDown",
                                "type": "boolean"
                            },
                            "145bb267-0366-4ea6-a5ae-881ac44e6876.mousePosition": {
                                "name": "player1.mousePosition",
                                "type": "vector"
                            },
                            "145bb267-0366-4ea6-a5ae-881ac44e6876.cameraPosition": {
                                "name": "player1.cameraPosition",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "player",
                                "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                            }
                        ]
                    },
                    {
                        "id": "dc38e9c7-1cfe-4f54-bcca-ab596b25e8d0",
                        "body": [
                            {
                                "id": "2b2497fa-d89f-4fd6-9208-e30850124383",
                                "body": [],
                                "type": "removeFromList",
                                "nodeType": "workflow",
                                "variables": {},
                                "parameters": [
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "character",
                                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                                    },
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "2f453afa-253c-4e66-b080-cec14a0fccad",
                                        "ownerNodeId": "ee03e11a-1334-4c0d-aab3-6a28c417b9e9"
                                    }
                                ]
                            },
                            {
                                "id": "9cd4e96e-ee63-410f-8599-ee5cef686ab0",
                                "body": [],
                                "type": "destroy",
                                "nodeType": "workflow",
                                "variables": {},
                                "parameters": [
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "character",
                                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                                    }
                                ]
                            },
                            {
                                "id": "71c5aafc-30da-45b1-967c-81c1fcf97577",
                                "body": [],
                                "type": "destroyUi",
                                "nodeType": "workflow",
                                "variables": {},
                                "parameters": [
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "score",
                                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                                    }
                                ]
                            },
                            {
                                "id": "a9108609-0e9f-49e4-827a-434352ad432f",
                                "nodeType": "workflow",
                                "type": "waitForSeconds",
                                "variables": {},
                                "parameters": [
                                    {
                                        "nodeType": "value",
                                        "isLiteral": true,
                                        "type": "number",
                                        "value": 1
                                    }
                                ],
                                "body": []
                            },
                            {
                                "id": "16a914c5-aa8b-4b37-b215-73630992f0df",
                                "body": [],
                                "type": "reloadPlayer",
                                "nodeType": "workflow",
                                "variables": {},
                                "parameters": [
                                    {
                                        "isSpawn": false,
                                        "nodeType": "variable",
                                        "isLiteral": false,
                                        "variableId": "player",
                                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                                    }
                                ]
                            }
                        ],
                        "type": "trigger",
                        "nodeType": "workflow",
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
                                        "variableId": "character.position.y",
                                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                                    },
                                    {
                                        "type": "number",
                                        "value": -50,
                                        "nodeType": "value",
                                        "isLiteral": true
                                    }
                                ]
                            }
                        ]
                    }
                ],
                "type": "describe",
                "schema": [
                    {
                        "id": "1925a21c-5938-4128-b5d4-42559e3bf408",
                        "name": "player",
                        "type": "player",
                        "isInput": true
                    },
                    {
                        "id": "efaea93d-6665-42c7-834e-490c78a928cb",
                        "name": "character",
                        "type": "entity",
                        "isInput": true
                    },
                    {
                        "id": "a89b678e-3b65-4145-a02e-e38aecb042b0",
                        "name": "score",
                        "type": "ui",
                        "isInput": true
                    }
                ],
                "nodeType": "workflow",
                "variables": {
                    "arg1": {
                        "name": "player",
                        "type": "player"
                    },
                    "arg2": {
                        "name": "character",
                        "type": "entity"
                    },
                    "arg3": {
                        "name": "score",
                        "type": "ui"
                    },
                    "score": {
                        "name": "score",
                        "type": "ui"
                    },
                    "player": {
                        "name": "player",
                        "type": "player"
                    },
                    "character": {
                        "name": "character",
                        "type": "entity"
                    },
                    "96236af4-baf0-456b-b252-b376dbe0ac81": {
                        "name": "Jumper",
                        "type": "function"
                    }
                },
                "parameters": [
                    {
                        "isSpawn": true,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "96236af4-baf0-456b-b252-b376dbe0ac81",
                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                    },
                    {
                        "isSpawn": true,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "player",
                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                    },
                    {
                        "isSpawn": true,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "character",
                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                    },
                    {
                        "isSpawn": true,
                        "nodeType": "variable",
                        "isLiteral": false,
                        "variableId": "score",
                        "ownerNodeId": "2a4998dc-7082-4133-b008-f1f204549b7b"
                    }
                ]
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "b2a5e6fb-eab4-4611-9c72-f9d6900b7f0c",
            "node": {
                "id": "b2a5e6fb-eab4-4611-9c72-f9d6900b7f0c",
                "nodeType": "entity",
                "node": {
                    "id": "b2a5e6fb-eab4-4611-9c72-f9d6900b7f0c",
                    "name": "Background"
                }
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        },
        {
            "workspaceId": 69,
            "nodeId": "d97eee49-c261-4603-9d0b-47a7ab8f02b3",
            "node": {
                "id": "d97eee49-c261-4603-9d0b-47a7ab8f02b3",
                "nodeType": "workflow",
                "type": "describe",
                "variables": {
                    "abdfcb29-dca4-4416-a3ab-c678ee5fda66": {
                        "name": "CreatePole",
                        "type": "function"
                    }
                },
                "parameters": [
                    {
                        "nodeType": "variable",
                        "ownerNodeId": "d97eee49-c261-4603-9d0b-47a7ab8f02b3",
                        "variableId": "abdfcb29-dca4-4416-a3ab-c678ee5fda66",
                        "isSpawn": true,
                        "isLiteral": false
                    }
                ],
                "body": [
                    {
                        "id": "c87afaae-20bd-49e9-bace-f9ea3f7a47ea",
                        "nodeType": "workflow",
                        "type": "createVariable",
                        "variables": {
                            "2cc12732-33a9-4add-af6d-0b38a8268f75": {
                                "name": "GapYValue",
                                "type": "number"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "c87afaae-20bd-49e9-bace-f9ea3f7a47ea",
                                "variableId": "2cc12732-33a9-4add-af6d-0b38a8268f75",
                                "isSpawn": true,
                                "isLiteral": false
                            },
                            {
                                "type": "number",
                                "nodeType": "value",
                                "isLiteral": false,
                                "operation": "randomInt",
                                "parameters": [
                                    {
                                        "type": "number",
                                        "value": -20,
                                        "nodeType": "value",
                                        "isLiteral": true
                                    },
                                    {
                                        "type": "number",
                                        "value": 20,
                                        "nodeType": "value",
                                        "isLiteral": true
                                    }
                                ]
                            }
                        ],
                        "body": []
                    },
                    {
                        "id": "16c10d69-7280-4110-b62f-e863ca26900a",
                        "nodeType": "workflow",
                        "type": "create",
                        "variables": {
                            "e4ec03ad-f084-42d6-93a9-79691bce2ef8": {
                                "name": "TopPole",
                                "type": "entity"
                            },
                            "e4ec03ad-f084-42d6-93a9-79691bce2ef8.position": {
                                "name": "TopPole.position",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "16c10d69-7280-4110-b62f-e863ca26900a",
                                "variableId": "e4ec03ad-f084-42d6-93a9-79691bce2ef8",
                                "isSpawn": true,
                                "isLiteral": false
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": false,
                                "type": "vector",
                                "operation": "vector",
                                "parameters": [
                                    {
                                        "type": "number",
                                        "value": 100,
                                        "nodeType": "value",
                                        "isLiteral": true
                                    },
                                    {
                                        "type": "number",
                                        "nodeType": "value",
                                        "isLiteral": false,
                                        "operation": "add",
                                        "parameters": [
                                            {
                                                "nodeType": "variable",
                                                "ownerNodeId": "c87afaae-20bd-49e9-bace-f9ea3f7a47ea",
                                                "variableId": "2cc12732-33a9-4add-af6d-0b38a8268f75",
                                                "isSpawn": false,
                                                "isLiteral": false
                                            },
                                            {
                                                "type": "number",
                                                "value": 45,
                                                "nodeType": "value",
                                                "isLiteral": true
                                            }
                                        ]
                                    }
                                ]
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 10
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 50
                            }
                        ],
                        "body": [],
                        "schema": [
                            {
                                "id": "c8db1d3f-40c9-45c9-95d3-668c63a1d42e",
                                "name": "position",
                                "type": "vector",
                                "isInput": true
                            },
                            {
                                "id": "fade256d-fc5a-4907-a735-fd63874db562",
                                "name": "width",
                                "type": "number",
                                "isInput": true
                            },
                            {
                                "id": "15b59f3d-1571-4276-89d7-50369620cec6",
                                "name": "height",
                                "type": "number",
                                "isInput": true
                            }
                        ],
                        "metadata": "205ab783-1163-4941-9896-6358fb98e4dd"
                    },
                    {
                        "id": "6cb3f015-5b7b-4785-bc81-0c725f3e705f",
                        "nodeType": "workflow",
                        "type": "create",
                        "variables": {
                            "741d47cd-86fd-4b23-a2d1-7397f74d2e13": {
                                "name": "BottomPole",
                                "type": "entity"
                            },
                            "741d47cd-86fd-4b23-a2d1-7397f74d2e13.position": {
                                "name": "BottomPole.position",
                                "type": "vector"
                            }
                        },
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "6cb3f015-5b7b-4785-bc81-0c725f3e705f",
                                "variableId": "741d47cd-86fd-4b23-a2d1-7397f74d2e13",
                                "isSpawn": true,
                                "isLiteral": false
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": false,
                                "type": "vector",
                                "operation": "vector",
                                "parameters": [
                                    {
                                        "type": "number",
                                        "value": 100,
                                        "nodeType": "value",
                                        "isLiteral": true
                                    },
                                    {
                                        "type": "number",
                                        "nodeType": "value",
                                        "isLiteral": false,
                                        "operation": "subtract",
                                        "parameters": [
                                            {
                                                "nodeType": "variable",
                                                "ownerNodeId": "c87afaae-20bd-49e9-bace-f9ea3f7a47ea",
                                                "variableId": "2cc12732-33a9-4add-af6d-0b38a8268f75",
                                                "isSpawn": false,
                                                "isLiteral": false
                                            },
                                            {
                                                "type": "number",
                                                "value": 45,
                                                "nodeType": "value",
                                                "isLiteral": true
                                            }
                                        ]
                                    }
                                ]
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 10
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": true,
                                "type": "number",
                                "value": 50
                            }
                        ],
                        "body": [],
                        "schema": [
                            {
                                "id": "d536419e-5316-4f00-a9b7-363d34b31071",
                                "name": "position",
                                "type": "vector",
                                "isInput": true
                            },
                            {
                                "id": "58868cf8-d776-49c2-99c9-4f0339620017",
                                "name": "width",
                                "type": "number",
                                "isInput": true
                            },
                            {
                                "id": "e2703adc-5ed9-4974-ade2-f725dd5ad897",
                                "name": "height",
                                "type": "number",
                                "isInput": true
                            }
                        ],
                        "metadata": "205ab783-1163-4941-9896-6358fb98e4dd"
                    },
                    {
                        "id": "c2958e3e-6666-40f4-9c17-850b83b3ec11",
                        "nodeType": "workflow",
                        "type": "addForce",
                        "variables": {},
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "16c10d69-7280-4110-b62f-e863ca26900a",
                                "variableId": "e4ec03ad-f084-42d6-93a9-79691bce2ef8",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": false,
                                "type": "vector",
                                "operation": "vector",
                                "parameters": [
                                    {
                                        "type": "number",
                                        "value": -70,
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
                        ],
                        "body": []
                    },
                    {
                        "id": "fbd1b31c-9c37-488c-9d33-b3aa666aa473",
                        "nodeType": "workflow",
                        "type": "addForce",
                        "variables": {},
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "6cb3f015-5b7b-4785-bc81-0c725f3e705f",
                                "variableId": "741d47cd-86fd-4b23-a2d1-7397f74d2e13",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "nodeType": "value",
                                "isLiteral": false,
                                "type": "vector",
                                "operation": "vector",
                                "parameters": [
                                    {
                                        "type": "number",
                                        "value": -70,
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
                        ],
                        "body": []
                    },
                    {
                        "id": "74fc5b38-5831-4ab9-8a7c-b6f69314ce5a",
                        "nodeType": "workflow",
                        "type": "addToList",
                        "variables": {},
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "16c10d69-7280-4110-b62f-e863ca26900a",
                                "variableId": "e4ec03ad-f084-42d6-93a9-79691bce2ef8",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "492c585d-1ec4-48b2-8f2e-bd79975dd1a1",
                                "ownerNodeId": "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a"
                            }
                        ],
                        "body": []
                    },
                    {
                        "id": "58a51cbf-0052-4ce2-9038-5646e9691770",
                        "nodeType": "workflow",
                        "type": "addToList",
                        "variables": {},
                        "parameters": [
                            {
                                "nodeType": "variable",
                                "ownerNodeId": "6cb3f015-5b7b-4785-bc81-0c725f3e705f",
                                "variableId": "741d47cd-86fd-4b23-a2d1-7397f74d2e13",
                                "isSpawn": false,
                                "isLiteral": false
                            },
                            {
                                "isSpawn": false,
                                "nodeType": "variable",
                                "isLiteral": false,
                                "variableId": "492c585d-1ec4-48b2-8f2e-bd79975dd1a1",
                                "ownerNodeId": "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a"
                            }
                        ],
                        "body": []
                    }
                ]
            },
            "createdAt": "2026-01-22T05:40:55.163Z",
            "updatedAt": "2026-01-22T05:40:55.163Z"
        }
    ],
    "groups": [
        {
            "id": "default-workflow",
            "label": "Workflows",
            "headIds": [
                "235c64e7-4623-49c6-a0d2-a7ca2854a3ec",
                "2a4998dc-7082-4133-b008-f1f204549b7b",
                "0f0675f6-9572-485b-a7bf-febbcd274ba4",
                "ee03e11a-1334-4c0d-aab3-6a28c417b9e9",
                "48864825-77f5-4649-afb6-c9f449b16d07",
                "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a",
                "d97eee49-c261-4603-9d0b-47a7ab8f02b3"
            ],
            "headPositions": {
                "0f0675f6-9572-485b-a7bf-febbcd274ba4":{"x":-9.32632765756216,"y":-1067.1118283401179},
                "235c64e7-4623-49c6-a0d2-a7ca2854a3ec": {"x":-1265.2215606476102,"y":-1090.8439282760048},
                "2a4998dc-7082-4133-b008-f1f204549b7b": {"x":-520.3558587247089,"y":-719.5080207199239},
                "48864825-77f5-4649-afb6-c9f449b16d07": {"x":162.17832037957874,"y":-466.3878197909152},
                "c9dbcc1a-1c0d-467e-88c0-aa1e557a316a": {"x":-651.1739227902815,"y":-1064.0993050570542},
                "d97eee49-c261-4603-9d0b-47a7ab8f02b3": {"x":801.6259734499529,"y":-1077.0993355746323},
                "ee03e11a-1334-4c0d-aab3-6a28c417b9e9": {"x":-653.4148783616747,"y":-878.6220225511547}
            }
        }
    ]
} as const;