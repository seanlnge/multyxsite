# Switch Node

A **Switch** node evaluates an expression and branches based on matching cases.

## Overview

Switch nodes provide multi-way branching in workflows based on the value of an expression. They evaluate a TypeScript expression and compare it against multiple case values, executing the workflow path of the matching case. Switch nodes work with Switch Case child nodes that define each branch.

## Fields

### Expression (Required)
TypeScript expression that evaluates to the value to match against cases.

**Type:** `string` (TypeScript expression)

**Examples:**
```typescript
"gameState"
"client.self.role"
"team.self.phase"
"Math.floor(score / 100)"
"player.health > 0 ? 'alive' : 'dead'"
```

### Cases (Required)
Array of Switch Case node UUIDs that define each branch.

**Type:** `string[]` (array of Switch Case node UUIDs)
**Default:** `[]`

Each Switch Case specifies:
- A value to match against
- What to do next if matched
- Whether it's the default case

## How It Works

1. **Expression Evaluation**: The expression is evaluated in the current workflow context
2. **Case Matching**: The result is compared against each switch case value (using `===`)
3. **First Match**: The first matching case's workflow path is executed
4. **Default Fallback**: If no case matches, the default case (if any) is executed
5. **No Match**: If no case matches and there's no default, the workflow finishes

## Switch Cases

Switch cases define each branch in the switch. See the Switch Case node documentation for details. Each switch case has:
- **Case Value**: The value to match (or undefined for default)
- **Then**: Where to go if this case matches
- **Is Default**: Whether this is the default/fallback case

## Use Cases

- **State-Based Routing**: Route workflow based on game state
- **Role-Based Logic**: Different logic for different player roles
- **Phase Management**: Handle different game phases differently
- **User Input Processing**: Handle different user selections
- **Error Handling**: Route different error types to appropriate handlers
- **Multi-Path Logic**: Implement complex conditional branching
- **Value-Based Dispatch**: Execute different logic based on computed values

## Example

```typescript
// Switch Node: Handle Game Phase
// Expression: "team.self.currentPhase"
// Cases: [lobbyCase, playingCase, endedCase, defaultCase]

// Switch Case 1: Lobby
//   - Case Value: "'lobby'"
//   - Then: LobbyWorkflow
//   - IsDefault: false

// Switch Case 2: Playing
//   - Case Value: "'playing'"
//   - Then: GameplayWorkflow
//   - IsDefault: false

// Switch Case 3: Ended
//   - Case Value: "'ended'"
//   - Then: EndGameWorkflow
//   - IsDefault: false

// Switch Case 4: Default
//   - Case Value: undefined (default)
//   - Then: ErrorHandler
//   - IsDefault: true
```

## Expression Examples

```typescript
// Simple state reference
"gamePhase"

// Object property access
"client.self.status"
"team.self.lives"

// Calculated values
"score >= 1000 ? 'expert' : 'beginner'"
"Math.floor(client.self.level / 10)"

// Complex conditions
"player.health > 0 && player.mana > 50 ? 'ready' : 'not-ready'"
```

## Best Practices

- Use clear, meaningful case values (strings work well)
- Always include a default case for unexpected values
- Keep case values simple and comparable with `===`
- Use string literals in case values: `"'lobby'"` not `"lobby"`
- Document the possible expression values
- Order cases from most to least common for readability
- Use descriptive case names for debugging
- Test all cases including the default case
- Consider using enums or constants for case values
- Avoid complex expressions that are hard to debug
