# Director Node

A **Director** node sets which display should be shown to client(s).

## Overview

Director nodes control what clients see by setting their active display. They enable dynamic UI switching, allowing you to show different screens based on game state, player actions, or workflow logic. Directors are essential for managing game flow and client-facing interfaces.

## Fields

### Display ID (Required)
Reference to the display node that should be shown.

**Type:** `string` (display node UUID)

The display node specified here will become the active display for the target client(s).

### Send Expression (Optional)
TypeScript expression that evaluates to the client(s) who should see the display.

**Type:** `string` (TypeScript expression) or undefined
**Default:** All clients in the current context

**Examples:**
```typescript
"client"                    // Single client
"clients"                   // All clients in context
"team.clients"              // All clients in a team
"clients.filter(c => c.self.ready)"  // Filtered clients
"[client1, client2]"        // Specific clients
```

If not specified, the display is set for all relevant clients in the workflow context.

### Then (Optional)
The next workflow node to execute after setting the display.

**Type:** `string` (node UUID) or undefined
- If specified: Continue to the specified workflow node
- If undefined: Workflow finishes

## How It Works

1. **Target Resolution**: The sendExpression is evaluated to determine target client(s)
2. **Display Setting**: The specified display is set as active for target client(s)
3. **Client Update**: Client(s) receive the new display and render it
4. **Workflow Continuation**: The workflow continues to the "then" node (if specified)

## Use Cases

- **Game Flow**: Show different screens for lobby, game, and end states
- **Player Progression**: Display different UIs as players progress
- **Role-Based Screens**: Show different interfaces based on player roles
- **Dynamic Menus**: Switch between menu screens based on player actions
- **Conditional Displays**: Show displays based on game conditions
- **Tutorial Flow**: Guide players through tutorial screens
- **Results Screens**: Show game results or leaderboards

## Example

```typescript
// Director Node: Show Game Screen
// Display ID: GameDisplayNode UUID
// Send Expression: "team.clients"
// Then: StartGameLoop

// This sets all clients in the team to see the game display
// Then continues to the game loop workflow
```

## Multiple Directors

You can use multiple directors in sequence or parallel:

```typescript
// Show different displays to different player roles:
Director 1:
  Display: AdminPanel
  Send Expression: "clients.filter(c => c.self.role === 'admin')"
  Then: Director 2

Director 2:
  Display: PlayerView
  Send Expression: "clients.filter(c => c.self.role === 'player')"
  Then: ContinueWorkflow
```

## Practical Examples

### Game State Transitions
```typescript
// When game starts, show game display to all players
Director Node:
  Display ID: GameDisplay
  Send Expression: "clients"
  Then: InitializeGameState
```

### Individual Player Screens
```typescript
// Show different display to one specific player
Director Node:
  Display ID: WinnerDisplay
  Send Expression: "clients.find(c => c.self.score === maxScore)"
  Then: CelebrateWinner
```

### Conditional Displays
```typescript
// Show different displays based on player state
// (Use If/Switch nodes before Directors)

If Node: "player.self.health > 0"
  Then: Director (GameDisplay)

If Node: "player.self.health <= 0"
  Then: Director (GameOverDisplay)
```

## Best Practices

- Use descriptive display names for clarity
- Test display transitions thoroughly
- Ensure displays exist before referencing them
- Use sendExpression to target specific clients when needed
- Document the purpose of each display transition
- Consider client experience during display switches
- Handle edge cases (no clients, display not found)
- Use meaningful workflow flow after directors
- Coordinate displays with game state
- Test with multiple clients to ensure correct targeting
- Consider loading times for complex displays
- Use directors as entry points to major game phases

