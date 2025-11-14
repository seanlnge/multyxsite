# Function Node

Functions are reusable code blocks that encapsulate logic.

## Overview

Function nodes define executable code that can be called from workflow nodes (Call, Race Case nodes). They accept parameters and return values, making them perfect for shared logic, calculations, and reusable operations throughout your workspace.

## Fields

### Code (Required)
The function's executable code. Contains the main logic that runs when the function is called.

**Type:** `WorkspaceCode`
- **Language:** TypeScript
- **Return Value:** Determined by returnType field
- **Async:** Can be synchronous or asynchronous
- **Access:** Can access parameters, game state, clients, teams, and global context

### Parameters (Required)
Define the input parameters your function accepts.

**Type:** `Array<{ name: string, typeString: string }>`

Each parameter has:
- **name**: Parameter identifier (used in the function code)
- **typeString**: TypeScript type annotation (string, number, boolean, any[], custom types, etc.)

**Example:**
```typescript
[
  { name: "playerId", typeString: "string" },
  { name: "amount", typeString: "number" },
  { name: "items", typeString: "any[]" }
]
```

### Return Type (Required)
Specify what your function returns.

**Type:** `string` (TypeScript type annotation)

Can be:
- Primitive types: `string`, `number`, `boolean`
- Complex types: `any[]`, `object`, custom interfaces
- `void` if the function doesn't return a value
- `Promise<T>` for async functions

## Usage in Workflows

Functions are called via:
- **Call nodes**: Execute a function and store its return value
- **Race Case nodes**: Execute a function as part of a race condition

## Accessing Function Parameters

Within the function code, parameters are directly accessible by their names:
```typescript
// If parameters are: playerId, amount
return `Player ${playerId} earned ${amount} points`;
```

## Example Functions

### Simple Calculation
```typescript
// Function: calculateDistance
// Parameters: 
//   - x1: number
//   - y1: number
//   - x2: number
//   - y2: number
// Return Type: number

const dx = x2 - x1;
const dy = y2 - y1;
return Math.sqrt(dx * dx + dy * dy);
```

### Data Processing
```typescript
// Function: filterActivePlayers
// Parameters:
//   - players: any[]
// Return Type: any[]

return players.filter(player => 
  player.active && player.score > 0
);
```

### Async Operation
```typescript
// Function: fetchPlayerData
// Parameters:
//   - playerId: string
// Return Type: Promise<any>

const response = await fetch(`/api/player/${playerId}`);
return await response.json();
```

## Use Cases

- **Calculations**: Mathematical operations, physics, scoring
- **Data Transformation**: Filtering, mapping, sorting data
- **Validation**: Check conditions and return boolean results
- **API Calls**: Fetch external data (async functions)
- **Game Logic**: Reusable game mechanics
- **Utility Functions**: Helper functions used across workflows

## Best Practices

- Keep functions focused on a single, well-defined task
- Use clear, descriptive parameter names
- Specify accurate return types for type safety
- Handle edge cases and invalid inputs
- Document complex logic with comments
- Return early when possible to reduce nesting
- Use async/await for asynchronous operations
- Test functions with various input combinations
- Keep functions pure when possible (no side effects)
- Consider performance for frequently-called functions

