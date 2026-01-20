import { OperationVariants, ListValueOperationVariants, type Parameter, type ValueType, type Value, type Variable, type EditorState, type OperationVariant } from "@edit/reducer/types";

// Map common math symbols to operation names
const INFIX_MAP: Record<string, string> = {
    "+": "add",
    "-": "subtract",
    "*": "multiply",
    "/": "divide",
    ">": "greaterThan",
    "<": "lessThan",
    "==": "equals",
    "!=": "notEquals",
    "and": "and",
    "or": "or",
};

function titleizeOperationName(operation: string) {
    const spaced = operation.replace(/([a-z])([A-Z])/g, "$1 $2");
    return spaced.slice(0, 1).toUpperCase() + spaced.slice(1);
}

/**
 * Builds a dictionary of keywords from OperationVariants
 */
export function buildOpDictionary() {
    const prefix: Record<string, { op: string; cat: string }> = {};
    const suffix: Record<string, { op: string; cat: string }> = {};
    const infix: Record<string, { op: string; cat: string }> = {};

    const process = (ops: OperationVariant[] | Record<string, OperationVariant>, cat: string) => {
        Object.values(ops).forEach((variant: OperationVariant) => {
            if (!variant?.operation) return;
            const op = variant.operation;
            const visible = variant.visibleString;

            // Add the operation name and its titleized version
            const title = titleizeOperationName(op).toLowerCase();
            const raw = op.toLowerCase();

            if (visible.length === 2) {
                if (typeof visible[0] === "string") {
                    prefix[visible[0].trim().toLowerCase()] = { op, cat };
                } else if (typeof visible[1] === "string") {
                    suffix[visible[1].trim().toLowerCase()] = { op, cat };
                }
                // Add aliases
                prefix[title] = { op, cat };
                prefix[raw] = { op, cat };
            } else if (visible.length === 3) {
                if (typeof visible[1] === "string") {
                    infix[visible[1].trim().toLowerCase()] = { op, cat };
                }
                // Add aliases
                infix[title] = { op, cat };
                infix[raw] = { op, cat };
            } else {
                prefix[title] = { op, cat };
                prefix[raw] = { op, cat };
            }
        });
    };

    Object.keys(OperationVariants).forEach((cat) => process(OperationVariants[cat as ValueType] as unknown as OperationVariant[], cat));
    process(ListValueOperationVariants as unknown as Record<string, OperationVariant>, "list");

    // Add common aliases and overrides
    prefix.cosine = { op: "cos", cat: "number" };
    prefix.sine = { op: "sin", cat: "number" };
    prefix.floor = { op: "floor", cat: "number" };
    prefix.ceil = { op: "ceil", cat: "number" };
    prefix.absolute = { op: "abs", cat: "number" };
    prefix.sqrt = { op: "sqrt", cat: "number" };
    prefix.not = { op: "not", cat: "boolean" };

    return { prefix, suffix, infix };
}

export function parseQueryToValue(query: string, state: EditorState): Parameter | null {
    const { prefix, suffix, infix } = buildOpDictionary();
    
    // Tokenize: numbers, strings, operators, or sequences of words
    const tokens = query.match(/([0-9.]+)|"([^"]*)"|'([^']*)'|([a-zA-Z_][a-zA-Z0-9_.]*(?:\s+[a-zA-Z0-9_.]+)*)|(==|!=|>=|<=|>|<|\+|-|\*|\/|\(|\))/g);
    if (!tokens) return null;

    let cursor = 0;

    const resolveVariable = (name: string): Parameter => {
        const lowerName = name.toLowerCase();
        if (lowerName === "true") return { nodeType: "value", isLiteral: true, type: "boolean", value: true } as Value;
        if (lowerName === "false") return { nodeType: "value", isLiteral: true, type: "boolean", value: false } as Value;

        // Try to find a variable with this name in the state
        const found = Object.values(state.nodes).find(
            (n) => n.nodeType === "variable" && n.node.name.toLowerCase() === lowerName
        );
        if (found?.nodeType === "variable") {
            return {
                nodeType: "variable",
                variableId: found.id,
                ownerNodeId: found.id,
                isSpawn: false,
                isLiteral: false,
            } as Variable;
        }

        // Return a literal fallback (always a number 0 for unknowns to ensure it can be added to the screen)
        return {
            nodeType: "value",
            isLiteral: true,
            type: "number",
            value: 0
        } as Value;
    };

    function parseComparison(): Parameter {
        let node = parseExpression();
        while (cursor < tokens!.length) {
            const token = tokens![cursor]!.trim().toLowerCase();
            const opName = INFIX_MAP[token] ?? (infix[token] ? infix[token].op : null);
            
            if (opName && (token === "==" || token === "!=" || token === ">" || token === "<" || token === "and" || token === "or" || ["equals", "notEquals", "greaterThan", "lessThan", "and", "or"].includes(opName))) {
                cursor++;
                const right = parseExpression();
                node = {
                    nodeType: "value",
                    isLiteral: false,
                    type: (opName === "and" || opName === "or" || opName === "equals" || opName === "notEquals" || opName === "greaterThan" || opName === "lessThan") ? "boolean" : "number",
                    operation: opName,
                    parameters: [node, right],
                } as Value;
            } else {
                break;
            }
        }
        return node;
    }

    function parseExpression(): Parameter {
        let node = parseTerm();
        while (cursor < tokens!.length) {
            const token = tokens![cursor]!.trim().toLowerCase();
            const opName = INFIX_MAP[token] ?? (infix[token] ? infix[token].op : null);
            
            if (opName && (token === "+" || token === "-" || opName === "add" || opName === "subtract")) {
                cursor++;
                const right = parseTerm();
                node = {
                    nodeType: "value",
                    isLiteral: false,
                    type: "number",
                    operation: opName,
                    parameters: [node, right],
                } as Value;
            } else {
                break;
            }
        }
        return node;
    }

    function parseTerm(): Parameter {
        let node = parseFactor();
        while (cursor < tokens!.length) {
            const token = tokens![cursor]!.trim().toLowerCase();
            const opName = INFIX_MAP[token] ?? (infix[token] ? infix[token].op : null);

            if (opName && (token === "*" || token === "/" || opName === "multiply" || opName === "divide")) {
                cursor++;
                const right = parseFactor();
                node = {
                    nodeType: "value",
                    isLiteral: false,
                    type: "number",
                    operation: opName,
                    parameters: [node, right],
                } as Value;
            } else {
                break;
            }
        }
        return node;
    }

    function parseFactor(): Parameter {
        if (cursor >= tokens!.length) throw new Error("Unexpected end of input");
        
        const token = tokens![cursor]!.trim().toLowerCase();

        // Prefix operations
        if (prefix[token]) {
            const entry = prefix[token];
            cursor++;
            const arg = parseFactor();
            return {
                nodeType: "value",
                isLiteral: false,
                type: entry.cat as ValueType,
                operation: entry.op,
                parameters: [arg],
            } as Value;
        }

        if (token === "(") {
            cursor++;
            const node = parseComparison();
            if (cursor < tokens!.length && tokens![cursor] === ")") cursor++;
            return node;
        }

        let node: Parameter;
        if ((token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'"))) {
            cursor++;
            node = {
                nodeType: "value",
                isLiteral: true,
                type: "string",
                value: token.slice(1, -1)
            } as Value;
        } else if (/^[0-9.]+$/.test(token)) {
            cursor++;
            node = {
                nodeType: "value",
                isLiteral: true,
                type: "number",
                value: parseFloat(token),
            } as Value;
        } else {
            cursor++;
            node = resolveVariable(token);
        }

        // Suffix operations
        if (cursor < tokens!.length) {
            const nextToken = tokens![cursor]!.trim().toLowerCase();
            if (suffix[nextToken]) {
                const entry = suffix[nextToken];
                cursor++;
                return {
                    nodeType: "value",
                    isLiteral: false,
                    type: entry.cat as ValueType,
                    operation: entry.op,
                    parameters: [node],
                } as Value;
            }
        }

        return node;
    }

    try {
        const result = parseComparison();
        return result;
    } catch {
        return null;
    }
}
