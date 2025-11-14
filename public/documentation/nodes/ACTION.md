# Action Node

An **Action** node performs an action on a basis node (Team, Signal, etc.).

## Overview

Action nodes provide a way to execute specific actions on basis nodes like Teams and Signals from within workflows. They enable operations like adding clients to teams, sending signals, and other basis node-specific operations that are part of the workflow logic.

## Fields

### Action (Required)
Configuration for the action to perform.

**Type:** `object` with the following fields:

#### Basis Type (Required)
The type of basis node to act upon.

**Type:** `"team" | "display" | "function" | "signal"`

Determines which kind of basis node this action targets.

#### Basis Node (Required)
Reference to the specific basis node to act upon.

**Type:** `string` (node UUID)

The UUID of the team, signal, or other basis node to perform the action on.

#### Action Type (Required)
The specific action to perform on the basis node.

**Type:** `string`

Available actions depend on the basis type:
- **Team**: `"addClient"`, `"removeClient"`, `"addPublic"`, `"removePublic"`, `"getClient"`
- **Signal**: `"sendTo"` (send signal to clients)

#### Arguments (Required)
Array of arguments to pass to the action.

**Type:** `Array<{ name: string, value: string }>`

Each action has specific required arguments.

### Context (Optional)
Variable name and type to store the action's return value (if any).

**Type:** `{ name: string, type: string }` or undefined

### Then (Optional)
The next workflow node to execute after the action completes.

**Type:** `string` (node UUID) or undefined
- If specified: Continue to the specified workflow node
- If undefined: Workflow finishes

## Available Actions

### Team Actions

**addClient**
Add a client to a team.
- **Arguments:**
  - `client` (value: client reference)

**removeClient**
Remove a client from a team.
- **Arguments:**
  - `client` (value: client reference)

**addPublic**
Make a client's data public to all team members.
- **Arguments:**
  - `client` (value: client reference)

**removePublic**
Make a client's data private.
- **Arguments:**
  - `client` (value: client reference)

**getClient**
Retrieve a specific client from the team.
- **Arguments:**
  - `clientId` (value: client ID string)

### Signal Actions

**sendTo**
Send a signal to client(s).
- **Arguments:**
  - `value` (value: signal data, must match signal's typeString)
  - `targets` (value: optional client or clients array)

## Use Cases

- **Team Management**: Add/remove clients from teams dynamically
- **Signal Broadcasting**: Send signals to specific clients
- **Dynamic Team Formation**: Create teams based on workflow logic
- **Communication**: Enable client-to-client communication via signals
- **Access Control**: Manage public/private client data
- **Event Notification**: Notify clients of events via signals

## Example

### Add Client to Team
```typescript
// Action Node: Join Game Team
// Action:
{
  basisType: "team",
  basisNode: "gameTeamNodeId",
  actionType: "addClient",
  arguments: [
    { name: "client", value: "client" }
  ]
}
// Then: NotifyTeamMembers
```

### Send Signal
```typescript
// Action Node: Notify Players
// Action:
{
  basisType: "signal",
  basisNode: "playerActionSignalNodeId",
  actionType: "sendTo",
  arguments: [
    { name: "value", value: "{ action: 'gameStarted', timestamp: Date.now() }" },
    { name: "targets", value: "team.clients" }  // Optional, defaults to all
  ]
}
// Context: { name: "result", type: "any" }
// Then: ContinueGameSetup
```

### Remove Client from Team
```typescript
// Action Node: Leave Team
// Action:
{
  basisType: "team",
  basisNode: "lobbyTeamNodeId",
  actionType: "removeClient",
  arguments: [
    { name: "client", value: "client" }
  ]
}
// Then: UpdateLobby
```

## Practical Examples

### Dynamic Team Assignment
```typescript
// Workflow: Assign players to teams based on skill level

// Calculate skill level (in Script node)
const skillLevel = calculatePlayerSkill(client);

// If high skill:
Action Node (high skill):
  basisType: "team"
  basisNode: expertTeamId
  actionType: "addClient"
  arguments: [{ name: "client", value: "client" }]

// If low skill:
Action Node (low skill):
  basisType: "team"
  basisNode: beginnerTeamId
  actionType: "addClient"
  arguments: [{ name: "client", value: "client" }]
```

### Broadcast Game Event
```typescript
// Action Node: Broadcast Round Start
// Action:
{
  basisType: "signal",
  basisNode: "gameEventSignalId",
  actionType: "sendTo",
  arguments: [
    { 
      name: "value", 
      value: `{
        event: 'roundStart',
        round: team.self.currentRound,
        timestamp: Date.now()
      }`
    },
    { name: "targets", value: "clients" }
  ]
}
```

### Make Client Data Public
```typescript
// Action Node: Share Player Stats
// Action:
{
  basisType: "team",
  basisNode: "gameTeamId",
  actionType: "addPublic",
  arguments: [
    { name: "client", value: "client" }
  ]
}
// Now this client's data is visible to all team members
```

## Workflow Pattern

Actions are typically used in sequences:

```
1. Script Node: Prepare data
2. If Node: Check conditions
3. Action Node: Perform action (add to team, send signal)
4. Script Node: Update state
5. Director Node: Update UI
```

## Best Practices

- Validate data before performing actions
- Use meaningful argument values (evaluate expressions)
- Handle action failures gracefully
- Use context to capture action results when needed
- Document the purpose of each action
- Use descriptive node names for actions
- Test actions with various client states
- Consider race conditions with team membership
- Use appropriate actions for the basis type
- Chain actions logically in workflows
- Handle edge cases (client already in team, signal not found)
- Use Then field to create clear workflow paths

