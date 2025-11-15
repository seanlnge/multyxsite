export const ShooterTemplate = {
    "configuration": {
      "gameId": 14,
      "version": "926aeb5f-f9f5-4b33-9bfe-88982ebb9381"
    },
    "workspaceNodes": [
      {
        "workspaceId": 14,
        "nodeId": "c2be8f83-b8bf-4d95-9951-8b206532fd52",
        "nodeType": "if",
        "nodeName": "If",
        "node": {
          "then": "85832ed6-f64a-49dc-830b-23bc0b19eca1",
          "expression": "dist < 10"
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T18:28:51.252Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "d9f6722a-74a6-47c0-a1cf-f1fa48fbc8d0",
        "nodeType": "call",
        "nodeName": "Call",
        "node": {
          "then": "c2be8f83-b8bf-4d95-9951-8b206532fd52",
          "context": {
            "name": "dist",
            "type": "number"
          },
          "arguments": [
            {
              "name": "object1",
              "value": "client"
            },
            {
              "name": "object2",
              "value": "bullet"
            }
          ],
          "functionUuid": "4e24c311-f38b-4143-93f8-e3dfe5256c3e"
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T18:28:51.252Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "4e24c311-f38b-4143-93f8-e3dfe5256c3e",
        "nodeType": "function",
        "nodeName": "Distance",
        "node": {
          "code": {
            "uuid": "6446f503-fe7f-4cee-a9bc-e8cb3ac179e3",
            "async": false,
            "language": "ts",
            "references": []
          },
          "parameters": [
            {
              "name": "object1",
              "typeString": "{ x: number; y: number }"
            },
            {
              "name": "object2",
              "typeString": "{ x: number; y: number }"
            }
          ],
          "returnType": "number"
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T18:28:51.252Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "989233d1-9d6c-433e-88c8-b1e455efe6f1",
        "nodeType": "script",
        "nodeName": "Move Client",
        "node": {
          "code": {
            "uuid": "13121c8c-9461-45ae-a9ef-0d0a7229045f",
            "async": false,
            "language": "ts",
            "references": []
          }
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T18:28:51.252Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "c43e9c74-278e-464e-87fc-29b41a33dc75",
        "nodeType": "action",
        "nodeName": "Engine.addClient",
        "node": {
          "then": "7e86f88b-f052-4c9e-935a-134e1d4879be",
          "action": {
            "arguments": [
              {
                "name": "c",
                "value": "Client"
              }
            ],
            "basisNode": "6d481536-1649-498b-9242-83e8413630e7",
            "basisType": "team",
            "actionType": "addClient"
          }
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T18:28:51.252Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "5292502d-3d66-4c44-96ba-52e1994e1180",
        "nodeType": "script",
        "nodeName": "Move Bullet",
        "node": {
          "code": {
            "uuid": "e729c0d5-7473-40e7-aaca-48b939d822a7",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "48917258-5c46-4c1f-9b2d-345e86a3efe9"
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T18:28:51.252Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "83652810-9928-4d0c-a737-6ea36b7ae01a",
        "nodeType": "display",
        "nodeName": "Game Screen",
        "node": {
          "style": {
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "0px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "actions": {},
          "children": [
            "721ecc26-aa3d-4077-8d5b-0ad80bd00bee",
            "7f2a8e83-8657-485c-8e96-ed8833618ef4",
            "745d39f5-83ee-4602-8688-ba613f6eda6e",
            "7624ebc5-d039-45cf-883a-38f93cda9348"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "45a2565c-454e-442c-856d-03f807eb1612",
        "nodeType": "director",
        "nodeName": "Director",
        "node": {
          "displayId": "83652810-9928-4d0c-a737-6ea36b7ae01a",
          "sendExpression": "Client"
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "7e86f88b-f052-4c9e-935a-134e1d4879be",
        "nodeType": "script",
        "nodeName": "Initialize Player",
        "node": {
          "code": {
            "uuid": "a5ea4314-57cb-4dac-98f3-4a18d7db0793",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "45a2565c-454e-442c-856d-03f807eb1612"
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "a903fa04-dae1-4657-ab57-5dcee663a276",
        "nodeType": "loop",
        "nodeName": "Loop2",
        "node": {
          "then": "989233d1-9d6c-433e-88c8-b1e455efe6f1",
          "context": {
            "name": "client",
            "type": "Client"
          },
          "iterableExpression": "Engine.clients"
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "b8e2600b-4d19-49ab-8c61-e16f85937bdd",
        "nodeType": "sequential",
        "nodeName": "Sequential",
        "node": {
          "then": [
            "a903fa04-dae1-4657-ab57-5dcee663a276",
            "8a7a347b-a3ae-4c67-bd51-c6c0ee3c37e6"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "85832ed6-f64a-49dc-830b-23bc0b19eca1",
        "nodeType": "script",
        "nodeName": "Bullet Hit Client",
        "node": {
          "code": {
            "uuid": "c24d1c3d-a356-413f-ad66-7e9524328899",
            "async": false,
            "language": "ts",
            "references": []
          }
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "8a7a347b-a3ae-4c67-bd51-c6c0ee3c37e6",
        "nodeType": "loop",
        "nodeName": "Loop",
        "node": {
          "then": "5292502d-3d66-4c44-96ba-52e1994e1180",
          "context": {
            "name": "bullet",
            "type": "{ x: number; y: number; speedX: number; speedY: number; owner: string }"
          },
          "iterableExpression": "Engine.self.bullets"
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T19:46:16.120Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "48917258-5c46-4c1f-9b2d-345e86a3efe9",
        "nodeType": "loop",
        "nodeName": "Loop3",
        "node": {
          "then": "8c68e321-3072-4668-b2fb-61c88a007f10",
          "context": {
            "name": "client",
            "type": "Client"
          },
          "iterableExpression": "Engine.clients"
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T19:46:16.363Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "d6ce2cb9-82ed-48b5-b2a1-c7979a87d32c",
        "nodeType": "display",
        "nodeName": "Join Screen",
        "node": {
          "style": {
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "0px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#adffc9",
              "opacity": 1
            }
          },
          "actions": {},
          "children": [
            "0c554286-9a97-467a-9da8-669a6ebc7291",
            "6bc5d775-27f7-4ab6-b2a0-4d5135a6a55d",
            "404b0d31-0742-47f6-ab52-53586197ee73",
            "8657e989-dacd-481d-8253-3d9f26a64c08"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T20:20:19.962Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "087fb156-c3f0-45b5-9390-b7cd9cbb52f0",
        "nodeType": "trigger",
        "nodeName": "Client Join",
        "node": {
          "then": "0e35dab3-7a58-4016-b51c-8f334c85b50f",
          "context": {
            "name": "Client",
            "type": "Client"
          },
          "condition": {
            "or": null,
            "and": null,
            "uuid": "b436f523-178c-455c-b078-799401e88032",
            "state": "join",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "0e35dab3-7a58-4016-b51c-8f334c85b50f",
            "498af976-3164-40fa-8a10-c527b3458436"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T20:39:38.808Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "0e35dab3-7a58-4016-b51c-8f334c85b50f",
        "nodeType": "director",
        "nodeName": "Director",
        "node": {
          "then": "498af976-3164-40fa-8a10-c527b3458436",
          "displayId": "d6ce2cb9-82ed-48b5-b2a1-c7979a87d32c",
          "sendExpression": "Client"
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T20:39:39.044Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "8657e989-dacd-481d-8253-3d9f26a64c08",
        "nodeType": "input",
        "nodeName": "Name",
        "node": {
          "type": "text",
          "style": {
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "16px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "value": null,
          "actions": {},
          "disabled": false,
          "position": {
            "x": "0px",
            "y": "25%",
            "width": "80%",
            "anchor": "bottom",
            "height": "40px",
            "parent": "0c554286-9a97-467a-9da8-669a6ebc7291",
            "zIndex": 0,
            "rotation": 0
          },
          "placeholder": "Enter your name..."
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T20:43:54.436Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "06fc62b7-7f5e-4598-b0c8-ebd1fb11caa7",
        "nodeType": "receiver",
        "nodeName": "Join Game",
        "node": {
          "then": "c43e9c74-278e-464e-87fc-29b41a33dc75",
          "context": {
            "name": "username",
            "type": "string"
          },
          "signalName": "joinGame",
          "clientContext": {
            "name": "Client",
            "type": "Client"
          },
          "workflowNodes": [
            "c43e9c74-278e-464e-87fc-29b41a33dc75",
            "7e86f88b-f052-4c9e-935a-134e1d4879be",
            "45a2565c-454e-442c-856d-03f807eb1612",
            "d649103f-1fe5-49e5-80af-8b49ff603b27"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T20:47:18.761Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "b436f523-178c-455c-b078-799401e88032",
        "nodeType": "client",
        "nodeName": "Client",
        "node": {
          "schema": "interface ClientSchema {\n\tself: {\n\t\tx: number;\n\t\ty: number;\n\t\tcolor: string;\n\t\thealth: number;\n\t\tname: string;\n\t};\n}",
          "controller": [
            "mousedown",
            "mousemove"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T20:47:19.000Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "7624ebc5-d039-45cf-883a-38f93cda9348",
        "nodeType": "canvas",
        "nodeName": "gc",
        "node": {
          "style": {
            "border": {
              "color": "#000000",
              "width": "3px",
              "radius": "0px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "update": {
            "uuid": "606491c4-dcf5-4763-ad3d-33cfdff72cb8",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {},
          "position": {
            "x": "0px",
            "y": "0px",
            "width": "600px",
            "anchor": "center",
            "height": "600px",
            "zIndex": 0,
            "rotation": 0
          },
          "initialize": {
            "uuid": "a4474516-d29e-4002-80ba-a729b6ed86ed",
            "async": false,
            "language": "js",
            "references": []
          }
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "42258ef2-9b96-4f9f-872b-a75d8b21e928",
        "nodeType": "trigger",
        "nodeName": "Initialize",
        "node": {
          "then": "69e0876e-6d7f-454b-9834-6cffd3cee2e8",
          "condition": {
            "or": null,
            "and": null,
            "uuid": "multyx",
            "state": "initialize",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "69e0876e-6d7f-454b-9834-6cffd3cee2e8",
            "587d7e49-9b6c-4604-b8b3-5774b3df8ad1"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T18:28:51.253Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "6d481536-1649-498b-9242-83e8413630e7",
        "nodeType": "team",
        "nodeName": "Engine",
        "node": {
          "schema": "interface EngineSchema {\n\tself: {\n\t\t// Define the schema for Engine.self\n\t\tbullets: {\n\t\t\tx: number;\n\t\t\ty: number;\n\t\t\tspeedX: number;\n\t\t\tspeedY: number;\n\t\t\towner: string;\n\t\t}\n\t};\n}"
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T19:44:59.094Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "b3b09694-9f34-4d77-a8b4-a5fc885f9fe2",
        "nodeType": "trigger",
        "nodeName": "Shoot",
        "node": {
          "then": "989acb70-977c-46db-b15d-de28eaa2229a",
          "context": {
            "name": "Client",
            "type": "Client"
          },
          "condition": {
            "or": null,
            "and": null,
            "uuid": "b436f523-178c-455c-b078-799401e88032",
            "state": "mousedown",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "989acb70-977c-46db-b15d-de28eaa2229a"
          ]
        },
        "createdAt": "2025-11-15T19:44:59.322Z",
        "updatedAt": "2025-11-15T19:44:59.322Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "989acb70-977c-46db-b15d-de28eaa2229a",
        "nodeType": "script",
        "nodeName": "Create Bullet",
        "node": {
          "code": {
            "uuid": "742e52e9-61c9-4d6c-b49a-091a44b85531",
            "async": false,
            "language": "ts",
            "references": []
          },
          "context": {
            "name": "Result",
            "type": "any"
          }
        },
        "createdAt": "2025-11-15T19:44:59.556Z",
        "updatedAt": "2025-11-15T19:44:59.556Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "886403c5-6af7-4c3e-a17a-01ca24d1e2e4",
        "nodeType": "function",
        "nodeName": "GetMouseAngle",
        "node": {
          "code": {
            "uuid": "67ecc92e-339e-457b-9882-5da1ea9ac86d",
            "async": false,
            "language": "ts",
            "references": []
          },
          "parameters": [
            {
              "name": "client",
              "typeString": "Client"
            }
          ],
          "returnType": "void"
        },
        "createdAt": "2025-11-15T19:44:59.796Z",
        "updatedAt": "2025-11-15T19:44:59.796Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "7eaa540f-3798-4553-895a-e1522f930e5f",
        "nodeType": "trigger",
        "nodeName": "Update",
        "node": {
          "then": "b8e2600b-4d19-49ab-8c61-e16f85937bdd",
          "condition": {
            "or": null,
            "and": null,
            "uuid": "6d481536-1649-498b-9242-83e8413630e7",
            "state": "update",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "8a7a347b-a3ae-4c67-bd51-c6c0ee3c37e6",
            "4a7b4f60-ad97-4c32-b978-80fd789e9190",
            "b8e2600b-4d19-49ab-8c61-e16f85937bdd",
            "01d149c8-63ff-48ef-9dc3-abd2b092d90a",
            "a903fa04-dae1-4657-ab57-5dcee663a276",
            "989233d1-9d6c-433e-88c8-b1e455efe6f1",
            "5292502d-3d66-4c44-96ba-52e1994e1180",
            "48917258-5c46-4c1f-9b2d-345e86a3efe9",
            "d9f6722a-74a6-47c0-a1cf-f1fa48fbc8d0",
            "c2be8f83-b8bf-4d95-9951-8b206532fd52",
            "5102e8f2-ac87-409e-bd65-70e4686d1845",
            "85832ed6-f64a-49dc-830b-23bc0b19eca1",
            "23d882b5-1f9d-428a-ad2f-f22787350c29",
            "8c68e321-3072-4668-b2fb-61c88a007f10"
          ]
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T19:46:16.589Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "69e0876e-6d7f-454b-9834-6cffd3cee2e8",
        "nodeType": "script",
        "nodeName": "Setup Bullets",
        "node": {
          "code": {
            "uuid": "67c282bc-3834-4d66-aa04-76d92259a9c6",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "587d7e49-9b6c-4604-b8b3-5774b3df8ad1"
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T20:16:40.408Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "e1b36c56-f808-4729-a396-ef7495dc21d9",
        "nodeType": "state",
        "nodeName": "Is Client Dead?",
        "node": {
          "code": {
            "uuid": "fa63d8a9-5353-4050-9696-7ba20c0fa48d",
            "async": false,
            "language": "ts",
            "references": []
          },
          "perClient": true
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T20:16:40.642Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "404b0d31-0742-47f6-ab52-53586197ee73",
        "nodeType": "button",
        "nodeName": "Enter",
        "node": {
          "text": "Button",
          "style": {
            "text": {
              "size": "16px",
              "color": "#000000",
              "weight": 400
            },
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "16px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "update": {
            "uuid": "5346190a-4d7d-405f-8c43-fc2f704fda33",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {
            "onClick": {
              "uuid": "45f64732-f0cc-48a6-8b93-a339de75a87f",
              "async": false,
              "language": "ts",
              "references": [
                "8657e989-dacd-481d-8253-3d9f26a64c08"
              ]
            }
          },
          "children": [],
          "position": {
            "x": "0px",
            "y": "15%",
            "width": "80%",
            "anchor": "bottom",
            "height": "40px",
            "parent": "0c554286-9a97-467a-9da8-669a6ebc7291",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T20:43:54.706Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "8c68e321-3072-4668-b2fb-61c88a007f10",
        "nodeType": "if",
        "nodeName": "User Not Shooting Self",
        "node": {
          "then": "d9f6722a-74a6-47c0-a1cf-f1fa48fbc8d0",
          "expression": "bullet.owner !== client.uuid"
        },
        "createdAt": "2025-11-15T19:46:16.568Z",
        "updatedAt": "2025-11-15T20:19:05.346Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "0c554286-9a97-467a-9da8-669a6ebc7291",
        "nodeType": "box",
        "nodeName": "Title Box",
        "node": {
          "style": {
            "border": {
              "color": "#0033ff",
              "width": "2px",
              "radius": "8px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#350061",
              "opacity": 1
            }
          },
          "actions": {},
          "children": [],
          "position": {
            "x": "0px",
            "y": "0px",
            "width": "35%",
            "anchor": "center",
            "height": "80%",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-15T18:28:51.252Z",
        "updatedAt": "2025-11-15T20:43:54.943Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "af9c638f-1fe8-46e1-b7f6-68d76f682970",
        "nodeType": "trigger",
        "nodeName": "Client Dead",
        "node": {
          "then": "d7bf2e51-c1a2-4243-8263-79d845bd064a",
          "context": {
            "name": "client",
            "type": "Client"
          },
          "condition": {
            "or": null,
            "and": null,
            "uuid": "e1b36c56-f808-4729-a396-ef7495dc21d9",
            "state": "truthy",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "d7bf2e51-c1a2-4243-8263-79d845bd064a"
          ]
        },
        "createdAt": "2025-11-15T20:28:19.474Z",
        "updatedAt": "2025-11-15T20:28:19.474Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "d7bf2e51-c1a2-4243-8263-79d845bd064a",
        "nodeType": "director",
        "nodeName": "Director",
        "node": {
          "displayId": "9887b6ed-ced2-496a-83b9-1c7b5ec37ac5",
          "sendExpression": "client"
        },
        "createdAt": "2025-11-15T20:28:19.931Z",
        "updatedAt": "2025-11-15T20:42:03.637Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "9887b6ed-ced2-496a-83b9-1c7b5ec37ac5",
        "nodeType": "display",
        "nodeName": "Death Screen",
        "node": {
          "style": {
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "0px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "actions": {},
          "children": [
            "d6d28d8f-6abc-48cd-9c38-edcb07380018",
            "7a7645ce-57c2-45bf-975c-98ea944c6d90",
            "de671d4a-b743-4dc3-a408-45c4aa215694"
          ]
        },
        "createdAt": "2025-11-15T20:39:38.894Z",
        "updatedAt": "2025-11-15T20:42:03.865Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "de671d4a-b743-4dc3-a408-45c4aa215694",
        "nodeType": "box",
        "nodeName": "Container",
        "node": {
          "style": {
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "0px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ff3838",
              "opacity": 1
            }
          },
          "actions": {},
          "children": [],
          "position": {
            "x": "0px",
            "y": "0px",
            "width": "35%",
            "anchor": "center",
            "height": "80%",
            "zIndex": 2,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-15T20:39:39.134Z",
        "updatedAt": "2025-11-15T20:42:04.094Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "7a7645ce-57c2-45bf-975c-98ea944c6d90",
        "nodeType": "text",
        "nodeName": "Death",
        "node": {
          "text": "You Died!",
          "style": {
            "text": {
              "size": "50px",
              "wrap": "wrap",
              "align": "center",
              "color": "#ffffff",
              "family": "sans-serif",
              "weight": 400,
              "overflow": "clip",
              "transform": "none",
              "decoration": "none"
            },
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "0px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ff3838",
              "opacity": 1
            }
          },
          "actions": {},
          "position": {
            "x": "0px",
            "y": "20%",
            "width": "100%",
            "anchor": "top",
            "height": "100px",
            "parent": "de671d4a-b743-4dc3-a408-45c4aa215694",
            "zIndex": 1,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-15T20:39:39.364Z",
        "updatedAt": "2025-11-15T20:42:04.333Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "d6d28d8f-6abc-48cd-9c38-edcb07380018",
        "nodeType": "button",
        "nodeName": "Respawn",
        "node": {
          "text": "Respawn?",
          "style": {
            "text": {
              "size": "16px",
              "color": "#000000",
              "weight": 400
            },
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "16px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "update": {
            "uuid": "10c7fe86-2020-4afc-89cf-5e9f19318eca",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {
            "onClick": {
              "uuid": "fff373da-c92b-4cf3-989f-b6eb92610913",
              "async": false,
              "language": "js",
              "references": []
            }
          },
          "children": [],
          "position": {
            "x": "0px",
            "y": "20%",
            "width": "80%",
            "anchor": "bottom",
            "height": "50px",
            "parent": "de671d4a-b743-4dc3-a408-45c4aa215694",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-15T20:42:04.184Z",
        "updatedAt": "2025-11-15T20:42:48.361Z"
      },
      {
        "workspaceId": 14,
        "nodeId": "6bc5d775-27f7-4ab6-b2a0-4d5135a6a55d",
        "nodeType": "text",
        "nodeName": "Title",
        "node": {
          "text": "Simple Shooter.IO",
          "style": {
            "text": {
              "size": "50px",
              "wrap": "wrap",
              "align": "center",
              "color": "#ffffff",
              "family": "sans-serif",
              "weight": 400,
              "overflow": "clip",
              "transform": "none",
              "decoration": "none"
            },
            "border": {
              "color": "#000000",
              "width": "0px",
              "radius": "0px"
            },
            "zIndex": 0,
            "opacity": 1,
            "tailwind": "",
            "background": {
              "color": "#350061",
              "opacity": 1
            }
          },
          "update": {
            "uuid": "01d7bb40-ff10-411e-84a3-c1a739dcb812",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {},
          "position": {
            "x": "0px",
            "y": "15%",
            "width": "100%",
            "anchor": "top",
            "height": "100px",
            "parent": "0c554286-9a97-467a-9da8-669a6ebc7291",
            "zIndex": 1,
            "rotation": 0
          },
          "initialize": {
            "uuid": "5427af9a-ae6f-47eb-9dbf-7e95041d3d64",
            "async": false,
            "language": "js",
            "references": []
          }
        },
        "createdAt": "2025-11-15T18:28:51.253Z",
        "updatedAt": "2025-11-15T20:43:55.169Z"
      }
    ],
    "codes": [
      "45f64732-f0cc-48a6-8b93-a339de75a87f",
      "a5ea4314-57cb-4dac-98f3-4a18d7db0793",
      "341a0b99-da78-476d-8c25-839f732d9ded",
      "932f4287-c3b5-4eb0-86fb-2ea5a11b2b9d",
      "13121c8c-9461-45ae-a9ef-0d0a7229045f",
      "e729c0d5-7473-40e7-aaca-48b939d822a7",
      "6446f503-fe7f-4cee-a9bc-e8cb3ac179e3",
      "c24d1c3d-a356-413f-ad66-7e9524328899",
      "1d2bcf16-f438-4dd9-af98-bee32bcbf9b9",
      "01615b93-b289-4588-9c6d-913395af6bc5",
      "f7e8a6d1-c18a-43ad-a73f-7be5c4611c74",
      "48ed5ddc-aaed-4548-ab57-f933884f4d34",
      "606491c4-dcf5-4763-ad3d-33cfdff72cb8",
      "a4474516-d29e-4002-80ba-a729b6ed86ed",
      "fa63d8a9-5353-4050-9696-7ba20c0fa48d",
      "67c282bc-3834-4d66-aa04-76d92259a9c6",
      "742e52e9-61c9-4d6c-b49a-091a44b85531",
      "67ecc92e-339e-457b-9882-5da1ea9ac86d",
      "10c7fe86-2020-4afc-89cf-5e9f19318eca",
      "fff373da-c92b-4cf3-989f-b6eb92610913"
    ]
} as const;