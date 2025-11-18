export const ShooterTemplate = {
  "configuration": {
    "gameId": 61,
    "version": "cd18a245-8f73-49aa-99d5-828bb1f1f1ef"
  },
  "workspaceNodes": [
    {
      "workspaceId": 61,
      "nodeId": "1a701302-9eef-4ce1-8216-8a0f8eee2358",
      "nodeType": "if",
      "nodeName": "Client In Game?",
      "node": {
        "then": "fa04a672-5cd8-442b-88ae-f37657b4bd2a",
        "expression": "Engine.clients.find(c => c === Client)"
      },
      "createdAt": "2025-11-18T08:19:45.392Z",
      "updatedAt": "2025-11-18T08:19:45.392Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "524a396e-ce32-4b86-8962-23295f90d3ea",
      "nodeType": "call",
      "nodeName": "Get Bullet Distance from Center",
      "node": {
        "then": "6c34a6ae-2175-42e0-b3e8-901034800dba",
        "context": {
          "name": "dist2",
          "type": "number"
        },
        "arguments": [
          {
            "name": "object1",
            "value": "bullet"
          },
          {
            "name": "object2",
            "value": "{ x: 300, y: 300 }"
          }
        ],
        "functionUuid": "5ff44e9c-a6f0-4c9b-8de4-0ff96ec34b74"
      },
      "createdAt": "2025-11-18T08:19:45.352Z",
      "updatedAt": "2025-11-18T08:22:50.523Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "5ff44e9c-a6f0-4c9b-8de4-0ff96ec34b74",
      "nodeType": "function",
      "nodeName": "Distance",
      "node": {
        "code": {
          "uuid": "be706fc6-3b8d-4df2-9cc2-fca2433d0888",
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
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "9984d64b-4624-4872-a9fe-4ca5b33f4589",
      "nodeType": "script",
      "nodeName": "Move Client",
      "node": {
        "code": {
          "uuid": "d04a78b8-bf2d-4fe4-85cc-bb0800c82281",
          "async": false,
          "language": "ts",
          "references": []
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "560bfe42-6dc0-42b2-b5f4-14bd02b16e5c",
      "nodeType": "action",
      "nodeName": "Engine.addClient",
      "node": {
        "then": "1eb9c6ba-1317-4b75-9883-52b93a57e3e0",
        "action": {
          "arguments": [
            {
              "name": "c",
              "value": "Client"
            }
          ],
          "basisNode": "f7c0af0c-4a2a-4680-963a-06ef2c29b630",
          "basisType": "team",
          "actionType": "addClient"
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "f4fac705-9d1a-4642-a18b-7781c1264878",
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
          "695b8bca-7fdc-40db-a9bf-8f24774ae9df"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "81b052a5-5012-4fc0-8f85-9cec27d8c309",
      "nodeType": "director",
      "nodeName": "Director",
      "node": {
        "displayId": "f4fac705-9d1a-4642-a18b-7781c1264878",
        "sendExpression": "Client"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "1eb9c6ba-1317-4b75-9883-52b93a57e3e0",
      "nodeType": "script",
      "nodeName": "Initialize Player",
      "node": {
        "code": {
          "uuid": "43aee427-35db-4fe2-94d1-2dd97dce3d4c",
          "async": false,
          "language": "ts",
          "references": []
        },
        "then": "81b052a5-5012-4fc0-8f85-9cec27d8c309"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "e1153e4b-04d2-41d0-a016-685986ca59a6",
      "nodeType": "script",
      "nodeName": "Bullet Hit Client",
      "node": {
        "code": {
          "uuid": "bf9db7c0-dc24-4b47-b01d-7211373d42f9",
          "async": false,
          "language": "ts",
          "references": []
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "3ec0a393-06f8-41ce-8fe6-60aada47eed6",
      "nodeType": "script",
      "nodeName": "Move Bullet",
      "node": {
        "code": {
          "uuid": "0ab8f680-13f6-4c1d-885e-60106e43e946",
          "async": false,
          "language": "ts",
          "references": []
        },
        "then": "d492e27e-5c5c-434b-87ad-76f96d27503e"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.244Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "d02415ac-7936-4a68-9675-e5594855cdf4",
      "nodeType": "loop",
      "nodeName": "Move Users",
      "node": {
        "then": "9984d64b-4624-4872-a9fe-4ca5b33f4589",
        "context": {
          "name": "client",
          "type": "Client"
        },
        "iterableExpression": "Engine.clients"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.255Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "84ad64ff-7bbb-4bec-a930-0405fe027130",
      "nodeType": "sequential",
      "nodeName": "Game Logic",
      "node": {
        "then": [
          "d02415ac-7936-4a68-9675-e5594855cdf4",
          "e38fd1de-f81b-4286-9336-1e078ce27c90"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.267Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "e38fd1de-f81b-4286-9336-1e078ce27c90",
      "nodeType": "loop",
      "nodeName": "Bullet Logic",
      "node": {
        "then": "3ec0a393-06f8-41ce-8fe6-60aada47eed6",
        "context": {
          "name": "bullet",
          "type": "{ x: number; y: number; speedX: number; speedY: number; owner: string }"
        },
        "iterableExpression": "Engine.self.bullets"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.280Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "e958144c-cee4-4436-8e6b-42a959c64608",
      "nodeType": "loop",
      "nodeName": "Collision Checker",
      "node": {
        "then": "49879443-233a-464a-aafa-f45124b3a40b",
        "context": {
          "name": "client",
          "type": "Client"
        },
        "iterableExpression": "Engine.clients"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.291Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "d8f49799-d37c-4838-91f6-8b663daa4cda",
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
          "68c27cea-3000-45e9-b625-43ae401ad630",
          "5467f2c0-743c-4c86-86ce-877c4de692d9",
          "14bfcaf8-7e3e-46f5-8743-4edb93221372",
          "ff32b048-52c0-462d-b518-4cb965311f2c"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "9697020c-0901-450b-8eb6-bb848eba013c",
      "nodeType": "trigger",
      "nodeName": "Client Join",
      "node": {
        "then": "0d2320c7-f489-4246-8ecd-e559c918068b",
        "context": {
          "name": "Client",
          "type": "Client"
        },
        "condition": {
          "or": null,
          "and": null,
          "uuid": "fab2fc85-d9b3-4de1-adae-385b2e73b954",
          "state": "join",
          "positive": true
        },
        "triggerOn": "frame",
        "workflowNodes": [
          "0d2320c7-f489-4246-8ecd-e559c918068b",
          "498af976-3164-40fa-8a10-c527b3458436"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "0d2320c7-f489-4246-8ecd-e559c918068b",
      "nodeType": "director",
      "nodeName": "Director",
      "node": {
        "then": "498af976-3164-40fa-8a10-c527b3458436",
        "displayId": "d8f49799-d37c-4838-91f6-8b663daa4cda",
        "sendExpression": "Client"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "ff32b048-52c0-462d-b518-4cb965311f2c",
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
          "parent": "68c27cea-3000-45e9-b625-43ae401ad630",
          "zIndex": 0,
          "rotation": 0
        },
        "placeholder": "Enter your name..."
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "b37d00ac-7c66-4e34-b83f-05d7775880c8",
      "nodeType": "receiver",
      "nodeName": "Join Game",
      "node": {
        "then": "560bfe42-6dc0-42b2-b5f4-14bd02b16e5c",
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
          "560bfe42-6dc0-42b2-b5f4-14bd02b16e5c",
          "1eb9c6ba-1317-4b75-9883-52b93a57e3e0",
          "81b052a5-5012-4fc0-8f85-9cec27d8c309",
          "d649103f-1fe5-49e5-80af-8b49ff603b27"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "fab2fc85-d9b3-4de1-adae-385b2e73b954",
      "nodeType": "client",
      "nodeName": "Client",
      "node": {
        "schema": "interface ClientSchema {\n\tself: {\n\t\tx: number;\n\t\ty: number;\n\t\tcolor: string;\n\t\thealth: number;\n\t\tname: string;\n\t};\n}",
        "controller": [
          "mousedown",
          "mousemove"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "695b8bca-7fdc-40db-a9bf-8f24774ae9df",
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
          "uuid": "dcd75f19-dbcd-4ac5-8b55-0a0ef9cdf3bf",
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
          "uuid": "9a7d6b96-9101-416f-a51f-8603d2dc08d8",
          "async": false,
          "language": "js",
          "references": []
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "2c967859-6503-47e4-bebd-3e317f6f18e9",
      "nodeType": "trigger",
      "nodeName": "Initialize",
      "node": {
        "then": "0a077643-c6a0-49ad-8547-aa50089ac697",
        "condition": {
          "or": null,
          "and": null,
          "uuid": "multyx",
          "state": "initialize",
          "positive": true
        },
        "triggerOn": "frame",
        "workflowNodes": [
          "0a077643-c6a0-49ad-8547-aa50089ac697",
          "587d7e49-9b6c-4604-b8b3-5774b3df8ad1"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "fa04a672-5cd8-442b-88ae-f37657b4bd2a",
      "nodeType": "script",
      "nodeName": "Create Bullet",
      "node": {
        "code": {
          "uuid": "5fe0e1ba-25de-4213-95e5-590bc2476f61",
          "async": false,
          "language": "ts",
          "references": []
        },
        "context": {
          "name": "Result",
          "type": "any"
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "8b687a3f-f272-4868-a98e-fe9f39a5d996",
      "nodeType": "function",
      "nodeName": "GetMouseAngle",
      "node": {
        "code": {
          "uuid": "94054942-7661-4af9-9592-ecd88c744026",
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
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "0a077643-c6a0-49ad-8547-aa50089ac697",
      "nodeType": "script",
      "nodeName": "Setup Bullets",
      "node": {
        "code": {
          "uuid": "610ac726-73b1-4fbe-9246-da7c281bd2fe",
          "async": false,
          "language": "ts",
          "references": []
        },
        "then": "587d7e49-9b6c-4604-b8b3-5774b3df8ad1"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "27a49bb1-6560-4e60-a211-3a28e650aec1",
      "nodeType": "state",
      "nodeName": "Is Client Dead?",
      "node": {
        "code": {
          "uuid": "30de915c-ea56-4b16-95e8-61baff2e6a32",
          "async": false,
          "language": "ts",
          "references": []
        },
        "perClient": true
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "14bfcaf8-7e3e-46f5-8743-4edb93221372",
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
            "uuid": "21c28463-aadd-4213-9826-8db34483d62d",
            "async": false,
            "language": "ts",
            "references": [
              "ff32b048-52c0-462d-b518-4cb965311f2c"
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
          "parent": "68c27cea-3000-45e9-b625-43ae401ad630",
          "zIndex": 0,
          "rotation": 0
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "49879443-233a-464a-aafa-f45124b3a40b",
      "nodeType": "if",
      "nodeName": "User Not Shooting Self",
      "node": {
        "then": "f0bc121b-815b-49c1-a6f6-d278041bbcbd",
        "expression": "bullet.owner !== client.uuid"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "f7c0af0c-4a2a-4680-963a-06ef2c29b630",
      "nodeType": "team",
      "nodeName": "Engine",
      "node": {
        "schema": "interface EngineSchema {\n\tself: {\n\t\t// Define the schema for Engine.self\n\t\tbullets: {\n\t\t\tx: number;\n\t\t\ty: number;\n\t\t\tspeedX: number;\n\t\t\tspeedY: number;\n\t\t\towner: string;\n\t\t}[];\n\t};\n}"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.303Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "68c27cea-3000-45e9-b625-43ae401ad630",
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
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "4459ae52-d12d-459a-ab76-8fbd20039f2d",
      "nodeType": "trigger",
      "nodeName": "Client Dead",
      "node": {
        "then": "5780a42e-5ee7-480e-8cdb-5813fd941da5",
        "context": {
          "name": "client",
          "type": "Client"
        },
        "condition": {
          "or": null,
          "and": null,
          "uuid": "27a49bb1-6560-4e60-a211-3a28e650aec1",
          "state": "truthy",
          "positive": true
        },
        "triggerOn": "frame",
        "workflowNodes": [
          "5780a42e-5ee7-480e-8cdb-5813fd941da5"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "5780a42e-5ee7-480e-8cdb-5813fd941da5",
      "nodeType": "director",
      "nodeName": "Director",
      "node": {
        "displayId": "54a31fee-46cf-4a67-8849-c484cbf91eb8",
        "sendExpression": "client"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "54a31fee-46cf-4a67-8849-c484cbf91eb8",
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
          "18c9ea77-1f1d-4db0-90ce-22b900ae5948",
          "071dbd5b-1dfa-45cc-ae26-d6fbdd92e721",
          "44624754-9589-4214-9dfc-fc3e0e5d5619"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "44624754-9589-4214-9dfc-fc3e0e5d5619",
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
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "071dbd5b-1dfa-45cc-ae26-d6fbdd92e721",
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
          "parent": "44624754-9589-4214-9dfc-fc3e0e5d5619",
          "zIndex": 1,
          "rotation": 0
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "18c9ea77-1f1d-4db0-90ce-22b900ae5948",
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
          "uuid": "6d33c34a-4efa-4224-8f33-e5b3f86f356b",
          "async": false,
          "language": "js",
          "references": []
        },
        "actions": {
          "onClick": {
            "uuid": "25890a1e-25dc-4942-884a-071af082aed4",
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
          "parent": "44624754-9589-4214-9dfc-fc3e0e5d5619",
          "zIndex": 0,
          "rotation": 0
        }
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "5467f2c0-743c-4c86-86ce-877c4de692d9",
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
          "parent": "68c27cea-3000-45e9-b625-43ae401ad630",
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
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T01:59:04.927Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "f0bc121b-815b-49c1-a6f6-d278041bbcbd",
      "nodeType": "call",
      "nodeName": "Distance from Client",
      "node": {
        "then": "930e1e43-b269-4bab-a481-ea23a47de476",
        "context": {
          "name": "dist",
          "type": "number"
        },
        "arguments": [
          {
            "name": "object1",
            "value": "client.self"
          },
          {
            "name": "object2",
            "value": "bullet"
          }
        ],
        "functionUuid": "5ff44e9c-a6f0-4c9b-8de4-0ff96ec34b74"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.231Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "66a6c2b9-3b45-4c08-8117-469a0cb5faf9",
      "nodeType": "trigger",
      "nodeName": "Shoot",
      "node": {
        "then": "1a701302-9eef-4ce1-8216-8a0f8eee2358",
        "context": {
          "name": "Client",
          "type": "Client"
        },
        "condition": {
          "or": null,
          "and": null,
          "uuid": "fab2fc85-d9b3-4de1-adae-385b2e73b954",
          "state": "mousedown",
          "positive": true
        },
        "triggerOn": "frame",
        "workflowNodes": [
          "fa04a672-5cd8-442b-88ae-f37657b4bd2a",
          "1a701302-9eef-4ce1-8216-8a0f8eee2358"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.315Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "06276bf0-29ab-4ca1-b5b7-dc3bb22540eb",
      "nodeType": "trigger",
      "nodeName": "Update",
      "node": {
        "then": "84ad64ff-7bbb-4bec-a930-0405fe027130",
        "condition": {
          "or": null,
          "and": null,
          "uuid": "f7c0af0c-4a2a-4680-963a-06ef2c29b630",
          "state": "update",
          "positive": true
        },
        "triggerOn": "frame",
        "workflowNodes": [
          "e38fd1de-f81b-4286-9336-1e078ce27c90",
          "4a7b4f60-ad97-4c32-b978-80fd789e9190",
          "84ad64ff-7bbb-4bec-a930-0405fe027130",
          "01d149c8-63ff-48ef-9dc3-abd2b092d90a",
          "d02415ac-7936-4a68-9675-e5594855cdf4",
          "9984d64b-4624-4872-a9fe-4ca5b33f4589",
          "3ec0a393-06f8-41ce-8fe6-60aada47eed6",
          "e958144c-cee4-4436-8e6b-42a959c64608",
          "f0bc121b-815b-49c1-a6f6-d278041bbcbd",
          "930e1e43-b269-4bab-a481-ea23a47de476",
          "5102e8f2-ac87-409e-bd65-70e4686d1845",
          "e1153e4b-04d2-41d0-a016-685986ca59a6",
          "23d882b5-1f9d-428a-ad2f-f22787350c29",
          "49879443-233a-464a-aafa-f45124b3a40b",
          "d492e27e-5c5c-434b-87ad-76f96d27503e",
          "524a396e-ce32-4b86-8962-23295f90d3ea",
          "6c34a6ae-2175-42e0-b3e8-901034800dba",
          "7756770d-1496-466e-94a2-ecb7199be61e"
        ]
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:19:45.327Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "d492e27e-5c5c-434b-87ad-76f96d27503e",
      "nodeType": "sequential",
      "nodeName": "Bullet Logic",
      "node": {
        "then": [
          "e958144c-cee4-4436-8e6b-42a959c64608",
          "524a396e-ce32-4b86-8962-23295f90d3ea"
        ]
      },
      "createdAt": "2025-11-18T08:19:45.340Z",
      "updatedAt": "2025-11-18T08:19:45.340Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "7756770d-1496-466e-94a2-ecb7199be61e",
      "nodeType": "script",
      "nodeName": "Delete Bullet",
      "node": {
        "code": {
          "uuid": "aeb542d3-8128-4ce4-ae14-a256d5f29987",
          "async": false,
          "language": "ts",
          "references": []
        },
        "context": {
          "name": "Result",
          "type": "any"
        }
      },
      "createdAt": "2025-11-18T08:19:45.377Z",
      "updatedAt": "2025-11-18T08:19:45.377Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "6c34a6ae-2175-42e0-b3e8-901034800dba",
      "nodeType": "if",
      "nodeName": "Is Bullet Out of Bounds?",
      "node": {
        "then": "7756770d-1496-466e-94a2-ecb7199be61e",
        "expression": "dist2 > Math.hypot(310, 310)"
      },
      "createdAt": "2025-11-18T08:19:45.364Z",
      "updatedAt": "2025-11-18T08:22:50.542Z"
    },
    {
      "workspaceId": 61,
      "nodeId": "930e1e43-b269-4bab-a481-ea23a47de476",
      "nodeType": "if",
      "nodeName": "Is Bullet Hitting Client?",
      "node": {
        "then": "e1153e4b-04d2-41d0-a016-685986ca59a6",
        "expression": "dist < 20"
      },
      "createdAt": "2025-11-18T01:59:04.927Z",
      "updatedAt": "2025-11-18T08:44:34.161Z"
    }
  ],
  "codes": [
    "21c28463-aadd-4213-9826-8db34483d62d",
    "43aee427-35db-4fe2-94d1-2dd97dce3d4c",
    "603c4378-e62b-4b5d-bc96-72dd74222054",
    "28735243-bc9b-4eda-a7dd-4b276d4aa302",
    "d04a78b8-bf2d-4fe4-85cc-bb0800c82281",
    "0ab8f680-13f6-4c1d-885e-60106e43e946",
    "be706fc6-3b8d-4df2-9cc2-fca2433d0888",
    "bf9db7c0-dc24-4b47-b01d-7211373d42f9",
    "a6449967-5ff9-4cf5-b68e-7674b365270d",
    "10aa6d32-f010-45de-b146-cad65ad25b42",
    "6707da9a-9efb-4222-8e89-bec9568b8d76",
    "88e6157a-da7c-4a3a-bbda-2c5b2ece4734",
    "dcd75f19-dbcd-4ac5-8b55-0a0ef9cdf3bf",
    "9a7d6b96-9101-416f-a51f-8603d2dc08d8",
    "30de915c-ea56-4b16-95e8-61baff2e6a32",
    "610ac726-73b1-4fbe-9246-da7c281bd2fe",
    "5fe0e1ba-25de-4213-95e5-590bc2476f61",
    "94054942-7661-4af9-9592-ecd88c744026",
    "6d33c34a-4efa-4224-8f33-e5b3f86f356b",
    "25890a1e-25dc-4942-884a-071af082aed4",
    "aeb542d3-8128-4ce4-ae14-a256d5f29987"
  ]
} as const;