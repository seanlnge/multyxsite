export const EmptyTemplate = {
    "configuration": {
      "gameId": -696969,
      "version": "this doesn't matter lol"
    },
    "workspaceNodes": [
      {
        "workspaceId": -696969,
        "nodeId": "9e7d7703-34b0-4c5a-a54e-cad6ea6d9bd3",
        "node": {
          "id": "9e7d7703-34b0-4c5a-a54e-cad6ea6d9bd3",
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
          "body": [],
        },
        "createdAt": "2025-11-07T17:30:55.419Z",
        "updatedAt": "2025-11-14T05:02:54.457Z"
      },
      
      {
        workspaceId: -696969,
        nodeId: "f77b0f8c-62d5-4f3e-9d4a-6fce2a5c1b12",
        node: {
            id: "f77b0f8c-62d5-4f3e-9d4a-6fce2a5c1b12",
            nodeType: "player",
            node: {
                id: "f77b0f8c-62d5-4f3e-9d4a-6fce2a5c1b12",
                name: "Player",
                schema: {},
            }
        },
        createdAt: "2025-12-13T00:00:00.000Z",
        updatedAt: "2025-12-13T00:00:00.000Z",
    },
    ],
    "groups": [
      {
        "id": "default-workflow",
        "label": "Workflows",
        "headIds": ["9e7d7703-34b0-4c5a-a54e-cad6ea6d9bd3"],
        "headPositions": {
          "9e7d7703-34b0-4c5a-a54e-cad6ea6d9bd3": { "x": 0, "y": 0 }
        }
      }
    ],
    "codes": []
} as const;