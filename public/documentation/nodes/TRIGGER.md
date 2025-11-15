# Trigger Node

Triggers monitor conditions and start workflow execution when specific conditions are met.

## Overview

Trigger nodes are the entry points for workflows in your Multyx workspace. They continuously monitor conditions (state changes, events, etc.) and initiate workflow execution when the condition evaluates to true. Triggers enable reactive, event-driven game logic.

## Fields

### Condition (Required)
A logical condition tree that determines when the trigger fires.

**Type:** `WorkspaceTriggerCondition` (recursive condition tree)

Each condition node has:
- **positive**: Whether the condition should be true or false
- **uuid**: Reference to the state/team/client node being checked
- **state**: The specific state/event to monitor (e.g., "join", "leave", "update", or state name)
- **and**: Optional nested condition (both must be true)
- **or**: Optional nested condition (either must be true)

**Example:**
```typescript
// Single condition
{ positive: true, uuid: "stateNodeId", state: "ready", and: null, or: null }

// Complex condition with AND
{
  positive: true,
  uuid: "state1",
  state: "ready",
  and: { positive: true, uuid: "state2", state: "active", and: null, or: null },
  or: null
}
```

### Trigger On (Required)
Determines when the trigger executes relative to condition changes.

**Type:** `"change" | "frame"`
**Default:** `"frame"`

**Options:**
- **change**: Execute once when the condition changes from false to true
  - Useful for: One-time events, state transitions, event handlers
  - Example: Player joins game, level completes
  
- **frame**: Execute every frame while the condition is true
  - Useful for: Continuous updates, game loops, real-time processing
  - Example: Update player positions, check collisions

### Then (Optional)
The next workflow node to execute when the trigger fires.

**Type:** `string` (node UUID) or undefined
- If specified: Continue to the specified workflow node
- If undefined: Workflow finishes after trigger execution

### Context (Optional)
Optional variable to store context information for the workflow.

**Type:** `{ name: string, type: string }` or undefined

### Workflow Nodes (Optional)
Array of workflow node UUIDs that are executed when this trigger fires.

**Type:** `string[]` (array of node UUIDs)
**Default:** `[]`

## Condition States

Triggers can monitor different types of states:

**Built-in States:**
- **join**: Fires when a client joins a team/workspace
- **leave**: Fires when a client leaves
- **update**: Fires on frame updates
- **ready**: Fires when all conditions are met

**Custom States:**
- Any state node name in your workspace
- Evaluates to the current value of that state

## Use Cases

- **Player Events**: React to player join/leave events
- **State Changes**: Execute logic when game state changes
- **Game Loop**: Continuously update game logic every frame
- **Conditional Logic**: Start workflows based on complex conditions
- **Event Handlers**: Respond to specific game events
- **Timers**: Execute logic on intervals or timeouts

## Example

```typescript
// Trigger: Start Game
// Condition: All players ready AND game not started
// Trigger On: change (execute once when condition becomes true)
{
  positive: true,
  uuid: "allPlayersReadyState",
  state: "ready",
  and: {
    positive: false,
    uuid: "gameStartedState",
    state: "active",
    and: null,
    or: null
  },
  or: null
}

// Trigger: Update Player Positions
// Condition: Game is active
// Trigger On: frame (execute every frame)
{
  positive: true,
  uuid: "gameActiveState",
  state: "active",
  and: null,
  or: null
}
```

## Best Practices

- Keep conditions simple and readable for maintainability
- Use descriptive names for states referenced in conditions
- Choose the right trigger mode (change vs frame) for your use case
- Use "change" for one-time events to avoid repeated execution
- Use "frame" for continuous logic like movement or physics
- Test complex conditions thoroughly
- Consider performance impact of frame-based triggers
- Use meaningful workflow node names for debugging
- Document what each trigger is monitoring and why
- Avoid creating circular trigger dependencies

