import { z, type ZodType, type ZodTypeAny, type ZodDiscriminatedUnionOption } from "zod";
import { type ValueType, VariableSchema, type ParameterType, type Parameter, type ListValueType, ParameterSchema, ParameterTypeSchema } from "./value";

export type WorkflowNodeVariants = [
    {
        type: "describe";
    },
    {
        type: "create";
    },
    {
        type: "start";
    },
    {
        type: "createVariable";
    }
];

export type WorkflowNodeInfoEntry = {
    parameters: {
        // the index of the generic type parameter to use
        generic: number;
        // whether the parameter must be a variable
        isVariable?: true;
        // whether the variable spawns from this node
        isSpawn?: true;
        // whether the parameter is only used in the body of the node
        onlyBody?: true;
    }[];

    // the list of allowed types for the node's parameters
    generics: (ParameterType | number[])[][];

    // the string to display in the UI for the node, if number, it is the index of the parameter
    visibleString: (string | number)[];

    shortDescription: string;
    hasBody: boolean;
    category: string;
    bgColor: string;

    // the variant of the node to use, if undefined, utilize basic variant
    variant?: WorkflowNodeVariants[number];
}

/* Workflow node variants */
export const WorkflowNodeInfo = {
    playerJoin: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }],
        visibleString: ["When", 0, "joins"],
        shortDescription: "Starts a workflow when a player joins",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    playerLeave: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }],
        visibleString: ["When", 0, "leaves"],
        shortDescription: "Starts a workflow when a player leaves",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    whileEntityExists: {
        generics: [["entity"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }],
        visibleString: ["While", 0, "exists"],
        shortDescription: "Repeats work while an object exists",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    
    trigger: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["When", 0, "is true"],
        shortDescription: "Starts a workflow",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerClicks: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }],
        visibleString: ["When", 0, "clicks"],
        shortDescription: "Starts a workflow when a player clicks",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerIsPressing: {
        generics: [["player"], ["string"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }, { generic: 1 }],
        visibleString: ["When", 0, "is pressing key", 1],
        shortDescription: "Starts a workflow when a player is pressing a key",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerMouseMove: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }],
        visibleString: ["When", 0, "moves mouse"],
        shortDescription: "Starts a workflow when a player moves mouse",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerClicksOn: {
        generics: [["player"], ["entity"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }, { generic: 1, isVariable: true }],
        visibleString: ["When", 0, "clicks on", 1],
        shortDescription: "Starts a workflow when a player clicks on an object",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    whenStartsTouching: {
        generics: [["entity"], ["entity"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1, isVariable: true }],
        visibleString: ["When", 0, "starts touching", 1],
        shortDescription: "Starts a workflow when two objects start touching",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerKeyPress: {
        generics: [["player"], ["string"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }, { generic: 1 }],
        visibleString: ["When", 0, "starts pressing key", 1],
        shortDescription: "Starts a workflow when a player presses a key",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerKeyRelease: {
        generics: [["player"], ["string"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }, { generic: 1 }],
        visibleString: ["When", 0, "releases key", 1],
        shortDescription: "Starts a workflow when a player releases a key",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    gameStart: {
        generics: [],
        parameters: [],
        visibleString: ["When game starts"],
        shortDescription: "Starts a workflow when the game begins",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    gameUpdate: {
        generics: [],
        parameters: [],
        visibleString: ["When game updates"],
        shortDescription: "Runs every frame",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    loopFor: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Loop", 0, "times"],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopWhile: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Loop while", 0],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopOverList: {
        generics: [["any"], [[0]]],
        parameters: [
            { generic: 0, isVariable: true, isSpawn: true, onlyBody: true },
            { generic: 1 },
        ],
        visibleString: ["Loop over each", 0, "in", 1],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopForIndex: {
        generics: [["number"]],
        parameters: [
            { generic: 0, isVariable: true, isSpawn: true, onlyBody: true },
            { generic: 0 },
            { generic: 0 }
        ],
        visibleString: ["Loop from", 1, "to", 2, "with", 0],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopOverPlayers: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true, onlyBody: true }],
        visibleString: ["Loop over each player with", 0],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopEverySeconds: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Loop every", 0, "seconds"],
        shortDescription: "Repeats work every interval of seconds",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopEveryMilliseconds: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Loop every", 0, "milliseconds"],
        shortDescription: "Repeats work every interval of milliseconds",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },

    if: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["If", 0],
        shortDescription: "Conditional branch",
        hasBody: true,
        category: "conditions",
        bgColor: "bg-purple-500",
    },
    ifTouching: {
        generics: [["entity"], ["entity"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1, isVariable: true }],
        visibleString: ["If", 0, "is touching", 1],
        shortDescription: "Checks if two objects are touching",
        hasBody: true,
        category: "conditions",
        bgColor: "bg-purple-500",
    },

    waitForSeconds: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Wait for", 0, "seconds"],
        shortDescription: "Waits for a number of seconds",
        hasBody: false,
        category: "conditions",
        bgColor: "bg-fuchsia-500",
    },
    waitForMilliseconds: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Wait for", 0, "milliseconds"],
        shortDescription: "Waits for a number of milliseconds",
        hasBody: false,
        category: "conditions",
        bgColor: "bg-fuchsia-500",
    },
    waitUntil: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Wait until", 0],
        shortDescription: "Waits until a condition is true",
        hasBody: false,
        category: "conditions",
        bgColor: "bg-fuchsia-500",
    },

    describe: {
        generics: [["function"]],
        parameters: [{ generic: 0, isSpawn: true, isVariable: true }],
        visibleString: ["Describe", 0],
        shortDescription: "Describes a function",
        hasBody: true,
        category: "functions",
        bgColor: "bg-violet-500",
        variant: {
            type: "describe",
        },
    },
    start: {
        generics: [["function"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["Start function"],
        shortDescription: "Starts a function and saves the result",
        hasBody: false,
        category: "functions",
        bgColor: "bg-violet-500",
        variant: {
            type: "start",
        },
    },
    stop: {
        generics: [["function"]],
        parameters: [{ generic: 0, isVariable: true }],
        visibleString: ["Stop", 0],
        shortDescription: "Stops all event nodes in a function",
        hasBody: true,
        category: "functions",
        bgColor: "bg-violet-500",
    },

    create: {
        generics: [["entity"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["Create", 0],
        shortDescription: "Creates an object from an entity",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
        variant: {
            type: "create",
        },
    },
    createUi: {
        generics: [["ui"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["Create UI element", 0],
        shortDescription: "Creates a UI element from a template",
        hasBody: false,
        category: "ui",
        bgColor: "bg-blue-500",
        variant: {
            type: "create",
        },
    },
    destroyUi: {
        generics: [["ui"]],
        parameters: [{ generic: 0, isVariable: true }],
        visibleString: ["Delete UI element", 0],
        shortDescription: "Deletes a UI element",
        hasBody: false,
        category: "ui",
        bgColor: "bg-blue-500",
    },
    destroy: {
        generics: [["entity"]],
        parameters: [{ generic: 0, isVariable: true }],
        visibleString: ["Destroy", 0],
        shortDescription: "Destroys an object",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    moveObject: {
        generics: [["entity"], ["vector"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Move", 0, "to", 1],
        shortDescription: "Moves an object to a position",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    moveObjectLeft: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Move", 0, "left", 1, "units"],
        shortDescription: "Moves an object left",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    moveObjectRight: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Move", 0, "right", 1, "units"],
        shortDescription: "Moves an object right",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    moveObjectUp: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Move", 0, "up", 1, "units"],
        shortDescription: "Moves an object up",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    moveObjectDown: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Move", 0, "down", 1, "units"],
        shortDescription: "Moves an object down",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    moveObjectDirection: {
        generics: [["entity"], ["number"], ["vector"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }, { generic: 2 }],
        visibleString: ["Move", 0, 1, "units toward", 2],
        shortDescription: "Moves an object in a direction",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    addForce: {
        generics: [["entity"], ["vector"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Apply force", 1, "on entity", 0],
        shortDescription: "Adds a force vector to an object",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    setForce: {
        generics: [["entity"], ["vector"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Set force of", 0, "to", 1],
        shortDescription: "Sets the force vector of an object",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    applyFriction: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Set friction of", 0, "to", 1],
        shortDescription: "Set friction to an entity",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    applyGravity: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Set gravity of", 0, "to", 1],
        shortDescription: "Sets the gravity of an object",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    removeAllForces: {
        generics: [["entity"]],
        parameters: [{ generic: 0, isVariable: true }],
        visibleString: ["Remove all forces on entity", 0],
        shortDescription: "Removes all forces on an object",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    rotateObject: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Rotate", 0, "by", 1, "degrees counterclockwise"],
        shortDescription: "Rotates an object by a number of degrees",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    rotateObjectTo: {
        generics: [["entity"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Rotate", 0, "to", 1, "degrees counterclockwise"],
        shortDescription: "Rotates an object to a number of degrees",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },
    faceObject: {
        generics: [["entity"], ["vector"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Make", 0, "face towards", 1],
        shortDescription: "Makes an object face a vector",
        hasBody: false,
        category: "entities",
        bgColor: "bg-violet-500",
    },

    anchorUi: {
        generics: [["ui"], ["entity"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1, isVariable: true }],
        visibleString: ["Anchor", 0, "to", 1],
        shortDescription: "Anchors a UI element to an entity",
        hasBody: false,
        category: "ui",
        bgColor: "bg-blue-500",
    },
    setUiPosition: {
        generics: [["ui"], ["vector"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Set relative position of", 0, "to", 1],
        shortDescription: "Sets the relative position of a UI element",
        hasBody: false,
        category: "ui",
        bgColor: "bg-blue-500",
    },
    linkUiText: {
        generics: [["ui"], ["string"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Link text of", 0, "to", 1],
        shortDescription: "Links a UI element text to a string",
        hasBody: false,
        category: "ui",
        bgColor: "bg-blue-500",
    },
    setUiText: {
        generics: [["ui"], ["string"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Set text of", 0, "to", 1],
        shortDescription: "Sets the text for a UI element",
        hasBody: false,
        category: "ui",
        bgColor: "bg-blue-500",
    },
    setUiFontSize: {
        generics: [["ui"], ["number"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 1 }],
        visibleString: ["Set font size of", 0, "to", 1, "pixels"],
        shortDescription: "Sets the font size of a UI element",
        hasBody: false,
        category: "ui",
        bgColor: "bg-blue-500",
    },

    set: {
        generics: [["any"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 0 }],
        visibleString: ["Set", 0, "to", 1],
        shortDescription: "Sets a variable to a value",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400"
    },
    createVariable: {
        generics: [["any"]],
        parameters: [
            { generic: 0, isVariable: true, isSpawn: true },
            { generic: 0 },
        ],
        visibleString: ["Create variable", 0],
        shortDescription: "Creates a local variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
        variant: {
            type: "createVariable",
        },
    },
    addTo: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Add", 0, "to", 1],
        shortDescription: "Adds a number to a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    subtractFrom: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Subtract", 0, "from", 1],
        shortDescription: "Subtracts a number from a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    multiplyBy: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Multiply", 0, "by", 1],
        shortDescription: "Multiplies a number by a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    linkVariables: {
        generics: [["any"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 0 }],
        visibleString: ["Link", 0, "to", 1],
        shortDescription: "Links a variable to another value",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    emptyList: {
        generics: [["any"], [[0]]],
        parameters: [{ generic: 1, isVariable: true }],
        visibleString: ["Empty list", 0],
        shortDescription: "Clears all items from a list",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    addToList: {
        generics: [["any"], [[0]]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Add", 0, "to", 1],
        shortDescription: "Adds an item to a list",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    removeFromList: {
        generics: [["any"], [[0]]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Remove", 0, "from", 1],
        shortDescription: "Removes an item from a list",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },

    cameraFollow: {
        generics: [["player"], ["entity"]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Make", 0, "camera follow", 1],
        shortDescription: "Makes the camera follow a player or entity",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
    },
    cameraLookAt: {
        generics: [["player"], ["entity"]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Make", 0, "camera look at", 1],
        shortDescription: "Makes the camera look at a player or entity",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
    },
    cameraZoom: {
        generics: [["number"], ["player"]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Zoom in by", 0, "for", 1],
        shortDescription: "Zooms the camera for player",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
    },
    cameraSetPosition: {
        generics: [["vector"], ["player"]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Set", 0, "camera position to", 1],
        shortDescription: "Sets the camera position for player",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
    },
    reloadPlayer: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true }],
        visibleString: ["Reload", 0],
        shortDescription: "Reloads the player's client",
        hasBody: false,
        category: "players",
        bgColor: "bg-purple-500",
    },
} as const satisfies Record<string, WorkflowNodeInfoEntry>;

/**
 * EVERYTHING BELOW THIS LINE PRETTY MUCH NEVER NEEDS TO BE TOUCHED
 * its all just type safety stuff to allow easy extensibility
 * 
 * just update above and all the types and zod types update automatically
 */
void undefined;

export type WorkflowNodeType = keyof typeof WorkflowNodeInfo;
export type WorkflowNodeInfoType = typeof WorkflowNodeInfo;
export const WorkflowNodeList = Object.keys(WorkflowNodeInfo) as WorkflowNodeType[];

export type WorkflowNodeCategory = typeof WorkflowNodeInfo[keyof typeof WorkflowNodeInfo]["category"];
export const WorkflowNodeCategoryList = Array.from(
    Object.keys(WorkflowNodeInfo).reduce(
        (acc, key) => acc.add(WorkflowNodeInfo[key as WorkflowNodeType].category),
        new Set<WorkflowNodeCategory>()
    )
);

/**
 * Persisted stable identifier for UI editing, saving, and referencing.
 */
export type WorkflowNode = {
    id: string;
    nodeType: "workflow";
    type: WorkflowNodeType;
    variables: Record<string, {
        name: string;
        type: ValueType | ListValueType;
    }>;
    parameters: Parameter[];
    body: WorkflowNode[];
    /**
     * Entity ID or other metadata for specialized nodes (like 'create').
     */
    metadata?: string;
    /**
     * Ordered function field definitions for `describe` nodes.
     * Stored as an array to preserve parameter order deterministically.
     */
    schema?: Array<{
        id: string;
        name: string;
        type: ParameterType;
        isInput?: boolean;
        mustBeVariable?: boolean;
    }>;
};

/**
 * Type guard function that checks if a string is a valid WorkflowNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid WorkflowNodeType
 */
export function isWorkflowNodeType(value: string): value is WorkflowNodeType {
    return Object.keys(WorkflowNodeInfo).includes(value as WorkflowNodeType);
}

// Turn the above into a map between node type and parameter list zod schema
const WorkflowParameterSchemaMap = Object.fromEntries(Object.keys(WorkflowNodeInfo).map(type =>
    [type, WorkflowNodeInfo[type as WorkflowNodeType].parameters.map(paramType => {
        if("isVariable" in paramType) return VariableSchema;
        return ParameterSchema;
    })]
)) as unknown as Record<WorkflowNodeType, [ZodTypeAny, ...ZodTypeAny[]]>;

export const WorkflowNodeSchema: ZodType<WorkflowNode> = z.lazy((): ZodType<WorkflowNode> => {
    const DescribeFieldSchema = z.object({
        id: z.string(),
        name: z.string(),
        type: ParameterTypeSchema,
        isInput: z.boolean().optional(),
        mustBeVariable: z.boolean().optional(),
    });

    const DescribeSchema = z.array(DescribeFieldSchema).optional();

    return z.discriminatedUnion(
        "type",
        // `z.discriminatedUnion` expects a tuple of options; this is runtime-safe but TS can't infer it from `.map()`.
            Object.keys(WorkflowNodeInfo).map(type => {
                const nodeInfo = WorkflowNodeInfo[type as WorkflowNodeType] as WorkflowNodeInfoEntry;
                const baseTuple = z.tuple(WorkflowParameterSchemaMap[type as WorkflowNodeType]);
                const isDescribe = type === "describe";

                return z.object({
                    type: z.literal(type),
                    // Use .rest(ParameterSchema) to allow extra parameters added by the "describe", "create", or "start" variant
                    parameters: (isDescribe || nodeInfo.variant?.type === "create" || nodeInfo.variant?.type === "start") ? baseTuple.rest(ParameterSchema) : baseTuple,
                });
            }) as unknown as [ZodDiscriminatedUnionOption<"type">, ...ZodDiscriminatedUnionOption<"type">[]],
    ).and(z.object({
        id: z.string(),
        body: z.array(z.lazy(() => WorkflowNodeSchema)).default([]),
        nodeType: z.literal("workflow"),
        variables: z.record(z.string(), z.object({
            name: z.string(),
            type: ParameterTypeSchema,
        })),
        schema: DescribeSchema,
        metadata: z.string().optional(),
    })) as unknown as ZodType<WorkflowNode>;
});