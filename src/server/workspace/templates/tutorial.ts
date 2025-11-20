export const TutorialTemplate = {
    "configuration": {
      "gameId": 19,
      "version": "41705880-b940-4aab-bfbc-ee734abecaca"
    },
    "workspaceNodes": [
      {
        "workspaceId": 19,
        "nodeId": "b1705e94-67db-4602-8276-2b418090c7bc",
        "nodeType": "action",
        "nodeName": "Players.addClient",
        "node": {
          "then": "5c848ff1-6542-4682-ad35-1bbf400dfb0f",
          "action": {
            "arguments": [
              {
                "name": "c",
                "value": "Client"
              }
            ],
            "basisNode": "85e7e12b-a009-4e57-b04f-272acf068353",
            "basisType": "team",
            "actionType": "addClient"
          }
        },
        "createdAt": "2025-11-20T10:38:02.449Z",
        "updatedAt": "2025-11-20T10:38:02.449Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "5c848ff1-6542-4682-ad35-1bbf400dfb0f",
        "nodeType": "director",
        "nodeName": "Director",
        "node": {
          "displayId": "59befa83-4427-4fc5-8cd5-e5503877baeb",
          "sendExpression": "Client"
        },
        "createdAt": "2025-11-20T10:38:02.673Z",
        "updatedAt": "2025-11-20T10:38:02.673Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "174e93ff-2b24-487e-9450-dcb7d4932ebb",
        "nodeType": "if",
        "nodeName": "If",
        "node": {
          "then": "05ee1f3e-df01-43c3-a0ba-833fe87c47b2",
          "expression": "client.self.username"
        },
        "createdAt": "2025-11-20T10:38:02.903Z",
        "updatedAt": "2025-11-20T10:38:02.903Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "40c9e28a-e9b6-4f21-a06b-82de727c7d17",
        "nodeType": "display",
        "nodeName": "Enter Username",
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
            "9977f5d7-0b75-4f0e-aad2-fe2742064546",
            "6bdf5806-5725-4f88-8c60-772b899b3e14",
            "9166fabd-918f-4edf-b8af-b82b31ebe147"
          ]
        },
        "createdAt": "2025-11-20T10:21:55.338Z",
        "updatedAt": "2025-11-20T10:21:55.338Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "9977f5d7-0b75-4f0e-aad2-fe2742064546",
        "nodeType": "input",
        "nodeName": "Username Box",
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
          "update": {
            "uuid": "52e2e69c-f300-44aa-9f18-4657bef1f33b",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {},
          "disabled": false,
          "position": {
            "x": "0px",
            "y": "200px",
            "width": "20%",
            "anchor": "bottom",
            "height": "40px",
            "zIndex": 0,
            "rotation": 0
          },
          "placeholder": "Enter your username..."
        },
        "createdAt": "2025-11-20T10:21:55.338Z",
        "updatedAt": "2025-11-20T10:21:55.338Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "5a488a8c-14a7-4e7e-a8b4-e37dac2a5b2b",
        "nodeType": "client",
        "nodeName": "Client",
        "node": {
          "schema": "interface ClientSchema {\n\tself: {\n\t\tusername: string;\n\t};\n}",
          "controller": [
            "mousedown"
          ]
        },
        "createdAt": "2025-11-20T10:21:55.338Z",
        "updatedAt": "2025-11-20T10:35:07.173Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "9166fabd-918f-4edf-b8af-b82b31ebe147",
        "nodeType": "text",
        "nodeName": "Title",
        "node": {
          "text": "Clicker Game",
          "style": {
            "text": {
              "size": "36px",
              "wrap": "wrap",
              "align": "center",
              "color": "#000000",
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
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "actions": {},
          "position": {
            "x": "0px",
            "y": "200px",
            "width": "100%",
            "anchor": "top",
            "height": "100px",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:21:55.339Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "85e7e12b-a009-4e57-b04f-272acf068353",
        "nodeType": "team",
        "nodeName": "Players",
        "node": {
          "schema": "interface PlayersSchema {\n\tself: {\n\t\t// Define the schema for Players.self\n\t\ttotalClicks: number;\n\t\tlastClicker: string;\n\t};\n}"
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:21:55.339Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "b24cd606-59fe-4efc-b774-3c30c9fe9435",
        "nodeType": "script",
        "nodeName": "Script",
        "node": {
          "code": {
            "uuid": "57503219-16e0-4a82-b5ed-66ec8753a23e",
            "async": false,
            "language": "ts",
            "references": []
          }
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:21:55.339Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "c853402d-b44f-45b4-946a-4fa0a9793ee7",
        "nodeType": "trigger",
        "nodeName": "Initialize",
        "node": {
          "then": "b24cd606-59fe-4efc-b774-3c30c9fe9435",
          "condition": {
            "or": null,
            "and": null,
            "uuid": "multyx",
            "state": "initialize",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "b24cd606-59fe-4efc-b774-3c30c9fe9435"
          ]
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:21:55.339Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "59befa83-4427-4fc5-8cd5-e5503877baeb",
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
            "f611a4bc-048a-4fae-80d9-66fba795b012",
            "55c19f32-a336-4dd2-a8ab-c88a02b52c9b"
          ]
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:21:55.339Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "55c19f32-a336-4dd2-a8ab-c88a02b52c9b",
        "nodeType": "text",
        "nodeName": "Last Click",
        "node": {
          "text": "No one was the last click",
          "style": {
            "text": {
              "size": "24px",
              "wrap": "wrap",
              "align": "center",
              "color": "#000000",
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
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "update": {
            "uuid": "824afb28-2437-41bb-9dc6-891a32936dd6",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {},
          "position": {
            "x": "0px",
            "y": "20%",
            "width": "100%",
            "anchor": "center",
            "height": "100px",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:21:55.339Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "f611a4bc-048a-4fae-80d9-66fba795b012",
        "nodeType": "text",
        "nodeName": "Click Count",
        "node": {
          "text": "0",
          "style": {
            "text": {
              "size": "72px",
              "wrap": "wrap",
              "align": "center",
              "color": "#000000",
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
              "color": "#ffffff",
              "opacity": 1
            }
          },
          "update": {
            "uuid": "1c0e9795-37ce-4274-b86f-e40d62c146ee",
            "async": false,
            "language": "js",
            "references": []
          },
          "actions": {},
          "position": {
            "x": "0px",
            "y": "-20%",
            "width": "100%",
            "anchor": "center",
            "height": "100px",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:21:55.339Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "6bdf5806-5725-4f88-8c60-772b899b3e14",
        "nodeType": "button",
        "nodeName": "Enter Game",
        "node": {
          "text": "Join Game",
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
          "actions": {
            "onClick": {
              "uuid": "a648792e-73da-499e-89fd-d878d9c787e6",
              "async": false,
              "language": "js",
              "references": [
                "9977f5d7-0b75-4f0e-aad2-fe2742064546"
              ]
            }
          },
          "children": [],
          "position": {
            "x": "0px",
            "y": "140px",
            "width": "20%",
            "anchor": "bottom",
            "height": "40px",
            "zIndex": 0,
            "rotation": 0
          }
        },
        "createdAt": "2025-11-20T10:21:55.338Z",
        "updatedAt": "2025-11-20T10:35:07.420Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "4757f0db-3881-4d8c-9878-2a5a776d621a",
        "nodeType": "script",
        "nodeName": "Set Username",
        "node": {
          "code": {
            "uuid": "2968aec1-c24c-4b17-86ba-e37105d7d034",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "b1705e94-67db-4602-8276-2b418090c7bc",
          "context": {
            "name": "Result",
            "type": "any"
          }
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:38:03.110Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "05ee1f3e-df01-43c3-a0ba-833fe87c47b2",
        "nodeType": "script",
        "nodeName": "Add a Click",
        "node": {
          "code": {
            "uuid": "22317a19-2713-471b-ad0b-ee167fd7a8f0",
            "async": false,
            "language": "ts",
            "references": []
          },
          "then": "d33e01d6-eb2a-4e07-8827-be5fecb5ce6f",
          "context": {
            "name": "Result",
            "type": "any"
          }
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:35:07.857Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "1ebbb911-2b9d-425d-b969-803164f76089",
        "nodeType": "trigger",
        "nodeName": "User Clicks",
        "node": {
          "then": "174e93ff-2b24-487e-9450-dcb7d4932ebb",
          "context": {
            "name": "client",
            "type": "Client"
          },
          "condition": {
            "or": null,
            "and": null,
            "uuid": "5a488a8c-14a7-4e7e-a8b4-e37dac2a5b2b",
            "state": "mousedown",
            "positive": true
          },
          "triggerOn": "frame",
          "workflowNodes": [
            "05ee1f3e-df01-43c3-a0ba-833fe87c47b2",
            "d33e01d6-eb2a-4e07-8827-be5fecb5ce6f",
            "174e93ff-2b24-487e-9450-dcb7d4932ebb"
          ]
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:38:02.667Z"
      },
      {
        "workspaceId": 19,
        "nodeId": "f19eac1f-26f9-4ee6-adf3-63a26d397a85",
        "nodeType": "receiver",
        "nodeName": "Join",
        "node": {
          "then": "4757f0db-3881-4d8c-9878-2a5a776d621a",
          "context": {
            "name": "Username",
            "type": "string"
          },
          "signalName": "join",
          "clientContext": {
            "name": "Client",
            "type": "Client"
          },
          "workflowNodes": [
            "4757f0db-3881-4d8c-9878-2a5a776d621a",
            "b1705e94-67db-4602-8276-2b418090c7bc",
            "5c848ff1-6542-4682-ad35-1bbf400dfb0f"
          ]
        },
        "createdAt": "2025-11-20T10:21:55.339Z",
        "updatedAt": "2025-11-20T10:38:02.889Z"
      }
    ],
    "codes": [
      "a648792e-73da-499e-89fd-d878d9c787e6",
      "52e2e69c-f300-44aa-9f18-4657bef1f33b",
      "22317a19-2713-471b-ad0b-ee167fd7a8f0",
      "57503219-16e0-4a82-b5ed-66ec8753a23e",
      "2968aec1-c24c-4b17-86ba-e37105d7d034",
      "824afb28-2437-41bb-9dc6-891a32936dd6",
      "1c0e9795-37ce-4274-b86f-e40d62c146ee"
    ]
  } as const;