export const TestTemplate = {
    configuration: {
        gameId: -12345,
        version: "test-template",
    },
    workspaceNodes: [
        {
            workspaceId: -12345,
            nodeId: "b3ed9ba6-5c6f-4c6e-bc47-9b11b4b5d643",
            nodeType: "trigger",
            nodeName: "Trigger",
            node: {
                then: "a815c4e4-7e5b-4d7a-8266-0b05f2ec94e5",
                condition: {
                    nodeType: "value",
                    isLiteral: true,
                    type: "boolean",
                    value: true,
                },
            },
            createdAt: "2025-12-13T00:00:00.000Z",
            updatedAt: "2025-12-13T00:00:00.000Z",
        },
        {
            workspaceId: -12345,
            nodeId: "a815c4e4-7e5b-4d7a-8266-0b05f2ec94e5",
            nodeType: "if",
            nodeName: "If (3 + 3) == 6",
            node: {
                body: "3f4e985a-63b0-44ff-a5d2-f7b9e94b8c42",
                then: "b64504e3-1f4a-4b9a-8ea2-f2d3a6fd5b2a",
                expression: {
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
            },
            createdAt: "2025-12-13T00:00:00.000Z",
            updatedAt: "2025-12-13T00:00:00.000Z",
        },
        {
            workspaceId: -12345,
            nodeId: "3f4e985a-63b0-44ff-a5d2-f7b9e94b8c42",
            nodeType: "loop",
            nodeName: "Loop 5",
            node: {
                iterateCount: {
                    nodeType: "value",
                    isLiteral: true,
                    type: "number",
                    value: 5,
                },
            },
            createdAt: "2025-12-13T00:00:00.000Z",
            updatedAt: "2025-12-13T00:00:00.000Z",
        },
        {
            workspaceId: -12345,
            nodeId: "b64504e3-1f4a-4b9a-8ea2-f2d3a6fd5b2a",
            nodeType: "if",
            nodeName: "If (4 + 7) > 7",
            node: {
                expression: {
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
            },
            createdAt: "2025-12-13T00:00:00.000Z",
            updatedAt: "2025-12-13T00:00:00.000Z",
        },
    ],
    codes: [],
} as const;


