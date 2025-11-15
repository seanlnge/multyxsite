# Sequential Node

A **Sequential** node executes multiple workflow nodes in a specific order.

## Overview

Sequential nodes provide a way to execute a series of workflow nodes one after another in a defined sequence. This is useful for organizing complex workflows into clear, ordered steps, and ensuring operations happen in the correct order.

## Fields

### Then (Required)
Array of workflow node UUIDs to execute in sequence.

**Type:** `string[]` (array of node UUIDs)
**Default:** `[]`

The nodes will be executed in the order they appear in this array, from first to last.

## How It Works

1. **Sequential Execution**: Starting with the first node in the array:
   - Execute the node
   - Wait for it to complete
   - Move to the next node
2. **Completion**: After all nodes have been executed, the sequential node completes

## Use Cases

- **Multi-Step Processes**: Execute multiple operations in order
- **Initialization Sequences**: Set up game state in a specific order
- **Cleanup Operations**: Perform cleanup steps sequentially
- **Complex Workflows**: Organize complex logic into clear steps
- **Data Pipelines**: Process data through multiple transformation steps
- **Animation Sequences**: Trigger animations in order
- **State Transitions**: Handle multi-step state changes

## Example

```typescript
// Sequential Node: Initialize Game
// Then: [
//   validatePlayers,
//   assignTeams,
//   distributeResources,
//   startGameTimer,
//   showGameDisplay
// ]

// These nodes execute in order:
// 1. Validate all players are ready
// 2. Assign players to teams
// 3. Give each player starting resources
// 4. Start the game timer
// 5. Show the game display to all players
```

## Practical Examples

### Game Start Sequence
```typescript
// Sequential Node: Start Game
// Then: [
//   initializeGameState,
//   shuffleDeck,
//   dealCards,
//   setFirstPlayer,
//   startTurn
// ]
```

### Player Join Process
```typescript
// Sequential Node: Player Join Flow
// Then: [
//   validatePlayer,
//   assignPlayerData,
//   addToTeam,
//   notifyOtherPlayers,
//   showLobbyDisplay
// ]
```

### Round End Cleanup
```typescript
// Sequential Node: End Round
// Then: [
//   calculateScores,
//   updateLeaderboard,
//   resetPlayerStates,
//   prepareNextRound,
//   showRoundResults
// ]
```

## Comparison with Other Nodes

**Sequential vs. Then Chain:**
```typescript
// Using Sequential (organized, clear):
Sequential: [stepA, stepB, stepC, stepD]

// Using Then chains (scattered across nodes):
Node A: then → Node B
Node B: then → Node C
Node C: then → Node D
```

**Sequential vs. Script:**
- **Sequential**: Organize multiple complex workflow nodes
- **Script**: Single inline code block for simple operations

## Nested Sequential Nodes

Sequential nodes can contain other sequential nodes for hierarchical organization:

```typescript
// Top-level Sequential: Game Phases
Sequential: [setupPhase, playPhase, endPhase]

// setupPhase is itself a Sequential:
Sequential (setupPhase): [initPlayers, createBoard, distributeCards]

// playPhase is another Sequential:
Sequential (playPhase): [mainGameLoop, handleTurns, checkWinCondition]
```

## Error Handling

If a node in the sequence fails or finishes early:
- The sequence may stop at that point
- Consider adding If nodes to check conditions between steps
- Use Script nodes for error handling logic

## Best Practices

- Use descriptive names for the sequential node and each step
- Keep sequences focused on a single high-level task
- Document the purpose of each step in the sequence
- Consider breaking very long sequences into sub-sequences
- Use consistent naming conventions for steps
- Order steps logically (dependencies first)
- Test each step independently
- Ensure each step can handle the previous step's output
- Use sequential nodes for clarity, not just to group nodes
- Consider adding logging/debugging script nodes between steps
- Validate state between critical steps
- Keep the sequence length manageable (aim for 3-7 steps)

## When to Use Sequential

**Good use cases:**
- Clear, ordered process that must happen in sequence
- Multiple independent operations that need coordination
- Complex initialization or cleanup that spans multiple nodes
- Organizing related workflow nodes together

**Consider alternatives when:**
- Steps can happen in parallel (use multiple Then paths or workflow nodes)
- Only 1-2 steps (just use Then field on nodes)
- Steps are simple code (use a single Script node instead)
- Dynamic branching needed (use If, Switch, or Random nodes)

