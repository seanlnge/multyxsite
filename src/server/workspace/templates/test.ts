export const TestTemplate = {
    configuration: {
        gameId: -12345,
        version: "test-template",
    },
    groups: [
        {
            id: "default-workflow",
            label: "Workflows",
            headIds: ["b3ed9ba6-5c6f-4c6e-bc47-9b11b4b5d643"],
            headPositions: {
                "b3ed9ba6-5c6f-4c6e-bc47-9b11b4b5d643": { x: 0, y: 0 },
            },
        },
    ],
    workspaceNodes: [
        {
            workspaceId: -12345,
            nodeId: "3b2d7a4e-3c6a-44f9-8c1f-76a2b5e9f201",
            node: {
                id: "3b2d7a4e-3c6a-44f9-8c1f-76a2b5e9f201",
                nodeType: "team",
                node: {
                    id: "3b2d7a4e-3c6a-44f9-8c1f-76a2b5e9f201",
                    name: "Test Team",
                    schema: {
                        name: { type: "string", id: null },
                        color: { type: "string", id: null },
                    },
                }
            },
            createdAt: "2025-12-13T00:00:00.000Z",
            updatedAt: "2025-12-13T00:00:00.000Z",
        },
        {
            workspaceId: -12345,
            nodeId: "f77b0f8c-62d5-4f3e-9d4a-6fce2a5c1b12",
            node: {
                id: "f77b0f8c-62d5-4f3e-9d4a-6fce2a5c1b12",
                nodeType: "player",
                node: {
                    id: "f77b0f8c-62d5-4f3e-9d4a-6fce2a5c1b12",
                    name: "Test Player",
                    schema: {
                        username: { type: "string", id: null },
                        score: { type: "number", id: null },
                        team: { type: "team", id: "3b2d7a4e-3c6a-44f9-8c1f-76a2b5e9f201" },
                    },
                }
            },
            createdAt: "2025-12-13T00:00:00.000Z",
            updatedAt: "2025-12-13T00:00:00.000Z",
        },
        {
            workspaceId: -12345,
            nodeId: "b3ed9ba6-5c6f-4c6e-bc47-9b11b4b5d643",
            node: {
                id: "b3ed9ba6-5c6f-4c6e-bc47-9b11b4b5d643",
                nodeType: "workflow",
                type: "trigger",
                variables: {},
                parameters: [
                    {
                        nodeType: "value",
                        isLiteral: true,
                        type: "boolean",
                        value: true,
                    },
                ],
                body: [
                    {
                        id: "a815c4e4-7e5b-4d7a-8266-0b05f2ec94e5",
                        nodeType: "workflow",
                        type: "if",
                        variables: {},
                        parameters: [
                            {
                                nodeType: "value",
                                isLiteral: false,
                                type: "boolean",
                                operation: "equals",
                                parameters: [
                                    {
                                        nodeType: "value",
                                        isLiteral: false,
                                        type: "number",
                                        operation: "add",
                                        parameters: [
                                            {
                                                nodeType: "value",
                                                isLiteral: true,
                                                type: "number",
                                                value: 3,
                                            },
                                            {
                                                nodeType: "value",
                                                isLiteral: true,
                                                type: "number",
                                                value: 3,
                                            },
                                        ],
                                    },
                                    {
                                        nodeType: "value",
                                        isLiteral: true,
                                        type: "number",
                                        value: 6,
                                    },
                                ],
                            },
                        ],
                        body: [
                            {
                                id: "3f4e985a-63b0-44ff-a5d2-f7b9e94b8c42",
                                nodeType: "workflow",
                                type: "loopFor",
                                variables: {},
                                parameters: [
                                    {
                                        nodeType: "value",
                                        isLiteral: true,
                                        type: "number",
                                        value: 5,
                                    },
                                ],
                                body: [],
                            },
                        ],
                    },
                    {
                        id: "b64504e3-1f4a-4b9a-8ea2-f2d3a6fd5b2a",
                        nodeType: "workflow",
                        type: "if",
                        variables: {},
                        parameters: [
                            {
                                nodeType: "value",
                                isLiteral: false,
                                type: "boolean",
                                operation: "greaterThan",
                                parameters: [
                                    {
                                        nodeType: "value",
                                        isLiteral: false,
                                        type: "number",
                                        operation: "add",
                                        parameters: [
                                            {
                                                nodeType: "value",
                                                isLiteral: true,
                                                type: "number",
                                                value: 4,
                                            },
                                            {
                                                nodeType: "value",
                                                isLiteral: true,
                                                type: "number",
                                                value: 7,
                                            },
                                        ],
                                    },
                                    {
                                        nodeType: "value",
                                        isLiteral: true,
                                        type: "number",
                                        value: 7,
                                    },
                                ],
                            },
                        ],
                        body: [],
                    },
                ],
            },
            createdAt: "2025-12-13T00:00:00.000Z",
            updatedAt: "2025-12-13T00:00:00.000Z",
        },
    ],
    codes: [],
} as const;
