# If Node

An **If** node provides conditional branching based on a truthy/falsy expression.

## Overview

If nodes enable simple conditional logic in workflows. They evaluate a TypeScript expression and, if the result is truthy, execute the "then" workflow path. If the expression is falsy, the workflow finishes (or can be extended with additional logic).

## Fields

### Expression (Required)
TypeScript expression that evaluates to a truthy or falsy value.

**Type:** `string` (TypeScript expression)

**Examples:**
```typescript
"client.self.health > 0"
"team.self.ready && !team.self.started"
"score >= 1000"
"player.self.role === 'admin'"
"clients.length >= minPlayers"
```

### Then (Optional)
The workflow node to execute if the expression is truthy.

**Type:** `string` (node UUID) or undefined
- If specified: Execute this workflow when condition is true
- If undefined: Workflow finishes

## How It Works

1. **Expression Evaluation**: The expression is evaluated in the current workflow context
2. **Truthiness Check**: The result is checked for truthiness (truthy/falsy)
3. **Branch Execution**:
   - If truthy: Execute the "then" workflow path
   - If falsy: Workflow finishes (no else branch)

## Truthiness in JavaScript

The following values are **falsy**:
- `false`
- `0`
- `""` (empty string)
- `null`
- `undefined`
- `NaN`

All other values are **truthy**, including:
- `true`
- Non-zero numbers
- Non-empty strings
- Objects and arrays (even empty ones)

## Use Cases

- **Conditional Execution**: Execute logic only when conditions are met
- **Validation**: Check if data meets requirements before proceeding
- **Guard Clauses**: Prevent execution unless conditions are satisfied
- **State Checks**: Verify game state before actions
- **Permission Checks**: Verify client permissions
- **Threshold Checks**: React when values exceed limits

## Example

```typescript
// If Node: Check Player Health
// Expression: "player.self.health <= 0"
// Then: HandlePlayerDeath

// If the player's health is 0 or less, execute the death handler
// Otherwise, the workflow continues normally
```

## Multiple Conditions

For complex logic with multiple branches, consider:

**Multiple If Nodes (Sequential):**
```typescript
If Node 1: "score >= 1000"
  Then: AwardGoldMedal
  
If Node 2: "score >= 500"
  Then: AwardSilverMedal
  
If Node 3: "score >= 100"
  Then: AwardBronzeMedal
```

**Switch Node (Multiple Distinct Cases):**
Better for discrete values like state names or roles.

**If Node + Negation (If-Else Pattern):**
```typescript
If Node: "player.self.alive"
  Then: ContinueGame

// For else behavior, use a second if node:
If Node: "!player.self.alive"
  Then: GameOver
```

## Best Practices

- Write clear, readable expressions
- Use parentheses for complex conditions
- Keep expressions simple (one logical check when possible)
- Use meaningful variable names in expressions
- Test both truthy and falsy paths
- Document what the condition checks and why
- Consider using Switch nodes for multiple discrete cases
- Use comparison operators explicitly (`=== true` vs just truthy check)
- Avoid side effects in expressions
- Test edge cases (null, undefined, empty values)

