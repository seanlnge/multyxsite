export const ShooterTemplate = {
    "configuration": {
      "gameId": 8,
      "version": "150fa56f-79b9-43ac-b5b0-8727b8c907ca"
    },
    "workspaceNodes": [
      {
        "workspaceId": 8,
        "nodeId": "5e67ecf0-8288-4152-9a1f-b3483774cbe6",
        "nodeType": "if",
        "nodeName": "If",
        "node": {
          "then": "8ae708e4-0d63-47a9-9faa-be8d1d96da37",
          "expression": "dist < 10"
        },
        "createdAt": "2025-11-10T20:09:33.365Z",
        "updatedAt": "2025-11-10T20:47:11.294Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "33414b83-e319-4b71-a4d0-6064deafc011",
        "nodeType": "loop",
        "nodeName": "Loop",
        "node": {
          "then": "dda22962-3eea-4c0a-9644-46d02fd6d4a2",
          "context": {
            "name": "bullet",
            "type": "{ x: number; y: number; speed: number }"
          },
          "iterableExpression": "Engine.self.bullets"
        },
        "createdAt": "2025-11-07T18:28:40.378Z",
        "updatedAt": "2025-11-10T19:31:16.813Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "19b0c02f-63dc-4137-8c18-75fa3111d65f",
        "nodeType": "call",
        "nodeName": "Call",
        "node": {
          "then": "5e67ecf0-8288-4152-9a1f-b3483774cbe6",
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
          "functionUuid": "261836f0-8ef1-49d4-81e5-d0a7a8f2fa6b"
        },
        "createdAt": "2025-11-10T19:31:17.535Z",
        "updatedAt": "2025-11-10T20:09:32.978Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "ab5664a1-2ac8-471a-aad4-117209fbb454",
        "nodeType": "loop",
        "nodeName": "Loop3",
        "node": {
          "then": "19b0c02f-63dc-4137-8c18-75fa3111d65f",
          "context": {
            "name": "client",
            "type": "Client"
          },
          "iterableExpression": "Engine.clients"
        },
        "createdAt": "2025-11-10T19:31:17.112Z",
        "updatedAt": "2025-11-10T19:31:17.112Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "261836f0-8ef1-49d4-81e5-d0a7a8f2fa6b",
        "nodeType": "function",
        "nodeName": "Distance",
        "node": {
          "code": {
            "uuid": "9cf1d044-ac0a-42f3-98ba-4126481de580",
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
        "createdAt": "2025-11-10T19:31:17.313Z",
        "updatedAt": "2025-11-10T19:31:17.313Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "fa6a5304-79b2-4d90-9245-771d7caa8087",
        "nodeType": "script",
        "nodeName": "Move Client",
        "node": {
          "code": {
            "uuid": "aa052af3-9919-488b-a22c-766f1d5540ad",
            "async": false,
            "language": "ts",
            "references": []
          }
        },
        "createdAt": "2025-11-10T18:59:35.264Z",
        "updatedAt": "2025-11-14T05:21:00.748Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "7721a288-7f3d-4896-b61f-bee001e194d6",
        "nodeType": "receiver",
        "nodeName": "Join Game",
        "node": {
          "then": "06e957db-ab8e-42f1-a2de-1f15f790ca02",
          "context": {
            "name": "Signal",
            "type": "any"
          },
          "signalName": "joinGame",
          "clientContext": {
            "name": "Client",
            "type": "Client"
          },
          "workflowNodes": [
            "06e957db-ab8e-42f1-a2de-1f15f790ca02",
            "85798631-27d6-4450-bf3c-ebf25b47f29e",
            "8ff7adc1-0d8c-4886-a84b-3275be31c350",
            "d649103f-1fe5-49e5-80af-8b49ff603b27"
          ]
        },
        "createdAt": "2025-11-07T18:25:53.759Z",
        "updatedAt": "2025-11-12T19:17:17.855Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "06e957db-ab8e-42f1-a2de-1f15f790ca02",
        "nodeType": "action",
        "nodeName": "Engine.addClient",
        "node": {
          "then": "85798631-27d6-4450-bf3c-ebf25b47f29e",
          "action": {
            "arguments": [
              {
                "name": "c",
                "value": "Client"
              }
            ],
            "basisNode": "43f9c4a7-950e-437c-9dfb-b4ac5e07ddc9",
            "basisType": "team",
            "actionType": "addClient"
          }
        },
        "createdAt": "2025-11-07T18:25:53.988Z",
        "updatedAt": "2025-11-14T18:59:58.101Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "dda22962-3eea-4c0a-9644-46d02fd6d4a2",
        "nodeType": "script",
        "nodeName": "Move Bullet",
        "node": {
          "code": {
            "uuid": "ac1e7fd2-4ff7-4b76-96a9-4541b7cd4727",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "ab5664a1-2ac8-471a-aad4-117209fbb454"
        },
        "createdAt": "2025-11-10T19:31:16.923Z",
        "updatedAt": "2025-11-14T05:21:00.567Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "2f0dcbb3-50f2-4d71-bc98-688a2ed478ec",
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
              "color": "#4d1782",
              "opacity": 1
            }
          },
          "actions": {},
          "children": [],
          "position": {
            "x": "0px",
            "y": "0px",
            "width": "25%",
            "anchor": "center",
            "height": "60%",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-07T17:57:34.980Z",
        "updatedAt": "2025-11-07T18:10:11.994Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "43f9c4a7-950e-437c-9dfb-b4ac5e07ddc9",
        "nodeType": "team",
        "nodeName": "Engine",
        "node": {
          "schema": "interface EngineSchema {\n\tself: {\n\t\t// Define the schema for Engine.self\n\t};\n}"
        },
        "createdAt": "2025-11-07T17:57:34.038Z",
        "updatedAt": "2025-11-07T17:57:34.038Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "590ec758-1511-4107-97f3-4adfd6eedfa8",
        "nodeType": "trigger",
        "nodeName": "Client Join",
        "node": {
          "then": "342eed67-cd25-4dfa-a307-59dfd825e511",
          "context": {
            "name": "Client",
            "type": "Client"
          },
          "condition": {
            "or": null,
            "and": null,
            "uuid": "9e7d7703-34b0-4c5a-a54e-cad6ea6d9bd3",
            "state": "join",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "342eed67-cd25-4dfa-a307-59dfd825e511"
          ]
        },
        "createdAt": "2025-11-07T17:57:34.278Z",
        "updatedAt": "2025-11-07T17:57:34.278Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "723fe87f-7403-449e-b41e-092a92222615",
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
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "actions": {},
          "children": [
            "2f0dcbb3-50f2-4d71-bc98-688a2ed478ec",
            "92be772e-2ad1-4815-86a2-370518a14948",
            "29492746-7b3d-4456-b1ad-dd8c3cf48f97",
            "c443f6ca-7ec5-4e54-8e2d-535ab2ee2dad"
          ]
        },
        "createdAt": "2025-11-07T17:57:34.510Z",
        "updatedAt": "2025-11-07T18:10:11.766Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "9e7d7703-34b0-4c5a-a54e-cad6ea6d9bd3",
        "nodeType": "client",
        "nodeName": "Client",
        "node": {
          "schema": "interface ClientSchema {\n\tself: {\n\t\tx: number;\n\t\ty: number;\n\t\tcolor: string;\n\t\thealth: number;\n\t};\n}",
          "controller": [
            "mousemove"
          ]
        },
        "createdAt": "2025-11-07T17:30:55.419Z",
        "updatedAt": "2025-11-14T05:02:54.457Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "c443f6ca-7ec5-4e54-8e2d-535ab2ee2dad",
        "nodeType": "input",
        "nodeName": "Name",
        "node": {
          "type": "text",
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
          "value": null,
          "actions": {},
          "disabled": false,
          "position": {
            "x": "0px",
            "y": "020%",
            "width": "80%",
            "anchor": "bottom",
            "height": "30px",
            "parent": "2f0dcbb3-50f2-4d71-bc98-688a2ed478ec",
            "zIndex": 0,
            "rotation": 0
          },
          "placeholder": "Enter your name..."
        },
        "createdAt": "2025-11-07T18:10:12.695Z",
        "updatedAt": "2025-11-07T18:10:12.695Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "ef4e8acb-e83c-4c56-ae60-16e51708f98a",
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
            "3230a310-ff3f-448f-a416-9164e780ad26"
          ]
        },
        "createdAt": "2025-11-07T18:26:46.330Z",
        "updatedAt": "2025-11-14T05:26:37.282Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "8ff7adc1-0d8c-4886-a84b-3275be31c350",
        "nodeType": "director",
        "nodeName": "Director",
        "node": {
          "displayId": "ef4e8acb-e83c-4c56-ae60-16e51708f98a",
          "sendExpression": "Client"
        },
        "createdAt": "2025-11-07T18:26:46.550Z",
        "updatedAt": "2025-11-13T03:36:38.031Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "342eed67-cd25-4dfa-a307-59dfd825e511",
        "nodeType": "director",
        "nodeName": "Director",
        "node": {
          "displayId": "723fe87f-7403-449e-b41e-092a92222615",
          "sendExpression": "Client"
        },
        "createdAt": "2025-11-07T17:57:34.744Z",
        "updatedAt": "2025-11-07T20:07:13.387Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "85798631-27d6-4450-bf3c-ebf25b47f29e",
        "nodeType": "script",
        "nodeName": "Initialize Player",
        "node": {
          "code": {
            "uuid": "25f083dc-114e-4d73-b952-954576c653f1",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "8ff7adc1-0d8c-4886-a84b-3275be31c350"
        },
        "createdAt": "2025-11-07T18:25:54.211Z",
        "updatedAt": "2025-11-14T21:35:23.899Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "f77affe9-612e-4489-9600-b3c905016ef2",
        "nodeType": "loop",
        "nodeName": "Loop2",
        "node": {
          "then": "fa6a5304-79b2-4d90-9245-771d7caa8087",
          "context": {
            "name": "client",
            "type": "Client"
          },
          "iterableExpression": "Engine.clients"
        },
        "createdAt": "2025-11-10T18:59:35.073Z",
        "updatedAt": "2025-11-10T18:59:35.073Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "d337396c-9fa2-4e24-99ae-9919f9444af4",
        "nodeType": "sequential",
        "nodeName": "Sequential",
        "node": {
          "then": [
            "f77affe9-612e-4489-9600-b3c905016ef2",
            "33414b83-e319-4b71-a4d0-6064deafc011"
          ]
        },
        "createdAt": "2025-11-10T18:59:34.874Z",
        "updatedAt": "2025-11-10T20:49:07.269Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "8ae708e4-0d63-47a9-9faa-be8d1d96da37",
        "nodeType": "script",
        "nodeName": "Bullet Hit Client",
        "node": {
          "code": {
            "uuid": "1cde3468-d796-4134-b7fb-ed631f76bc01",
            "async": false,
            "language": "ts",
            "references": []
          }
        },
        "createdAt": "2025-11-10T20:47:10.990Z",
        "updatedAt": "2025-11-10T20:47:16.568Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "29492746-7b3d-4456-b1ad-dd8c3cf48f97",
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
            "uuid": "5346190a-4d7d-405f-8c43-fc2f704fda33",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {
            "onClick": {
              "uuid": "98fc5df5-3b5d-4662-9620-13a9f15bc084",
              "async": false,
              "language": "ts",
              "references": [
                "c443f6ca-7ec5-4e54-8e2d-535ab2ee2dad"
              ]
            }
          },
          "children": [],
          "position": {
            "x": "0px",
            "y": "10%",
            "width": "80%",
            "anchor": "bottom",
            "height": "30px",
            "parent": "2f0dcbb3-50f2-4d71-bc98-688a2ed478ec",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-07T18:10:12.462Z",
        "updatedAt": "2025-11-12T07:50:30.991Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "92be772e-2ad1-4815-86a2-370518a14948",
        "nodeType": "text",
        "nodeName": "Title",
        "node": {
          "text": "Simple Shooter 2",
          "style": {
            "text": {
              "size": "32px",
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
              "color": "#4d1782",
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
            "y": "10%",
            "width": "100%",
            "anchor": "top",
            "height": "100px",
            "parent": "2f0dcbb3-50f2-4d71-bc98-688a2ed478ec",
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
        "createdAt": "2025-11-07T17:57:35.210Z",
        "updatedAt": "2025-11-14T05:02:54.204Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "ca4795b3-28ae-4d7c-a39d-18f3a1be61d2",
        "nodeType": "trigger",
        "nodeName": "Update",
        "node": {
          "then": "d337396c-9fa2-4e24-99ae-9919f9444af4",
          "condition": {
            "or": null,
            "and": null,
            "uuid": "43f9c4a7-950e-437c-9dfb-b4ac5e07ddc9",
            "state": "update",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "33414b83-e319-4b71-a4d0-6064deafc011",
            "4a7b4f60-ad97-4c32-b978-80fd789e9190",
            "d337396c-9fa2-4e24-99ae-9919f9444af4",
            "01d149c8-63ff-48ef-9dc3-abd2b092d90a",
            "f77affe9-612e-4489-9600-b3c905016ef2",
            "fa6a5304-79b2-4d90-9245-771d7caa8087",
            "dda22962-3eea-4c0a-9644-46d02fd6d4a2",
            "ab5664a1-2ac8-471a-aad4-117209fbb454",
            "19b0c02f-63dc-4137-8c18-75fa3111d65f",
            "5e67ecf0-8288-4152-9a1f-b3483774cbe6",
            "5102e8f2-ac87-409e-bd65-70e4686d1845",
            "8ae708e4-0d63-47a9-9faa-be8d1d96da37",
            "23d882b5-1f9d-428a-ad2f-f22787350c29"
          ]
        },
        "createdAt": "2025-11-07T18:28:40.152Z",
        "updatedAt": "2025-11-14T05:21:01.117Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "2958c1e5-49cc-4646-9b1f-bbade144971a",
        "nodeType": "script",
        "nodeName": "Script",
        "node": {
          "code": {
            "uuid": "78dc54c7-dce1-4875-b924-0ef492d502e7",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "587d7e49-9b6c-4604-b8b3-5774b3df8ad1"
        },
        "createdAt": "2025-11-14T21:49:30.740Z",
        "updatedAt": "2025-11-14T21:58:29.430Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "3230a310-ff3f-448f-a416-9164e780ad26",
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
            "uuid": "788016af-1b24-47bb-a115-7198b907709a",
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
            "uuid": "52f1a70e-7f87-4826-bb9d-991517d182b4",
            "async": false,
            "language": "js",
            "references": []
          }
        },
        "createdAt": "2025-11-14T05:26:37.472Z",
        "updatedAt": "2025-11-14T19:24:08.148Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "d9c82d81-5dee-4f8d-91af-e9ad3c4413d0",
        "nodeType": "state",
        "nodeName": "Client Health 0",
        "node": {
          "code": {
            "uuid": "71eea75f-2596-4bba-aa70-ef1ddc790381",
            "async": false,
            "language": "ts",
            "references": []
          },
          "perClient": true
        },
        "createdAt": "2025-11-14T21:35:23.894Z",
        "updatedAt": "2025-11-14T21:35:23.894Z"
      },
      {
        "workspaceId": 8,
        "nodeId": "17f12561-5118-461b-a226-b73b2b432238",
        "nodeType": "trigger",
        "nodeName": "Initialize",
        "node": {
          "then": "2958c1e5-49cc-4646-9b1f-bbade144971a",
          "condition": {
            "or": null,
            "and": null,
            "uuid": "multyx",
            "state": "initialize",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "2958c1e5-49cc-4646-9b1f-bbade144971a",
            "587d7e49-9b6c-4604-b8b3-5774b3df8ad1"
          ]
        },
        "createdAt": "2025-11-14T21:49:29.843Z",
        "updatedAt": "2025-11-14T21:57:09.692Z"
      }
    ],
    "codes": [
      "98fc5df5-3b5d-4662-9620-13a9f15bc084",
      "25f083dc-114e-4d73-b952-954576c653f1",
      "8a1960be-024e-4979-a008-138ad9908ebd",
      "a67aed83-16a4-43e1-9b1b-080762d877c3",
      "aa052af3-9919-488b-a22c-766f1d5540ad",
      "ac1e7fd2-4ff7-4b76-96a9-4541b7cd4727",
      "9cf1d044-ac0a-42f3-98ba-4126481de580",
      "1cde3468-d796-4134-b7fb-ed631f76bc01",
      "19190286-1fb1-4d1a-93f7-747d1af715fd",
      "680aa9d7-b2b5-4c58-a4e4-52f5c03003d9",
      "70c43d41-c14d-4dfc-b623-5bc1b9cc3110",
      "8076d261-fdc6-43fa-8e7c-b1b0bb5a0fd0",
      "788016af-1b24-47bb-a115-7198b907709a",
      "52f1a70e-7f87-4826-bb9d-991517d182b4",
      "71eea75f-2596-4bba-aa70-ef1ddc790381",
      "78dc54c7-dce1-4875-b924-0ef492d502e7"
    ]
} as const;