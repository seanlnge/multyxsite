# Script Node

A **Script** node executes inline TypeScript code as part of a workflow.

## Overview

Script nodes enable you to write inline code directly within a workflow without creating a separate function node. They are perfect for quick operations, state mutations, simple calculations, and workflow-specific logic that doesn't need to be reused elsewhere.

## Fields

### Code (Required)
The inline TypeScript code to execute.

**Type:** `WorkspaceCode`
- **Language:** TypeScript
- **Return Value:** Optional (stored in context if provided)
- **Async:** Can be synchronous or asynchronous
- **Access:** Full access to workflow context, game state, clients, teams

**Example:**
```typescript
// Simple state update
client.self.score += 10;
client.self.lastAction = Date.now();

// Multiple operations
for (const player of team.clients) {
  player.self.ready = false;
  player.self.score = 0;
}

// Return a value
return client.self.score * multiplier;
```

### Context (Optional)
Variable name and type to store the script's return value (if any).

**Type:** `{ name: string, type: string }` or undefined

If provided, the script's return value will be stored in this variable for use in subsequent workflow nodes.

**Example:**
```typescript
{ name: "result", type: "any" }
{ name: "calculatedScore", type: "number" }
```

### Then (Optional)
The next workflow node to execute after the script completes.

**Type:** `string` (node UUID) or undefined
- If specified: Continue to the specified workflow node
- If undefined: Workflow finishes

## How It Works

1. **Code Execution**: The TypeScript code runs in the workflow context
2. **Return Value**: If the code returns a value and context is defined, it's stored
3. **Context Population**: Return value is available in subsequent nodes via context variable
4. **Workflow Continuation**: The workflow continues to the "then" node (if specified)

## Accessing Workflow Context

Script nodes have access to all workflow context variables:

```typescript
// Context from previous nodes
// (e.g., from Call, Loop, Race nodes)

// Access loop variables
client.self.score += bonusPoints;

// Access function results
if (distance < threshold) {
  // React to calculated distance
}

// Access signal data
console.log(`Signal received: ${signalData}`);
```

## Use Cases

- **State Mutations**: Update client, team, or game state
- **Quick Calculations**: Perform inline calculations without a function
- **Batch Operations**: Update multiple entities in a loop
- **Logging/Debugging**: Add debug output to workflows
- **Data Transformation**: Transform data inline
- **Validation**: Check conditions and set flags
- **Workflow-Specific Logic**: Logic that doesn't need reuse
- **Async Operations**: Call APIs or perform async tasks

## Example

```typescript
// Script Node: Update Player Scores
// Code:
for (const player of team.clients) {
  // Award bonus points
  const bonus = player.self.performance * 10;
  player.self.score += bonus;
  
  // Check for achievements
  if (player.self.score >= 1000) {
    player.self.rank = "Gold";
  }
}

// Log the update
console.log(`Updated ${team.clients.length} players`);

// Context: { name: "updatedCount", type: "number" }
// Return value:
return team.clients.length;

// Then: NotifyPlayersOfUpdate
```

## Script vs. Function

**Use Script when:**
- Logic is specific to this workflow
- Quick, one-off operation
- Directly manipulating workflow context
- Debugging or logging
- Simple operations (< 10 lines)

**Use Function when:**
- Logic needs to be reused
- Complex operations (> 10 lines)
- Needs parameters and clear interface
- Testable, modular code
- Shared across multiple workflows

## Practical Examples

### State Updates
```typescript
// Simple state mutations
client.self.lastSeen = Date.now();
client.self.active = true;
team.self.round += 1;
```

### Data Processing
```typescript
// Filter and process
const activePlayers = clients.filter(c => c.self.active);
const totalScore = activePlayers.reduce((sum, c) => sum + c.self.score, 0);
const averageScore = totalScore / activePlayers.length;

return { total: totalScore, average: averageScore };
```

### Conditional Operations
```typescript
// Conditional logic
if (team.self.lives <= 0) {
  team.self.gameOver = true;
  team.self.result = "defeat";
} else {
  team.self.round += 1;
}
```

### Async Operations
```typescript
// Async API call
const response = await fetch(`https://api.example.com/data/${client.id}`);
const data = await response.json();

client.self.externalData = data;
return data;
```

## Best Practices

- Keep scripts short and focused (prefer < 20 lines)
- Use meaningful variable names
- Add comments for complex logic
- Use return values to pass data to subsequent nodes
- Handle errors appropriately (try/catch for async)
- Avoid side effects when possible (but mutations are okay)
- Use context variables to store results
- Test scripts with various inputs
- Consider extracting to functions if reused
- Use console.log for debugging
- Document the script's purpose in the node name
- Validate data before using it
- Keep scripts readable and maintainable

## Common Patterns

### Loop Processing
```typescript
// Process each client
for (const client of clients) {
  client.self.score *= multiplier;
}
```

### Data Aggregation
```typescript
// Aggregate data
const summary = {
  totalPlayers: clients.length,
  totalScore: clients.reduce((sum, c) => sum + c.self.score, 0),
  highScore: Math.max(...clients.map(c => c.self.score))
};

return summary;
```

### Error Handling
```typescript
// Safe operations
try {
  const result = await riskyOperation();
  return result;
} catch (error) {
  console.error("Operation failed:", error);
  return null;
}
```

