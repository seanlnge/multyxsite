# Loop Node

A **Loop** node iterates over an iterable expression and executes a workflow for each element.

## Overview

Loop nodes provide iteration capabilities in workflows. They evaluate an iterable expression (like an array or collection), and for each element, execute a workflow body with that element available in the context. This enables batch processing, collection manipulation, and repetitive operations.

## Fields

### Iterable Expression (Required)
TypeScript expression that evaluates to an iterable (array, Set, Map, etc.).

**Type:** `string` (TypeScript expression)

**Examples:**
```typescript
"clients"                    // All clients
"team.clients"              // Clients in a team
"[1, 2, 3, 4, 5]"           // Literal array
"players.filter(p => p.active)"  // Filtered array
"Object.keys(gameData)"     // Object keys
```

### Context (Required)
Variable name and type for the current element in each iteration.

**Type:** `{ name: string, type: string }`
**Default:** `{ name: "element", type: "any" }`

Each iteration makes the current element available via this variable.

**Example:**
```typescript
{ name: "client", type: "Client" }
{ name: "item", type: "any" }
{ name: "player", type: "{ id: string, score: number }" }
```

### Then (Optional)
The workflow node to execute for each iteration.

**Type:** `string` (node UUID) or undefined
- If specified: Execute this workflow for each element
- If undefined: Loop finishes immediately after iterating

## How It Works

1. **Expression Evaluation**: The iterable expression is evaluated
2. **Element Iteration**: For each element in the iterable:
   - Store element in the context variable
   - Execute the "then" workflow
   - Move to next element
3. **Completion**: After all elements are processed, the loop completes

## Accessing Loop Elements

Within the loop body, access the current element via the context variable:

```typescript
// If context is { name: "client", type: "Client" }

client.self.score += 10;
client.self.ready = true;

// If context is { name: "index", type: "number" }
console.log(`Processing item ${index}`);
```

## Use Cases

- **Batch Operations**: Apply changes to all clients or entities
- **Collection Processing**: Transform or filter collections
- **Score Updates**: Update scores for all players
- **State Synchronization**: Sync state across multiple entities
- **Data Aggregation**: Collect data from multiple sources
- **Notification Broadcasting**: Send updates to multiple clients

## Example

```typescript
// Loop Node: Update All Players
// Iterable Expression: "team.clients"
// Context: { name: "player", type: "Client" }
// Then: UpdatePlayerScript

// In the loop body (UpdatePlayerScript):
player.self.score += bonusPoints;
player.self.lastUpdate = Date.now();

if (player.self.score >= 1000) {
  player.self.rank = "expert";
}
```

## Nested Loops

Loops can be nested to iterate over multi-dimensional data:

```typescript
// Outer Loop: Iterate teams
// Iterable Expression: "allTeams"
// Context: { name: "team", type: "Team" }
// Then: InnerLoop

// Inner Loop: Iterate team members
// Iterable Expression: "team.clients"
// Context: { name: "client", type: "Client" }
// Then: ProcessClient
```

## Best Practices

- Use clear, descriptive variable names for loop elements
- Specify accurate types for better code completion and type safety
- Keep loop bodies simple and focused
- Consider performance for large collections
- Use meaningful iterable expressions
- Document what the loop processes and why
- Test with empty collections
- Avoid modifying the collection being iterated over
- Use filters in the iterable expression to process subsets
- Consider async operations carefully in loop bodies
- Break complex loop operations into separate workflow nodes

