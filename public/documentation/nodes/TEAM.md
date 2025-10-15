# Team Node

Teams group multiple clients together with shared data.

## Overview

Team nodes allow you to create groups of clients that share data and interact as a unit. Perfect for multiplayer games with teams, squads, or parties.

## Schema

Define the TypeScript interface for your team's shared data structure. This defines what properties are available on `team.self`.

### Example Schema

```typescript
interface MyTeam {
  self: {
    score: number;
    name: string;
    color: string;
  };
}
```

## Events

### Initialize
Runs when the team is first created. Set up initial team state here.

### Update
Runs on each game frame. Use for continuous team logic updates.

### Join
Runs when a client joins the team. Update team data to accommodate the new member.

### Leave
Runs when a client leaves the team. Clean up and rebalance the team.

## Best Practices

- Initialize team state in the Initialize event
- Keep team size limits in mind
- Handle edge cases (last player leaving)
- Use schema for type safety
- Document team properties

