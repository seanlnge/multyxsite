# Call Node

A **Call** node executes a specific function with arguments and stores the return value.

## Overview

Call nodes are workflow nodes that execute function nodes with provided arguments. They enable code reuse, modular logic, and the ability to store function results in the workflow context for use in subsequent nodes.

## Fields

### Function UUID (Required)
Reference to the function node to execute.

**Type:** `string` (function node UUID)

The function's parameters will be displayed for reference when configuring arguments.

### Arguments (Required)
Array of arguments to pass to the function.

**Type:** `Array<{ name: string, value: string }>`

Each argument has:
- **name**: Must match a function parameter name exactly
- **value**: TypeScript expression that evaluates to the argument value

**Example:**
```typescript
[
  { name: "playerId", value: "client.id" },
  { name: "amount", value: "100" },
  { name: "multiplier", value: "team.self.scoreMultiplier" }
]
```

### Context (Required)
Variable name and type to store the function's return value.

**Type:** `{ name: string, type: string }`

The return value will be available in subsequent workflow nodes via this context variable.

**Example:**
```typescript
{ name: "distance", type: "number" }
{ name: "result", type: "any" }
{ name: "playerData", type: "{ id: string, score: number }" }
```

### Then (Optional)
The next workflow node to execute after the function completes.

**Type:** `string` (node UUID) or undefined
- If specified: Continue to the specified workflow node
- If undefined: Workflow finishes after function execution

## How It Works

1. **Arguments Evaluation**: Argument expressions are evaluated in the current workflow context
2. **Function Execution**: The function is called with the evaluated arguments
3. **Result Storage**: The function's return value is stored in the context variable
4. **Workflow Continuation**: The workflow continues to the "then" node (if specified)

## Accessing Function Results

In subsequent workflow nodes, access the return value using the context variable name:

```typescript
// If context is { name: "distance", type: "number" }
if (distance > 100) {
  // React to the calculated distance
}
```

## Use Cases

- **Calculations**: Call mathematical or physics functions
- **Data Processing**: Transform or filter data through functions
- **Validation**: Check conditions using function logic
- **API Calls**: Execute async functions for external data
- **Game Logic**: Execute reusable game mechanics
- **Utility Operations**: Call helper functions (sorting, searching, etc.)

## Example

```typescript
// Call Node: Calculate Distance
// Function: calculateDistance
// Arguments:
[
  { name: "x1", value: "player.self.x" },
  { name: "y1", value: "player.self.y" },
  { name: "x2", value: "target.x" },
  { name: "y2", value: "target.y" }
]
// Context: { name: "distance", type: "number" }
// Then: CheckDistanceThreshold

// In subsequent nodes:
if (distance < 50) {
  // Player is close to target
}
```

## Best Practices

- Ensure argument names match function parameter names exactly
- Use TypeScript expressions for argument values (not just literals)
- Specify accurate context types for type safety
- Use meaningful context variable names
- Handle async functions appropriately
- Consider error handling for functions that might fail
- Document expected argument values for complex functions
- Test function calls with various argument combinations
- Keep function calls focused on single operations
- Use context variables to pass data between workflow nodes
