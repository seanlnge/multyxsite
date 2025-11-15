# Client Node

The Client node represents individual players connected to your game.

## Overview

The Client node is a special built-in node that manages player connections, input, and client-specific data. There is only one Client node per workspace, and it defines the structure and behavior of all connected players.

## Fields

### Schema (Optional)
Define the TypeScript interface for client data. This specifies what properties are available on `client.self`.

**Type:** `string` (TypeScript interface definition)

**Example:**
```typescript
interface ClientSchema {
  self: {
    username: string;
    health: number;
    score: number;
    position: { x: number; y: number };
    ready: boolean;
  };
}
```

### Controller (Required)
Define which input events the client can listen to and respond to.

**Type:** `string[]` (array of controller event names)

**Available Controller Events:**

**Mouse Events:**
- `mousemove` - Track mouse position changes
- `mousedown` - Mouse button pressed
- `mouseup` - Mouse button released
- `click` - Mouse click events

**Keyboard Events:**
- `keydown` - Key pressed
- `keyup` - Key released
- Specific keys: `w`, `a`, `s`, `d`, `space`, `shift`, etc.

**Example:**
```typescript
["mousemove", "keydown", "w", "a", "s", "d"]
```

## Accessing Client Data

Within code blocks, you can access client data using:
```typescript
client.self.propertyName  // Access client's self properties
client.controller.mouse   // Access mouse input data
client.controller.keys    // Access keyboard input data
client.id                 // Unique client identifier
```

## Use Cases

- **Player Management**: Track connected players and their state
- **Input Handling**: Process player input for game controls
- **Per-Player Data**: Store individual player progress and statistics
- **User Authentication**: Track player identity and credentials
- **Session Management**: Manage player connections and disconnections

## Example

```typescript
// Client schema definition
interface PlayerSchema {
  self: {
    username: string;
    health: number;
    score: number;
    x: number;
    y: number;
    ready: boolean;
  };
}

// Controller setup
["mousemove", "w", "a", "s", "d", "space"]

// Accessing client data in triggers/scripts:
client.self.x += client.controller.keys.d ? 5 : 0;
client.self.x -= client.controller.keys.a ? 5 : 0;
client.self.health = Math.max(0, client.self.health - damage);
```

## Lifecycle

Clients go through the following lifecycle:
1. **Connection**: Client connects to the workspace
2. **Initialization**: Client data is initialized based on schema
3. **Active**: Client can interact, send input, receive updates
4. **Disconnection**: Client leaves the workspace
5. **Cleanup**: Client data is removed from active sessions

## Best Practices

- Define comprehensive schemas for all client data needs
- Initialize all client properties with default values
- Use controller to specify only the inputs your game needs
- Keep client data minimal for network efficiency
- Validate client input on the server side
- Handle client disconnections gracefully
- Use clear, descriptive property names in schemas
- Document the purpose of each client property
- Consider security when exposing client data
- Use per-client states for computed client values

