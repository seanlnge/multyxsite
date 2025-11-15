# Signal Node

Signals enable custom communication and events between clients and the server.

## Overview

Signal nodes define custom event types that can be sent between clients and the server, or between different parts of your system. They provide a powerful pub/sub mechanism for real-time communication and coordination in multiplayer games.

## Fields

### Type String (Required)
Define the TypeScript type of the data that will be sent with the signal.

**Type:** `string` (TypeScript type annotation)

**Examples:**
```typescript
// Simple types
"string"
"number"
"boolean"

// Complex types
"{ x: number, y: number }"
"{ playerId: string, action: string, timestamp: number }"
"any"

// Array types
"string[]"
"{ id: string, value: number }[]"
```

## Available Actions

Signal nodes support the following action that can be called from workflow nodes:

- **sendTo**: Send the signal to specific client(s) or broadcast to all clients

## Usage in Workflows

Signals are used with:
- **Action nodes**: Emit signals with the `sendTo` action
- **Receiver nodes**: Listen for and respond to incoming signals
- **Trigger conditions**: React to signal events

## Sending Signals

Use an Action node with the signal's `sendTo` action:
```typescript
// In an Action node targeting a signal:
// Arguments:
//   - value: the signal data (must match typeString)
//   - targets: client(s) to send to (optional, defaults to all)
```

## Receiving Signals

Use a Receiver node to listen for signals:
- Set the `signalName` to match the signal node's name
- The signal data will be available in the workflow context

## Use Cases

- **Player Actions**: Notify other players of actions (attacks, movements, etc.)
- **Game Events**: Broadcast game state changes (round start, objective complete)
- **Chat Messages**: Send text communication between players
- **Real-time Updates**: Push live data to clients
- **Client-to-Client**: Enable peer-to-peer style communication through the server
- **Custom Events**: Define any custom event system your game needs

## Example

```typescript
// Signal Node: PlayerAction
// Type String: { playerId: string, action: string, target?: string }

// Sending the signal (in Action node):
{
  playerId: client.id,
  action: "attack",
  target: targetPlayer.id
}

// Receiving the signal (in Receiver node):
// Context will contain the signal data
if (signalData.action === "attack") {
  handlePlayerAttack(signalData.playerId, signalData.target);
}
```

## Best Practices

- Use descriptive, action-oriented signal names (e.g., "PlayerMoved", "GameStarted")
- Define precise type signatures for type safety
- Document what each signal represents and when it's sent
- Keep signal data minimal to reduce network overhead
- Consider using signals for cross-client communication
- Use receiver nodes to handle signal events in workflows
- Validate signal data before processing
- Consider signal frequency and network impact
- Use structured types for complex signal data

