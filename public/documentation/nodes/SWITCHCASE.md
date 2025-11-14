# Switch Case Node

A **Switch Case** node defines one branch in a Switch node.

## Overview

Switch Case nodes are child nodes of Switch nodes. Each Switch Case represents one possible branch based on a matching value. When the parent switch's expression matches this case's value, this case's workflow path is executed. Switch cases enable multi-way branching based on discrete values.

## Fields

### Parent Switch ID (Required)
Reference to the parent Switch node this case belongs to.

**Type:** `string` (Switch node UUID)

Links this switch case to its parent switch node.

### Case Value (Optional)
The value to match against the switch expression.

**Type:** `string` (TypeScript expression) or undefined

When the parent switch's expression evaluates to this value (using `===` comparison), this case is executed.

**Examples:**
```typescript
"'lobby'"           // String literal
"'playing'"         // String literal
"0"                 // Number literal
"true"              // Boolean literal
undefined           // Default case (matches when no other case matches)
```

If `undefined`, this is the **default case** that matches when no other cases match.

### Is Default (Required)
Whether this is the default case.

**Type:** `boolean`
**Default:** `false`

When `true`, this case matches when no other cases match the switch expression. There should be only one default case per switch.

### Then (Optional)
The workflow node to execute if this case matches.

**Type:** `string` (node UUID) or undefined
- If specified: Execute this workflow if this case matches
- If undefined: Workflow finishes

## How It Works

1. **Expression Evaluation**: Parent switch evaluates its expression
2. **Case Matching**: Expression result is compared against this case's value using `===`
3. **Match Execution**: If matched, this case's "then" path is executed
4. **Default Fallback**: If no cases match, the default case (if any) is executed

## Case Value Format

Case values must be **TypeScript expressions that evaluate to literals**:

**Correct:**
```typescript
"'lobby'"           // String literal (note the quotes)
"'playing'"
"0"                 // Number literal
"1"
"true"              // Boolean literal
"false"
```

**Incorrect:**
```typescript
"lobby"             // Not a string literal, this is a variable reference
"client.self.role"  // Expression, not a literal
```

## Use Cases

- **State-Based Branching**: Different logic for different game states
- **Role-Based Logic**: Handle different player roles
- **Value-Based Dispatch**: Route based on computed values
- **Menu Navigation**: Handle different menu selections
- **Error Handling**: Route different error codes to handlers
- **Phase Management**: Different logic for game phases

## Example

```typescript
// Parent Switch Node: Handle Game State
// Expression: "team.self.currentState"

// Switch Case 1: Lobby State
// Parent Switch ID: switchNodeId
// Case Value: "'lobby'"
// Is Default: false
// Then: HandleLobbyLogic

// Switch Case 2: Playing State
// Parent Switch ID: switchNodeId
// Case Value: "'playing'"
// Is Default: false
// Then: HandleGameplayLogic

// Switch Case 3: Paused State
// Parent Switch ID: switchNodeId
// Case Value: "'paused'"
// Is Default: false
// Then: HandlePauseLogic

// Switch Case 4: Default
// Parent Switch ID: switchNodeId
// Case Value: undefined (or empty)
// Is Default: true
// Then: HandleUnknownState
```

## Practical Examples

### Player Role Routing
```typescript
// Switch Expression: "client.self.role"

// Case 1: Admin
{
  parentSwitchId: switchNodeId,
  caseValue: "'admin'",
  isDefault: false,
  then: adminWorkflow
}

// Case 2: Player
{
  parentSwitchId: switchNodeId,
  caseValue: "'player'",
  isDefault: false,
  then: playerWorkflow
}

// Case 3: Spectator
{
  parentSwitchId: switchNodeId,
  caseValue: "'spectator'",
  isDefault: false,
  then: spectatorWorkflow
}

// Default Case: Unknown Role
{
  parentSwitchId: switchNodeId,
  caseValue: undefined,
  isDefault: true,
  then: handleUnknownRole
}
```

### Numeric Range Handling
```typescript
// Switch Expression: "Math.floor(client.self.level / 10)"

// Case 1: Beginner (0-9)
{
  parentSwitchId: switchNodeId,
  caseValue: "0",
  isDefault: false,
  then: beginnerContent
}

// Case 2: Intermediate (10-19)
{
  parentSwitchId: switchNodeId,
  caseValue: "1",
  isDefault: false,
  then: intermediateContent
}

// Case 3: Advanced (20-29)
{
  parentSwitchId: switchNodeId,
  caseValue: "2",
  isDefault: false,
  then: advancedContent
}

// Default: Expert (30+)
{
  parentSwitchId: switchNodeId,
  caseValue: undefined,
  isDefault: true,
  then: expertContent
}
```

### Game Phase Management
```typescript
// Switch Expression: "gamePhase"

// Case: Setup
{
  parentSwitchId: switchNodeId,
  caseValue: "'setup'",
  isDefault: false,
  then: setupPhase
}

// Case: Main Game
{
  parentSwitchId: switchNodeId,
  caseValue: "'main'",
  isDefault: false,
  then: mainGamePhase
}

// Case: Ended
{
  parentSwitchId: switchNodeId,
  caseValue: "'ended'",
  isDefault: false,
  then: endGamePhase
}
```

## Default Cases

**Always include a default case** to handle unexpected values:

```typescript
// Default Case
{
  parentSwitchId: switchNodeId,
  caseValue: undefined,
  isDefault: true,
  then: errorHandler  // Handle unexpected values gracefully
}
```

## Comparison with If Nodes

**Use Switch Cases when:**
- Multiple discrete values to check
- Values are known constants
- Need clear, organized branching
- Checking exact equality

**Use If Nodes when:**
- Boolean conditions (truthy/falsy)
- Range comparisons (>, <, >=, <=)
- Complex conditions with AND/OR
- Only 1-2 branches needed

## Best Practices

- Always include a default case
- Use string literals for string values: `"'value'"` not `"value"`
- Keep case values simple and comparable with `===`
- Use descriptive case names for debugging
- Test all cases including default
- Document what each case handles
- Order cases logically (most common first)
- Use consistent value types across cases
- Handle the default case appropriately (error, fallback, etc.)
- Avoid too many cases (consider refactoring if > 10)
- Use enums or constants for case values in complex switches
- Validate the switch expression before the switch node

