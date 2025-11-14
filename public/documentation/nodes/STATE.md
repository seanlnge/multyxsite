# State Node

States store and manage reactive data in your Multyx workspace.

## Overview

State nodes hold values that persist throughout your game session and can trigger workflows when they change. They provide a reactive way to manage data and respond to state changes. States can be checked in trigger conditions and modified by any code block.

## Fields

### Code (Required)
The code block defines how the state value is calculated. This code runs when the state is initialized or when it needs to be recalculated.

**Type:** `WorkspaceCode`
- **Language:** TypeScript
- **Return Value:** The state's value
- **Async:** Can be synchronous or asynchronous

**Example:**
```typescript
// Simple boolean state
return clients.every(client => client.self.ready);

// Calculated numeric state
return team.self.score * multiplier;
```

### Per Client (Required)
Determines whether this state is maintained per-client or globally.

**Type:** `boolean`
**Default:** `false`

**When `true`:**
- Each client maintains their own copy of this state
- Useful for player-specific data
- Individual progress tracking
- Personal settings

**When `false`:**
- The state is shared globally across all clients
- Changes affect all clients
- Used for game-wide data

## Usage

States can be:
- **Read** from any code block (functions, scripts, triggers)
- **Referenced** in trigger conditions to start workflows
- **Updated** dynamically during runtime
- **Evaluated** to provide real-time computed values

## Accessing State Values

Within code blocks, access states using their node name:
```typescript
stateName.value  // Get the current state value
```

## Use Cases

- **Game Conditions**: Track game phase (lobby, playing, ended)
- **Computed Values**: Calculate derived data (all players ready, total score)
- **Client Progress**: Track individual player achievements (per-client states)
- **Resource Management**: Monitor shared resources (global states)
- **Trigger Conditions**: Use as conditions to start workflows

## Example

```typescript
// Global state: All players ready
return clients.every(client => client.self.ready);

// Per-client state: Player level
return Math.floor(client.self.experience / 1000);

// Computed state: Team status
return team.self.lives > 0 && team.self.active;
```

## Best Practices

- Initialize states with sensible default values
- Use per-client states for player-specific data
- Use global states for shared game data
- Keep state calculations efficient (they may run frequently)
- Use clear, descriptive names for states
- Document what each state represents
- Consider state dependencies and update order
- Use states to drive trigger conditions for reactive workflows
- Avoid circular dependencies between states

