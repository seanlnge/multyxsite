# Client Node

The Client node represents individual players connected to your game.

## Overview

The Client node is a special built-in node that manages player connections, input, and client-specific data. There is only one Client node per workspace.

## Schema

Define the TypeScript interface for client data. This specifies what properties are available on `client.self`.

### Example Schema

```typescript
interface ClientSchema {
  self: {
    username: string;
    health: number;
    position: { x: number; y: number };
  };
}
```

## Events

### Join
Runs when a client connects to the game. Initialize client data here.

### Leave
Runs when a client disconnects. Clean up resources and notify other players.

### Update
Runs every frame for each connected client. Handle client-specific logic here.

## Controller

Define which input events the client can trigger. Options include:

### Mouse Events
- `mousemove` - Mouse position changes
- `mousedown` - Mouse button pressed
- `mouseup` - Mouse button released

### Key Events
- `keydown` - Key pressed
- `keyup` - Key released
- `keyhold` - Key held down
- `keypress` - Key pressed (with repeat)

### Custom Keys
Add specific keys like `w`, `a`, `s`, `d` for game controls.

## Best Practices

- Initialize all client properties in Join
- Clean up in Leave to prevent memory leaks
- Use controller for game input
- Keep client data minimal
- Validate client input on the server

