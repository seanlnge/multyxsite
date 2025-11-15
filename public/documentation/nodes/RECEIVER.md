# Receiver Node

A **Receiver** node listens for signals and starts a workflow when a signal is received.

## Overview

Receiver nodes provide a way to listen for and respond to custom signals sent from clients or other parts of your system. When a matching signal is received, the receiver starts its workflow with the signal data available in the context.

## Fields

### Signal Name (Required)
The name of the signal to listen for.

**Type:** `string`
**Default:** `""`

Must match the name of a Signal node in your workspace.

### Client Context (Optional)
Context variable for the client who sent the signal.

**Type:** `{ name: string, type: "Client" }`
**Default:** `{ name: "Client", type: "Client" }`

The sending client will be available in the workflow via this variable name.

### Context (Required)
Variable name and type to store the received signal data.

**Type:** `{ name: string, type: string }`

The signal's data will be stored in this variable for use in the workflow.

**Example:**
```typescript
{ name: "signalData", type: "string" }
{ name: "playerAction", type: "{ action: string, target: string }" }
```

### Then (Optional)
The first workflow node to execute when the signal is received.

**Type:** `string` (node UUID) or undefined
- If specified: Start workflow from this node
- If undefined: Workflow finishes immediately

### Workflow Nodes (Optional)
Array of workflow node UUIDs that are executed when a signal is received.

**Type:** `string[]` (array of node UUIDs)
**Default:** `[]`

## How It Works

1. **Signal Listening**: Receiver continuously listens for signals with matching name
2. **Signal Received**: When a matching signal arrives, the workflow starts
3. **Context Population**: Signal data is stored in the context variable
4. **Client Reference**: The sending client is available via clientContext
5. **Workflow Execution**: The "then" workflow path is executed

## Accessing Signal Data

Within the workflow, access signal data and client using the context variables:

```typescript
// If context is { name: "playerAction", type: "..." }
// And clientContext is { name: "sender", type: "Client" }

if (playerAction.action === "attack") {
  sender.self.score += 10;
}
```

## Use Cases

- **Client Actions**: Respond to player-initiated actions
- **Custom Events**: Handle custom game events
- **Chat Systems**: Process chat messages from clients
- **Real-time Communication**: React to client-to-server messages
- **Player Interactions**: Handle player-to-player interactions
- **Input Processing**: Process complex client input as signals

## Example

```typescript
// Receiver Node: Handle Player Attack
// Signal Name: "PlayerAction"
// Client Context: { name: "attacker", type: "Client" }
// Context: { name: "action", type: "{ type: string, target: string }" }
// Then: ProcessAttackWorkflow

// In the workflow:
if (action.type === "attack") {
  const target = getPlayerById(action.target);
  if (target) {
    target.self.health -= 10;
    attacker.self.score += 5;
  }
}
```

## Signal Flow

```
Client sends signal → Signal node → Receiver node → Workflow execution
```

## Best Practices

- Use descriptive signal names that match the Signal node
- Define accurate context types for the expected signal data
- Validate signal data before processing
- Use meaningful variable names for context and clientContext
- Handle edge cases (invalid data, missing clients)
- Consider security implications of client-sent signals
- Document what signals trigger which receivers
- Use receivers for asynchronous, event-driven logic
- Test receivers with various signal data
- Consider rate limiting for frequently-sent signals

