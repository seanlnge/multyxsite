# Team Node

Teams group multiple clients together with shared data.

## Overview

Team nodes allow you to create groups of clients that share data and interact as a unit. Perfect for multiplayer games with teams, squads, or parties. Teams provide a way to manage collections of clients with shared state and coordinated behavior.

## Fields

### Schema (Optional)
Define the TypeScript interface for your team's shared data structure. This defines what properties are available on `team.self`.

**Type:** `string` (TypeScript interface definition)

### Example Schema

```typescript
interface MyTeamSchema {
  self: {
    score: number;
    name: string;
    color: string;
    active: boolean;
  };
}
```

## Available Actions

Team nodes support the following actions that can be called from workflow nodes:

- **addClient**: Add a client to this team
- **removeClient**: Remove a client from this team
- **addPublic**: Make a client's data public to all team members
- **removePublic**: Make a client's data private
- **getClient**: Retrieve a specific client from the team

## Usage in Workflows

Teams can be referenced in:
- **Trigger nodes**: React to team state changes
- **Action nodes**: Perform operations on teams (add/remove clients, etc.)
- **Function nodes**: Access and manipulate team data
- **Script nodes**: Complex team logic and operations

## Accessing Team Data

Within code blocks, you can access team data using:
```typescript
team.self.propertyName  // Access team's shared properties
team.clients            // Array of all clients in the team
team.name               // The team's node name
```

## Use Cases

- **Multiplayer Games**: Organize players into competing teams
- **Lobby Systems**: Group players waiting to start a match
- **Cooperative Gameplay**: Share resources and objectives
- **Role-Based Groups**: Organize clients by role or responsibility
- **Session Management**: Manage groups of users in the same session

## Example

```typescript
// Team schema definition
interface GameTeamSchema {
  self: {
    score: number;
    lives: number;
    ready: boolean;
  };
}

// In a trigger or script:
gameTeam.self.score += 10;
gameTeam.self.lives = Math.max(0, gameTeam.self.lives - 1);

// Add client to team
// (using Action node with addClient action)
```

## Best Practices

- Define clear schemas for type safety and documentation
- Initialize team state with sensible defaults
- Keep team size limits in mind for performance
- Handle edge cases (last player leaving, empty teams)
- Use meaningful property names in schemas
- Document team properties and their purposes
- Consider team lifecycle (creation, active, disbanded)
- Use team actions for controlled client management

