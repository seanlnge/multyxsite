# Button Node

A **Button** element creates an interactive button that users can click.

## Overview

Button nodes create clickable UI elements that trigger actions when interacted with. They can contain text, child elements, and execute custom code when clicked. Buttons are essential for user interactions, menus, and triggering game actions.

## Fields

### Text (Required)
The button's label text.

**Type:** `string`

Can be static or dynamic:

**Examples:**
```typescript
"Start Game"
"Join Team"
"Ready (${readyCount}/${totalPlayers})"
"Score: ${client.self.score}"
```

### Children (Optional)
Array of child display element node UUIDs.

**Type:** `string[]`
**Default:** `[]`

Buttons can contain child elements like Text, Image, or Box for complex button designs.

### Position (Required)
Defines where and how the button is positioned.

**Type:** `PositionSchema`

**Sub-fields:**
- **anchor**: Anchor point (`'center'`, `'left'`, `'right'`, etc.)
- **x**: Horizontal offset (e.g., "50px", "10%")
- **y**: Vertical offset (e.g., "50px", "10%")
- **width**: Button width (e.g., "200px", "100%")
- **height**: Button height (e.g., "50px")
- **zIndex**: Layering order
- **rotation**: Rotation in degrees
- **parent**: Optional parent element UUID

### Style (Required)
Visual styling for the button.

**Type:** Extended `StyleSchema` with text properties

**Standard Style Fields:**
- **background**: `{ color, opacity }`
- **border**: `{ color, width, radius }`
- **opacity**: Overall opacity (0-1)
- **zIndex**: Z-index for layering
- **tailwind**: Additional Tailwind CSS classes

**Text Style Fields:**
- **text**:
  - **color** (`string`): Text color
  - **size** (`string`): Font size (e.g., "16px")
  - **weight** (`number`): Font weight (400=normal, 700=bold)

### Actions (Required)
Event handlers for button interactions.

**Type:** `ActionSchema`

**Most Important Events for Buttons:**
- **onClick**: Triggered when button is clicked (primary button action)
- **onHover**: Triggered when mouse hovers over button
- **onMouseEnter**: Mouse enters button area
- **onMouseLeave**: Mouse leaves button area
- **onMouseDown**: Mouse button pressed on button
- **onMouseUp**: Mouse button released on button

Other events: `onFocus`, `onBlur`, `onMouseMove`

### Initialize (Optional)
Code that runs once when the button is created.

**Type:** `WorkspaceCode`

### Update (Optional)
Code that runs every frame to update the button.

**Type:** `WorkspaceCode`

Use for dynamically updating button text or state.

## Use Cases

- **Game Actions**: Start game, pause, resume, end game
- **Menu Navigation**: Navigate between screens
- **Player Actions**: Ready up, join team, leave team
- **Confirmations**: Confirm choices, submit forms
- **Game Controls**: In-game actions, power-ups, abilities
- **Settings**: Toggle options, adjust settings
- **Social**: Send messages, invite players

## Example

```typescript
// Button Node: Start Game Button
// Text: "Start Game"

// Position:
{
  anchor: "center",
  x: "0px",
  y: "100px",
  width: "200px",
  height: "50px",
  zIndex: 10,
  rotation: 0
}

// Style:
{
  background: { color: "#4CAF50", opacity: 1 },
  border: { color: "#45a049", width: "2px", radius: "8px" },
  opacity: 1,
  zIndex: 10,
  tailwind: "hover:bg-green-600 cursor-pointer transition-colors",
  text: {
    color: "#ffffff",
    size: "18px",
    weight: 700
  }
}

// Actions:
onClick: {
  // Start the game
  console.log('Starting game...');
  team.self.gameStarted = true;
  team.self.startTime = Date.now();
}

onHover: {
  // Hover effect (or use Tailwind hover: classes)
  console.log('Button hovered');
}

onMouseEnter: {
  // Show tooltip, change cursor, etc.
  this.style.opacity = 0.9;
}

onMouseLeave: {
  // Reset visual state
  this.style.opacity = 1;
}
```

## Button States

### Normal State
Default appearance when not interacted with.

### Hover State
Appearance when mouse is over the button. Use `onHover`, `onMouseEnter`, or Tailwind `hover:` classes.

### Active/Pressed State
Appearance when button is being clicked. Use `onMouseDown` and `onMouseUp`.

### Disabled State
Appearance when button is not interactive. Implement with conditional styling or opacity.

## Styling Patterns

### Primary Button
```typescript
{
  background: { color: "#4CAF50", opacity: 1 },
  border: { color: "#45a049", width: "2px", radius: "8px" },
  opacity: 1,
  zIndex: 10,
  tailwind: "hover:bg-green-600 active:bg-green-700 cursor-pointer",
  text: { color: "#ffffff", size: "16px", weight: 700 }
}
```

### Secondary Button
```typescript
{
  background: { color: "transparent", opacity: 0 },
  border: { color: "#4CAF50", width: "2px", radius: "8px" },
  opacity: 1,
  zIndex: 10,
  tailwind: "hover:bg-green-50 cursor-pointer",
  text: { color: "#4CAF50", size: "16px", weight: 600 }
}
```

### Danger/Warning Button
```typescript
{
  background: { color: "#f44336", opacity: 1 },
  border: { color: "#da190b", width: "2px", radius: "8px" },
  opacity: 1,
  zIndex: 10,
  tailwind: "hover:bg-red-600 cursor-pointer",
  text: { color: "#ffffff", size: "16px", weight: 700 }
}
```

## Interactive Examples

### Ready Button
```typescript
// Button: Toggle Ready State
// Text: "${client.self.ready ? 'Ready!' : 'Not Ready'}"

onClick: {
  client.self.ready = !client.self.ready;
  
  // Update button appearance based on state
  if (client.self.ready) {
    this.style.background.color = "#4CAF50";
  } else {
    this.style.background.color = "#9E9E9E";
  }
}
```

### Counter Button
```typescript
// Button: Increment Counter
// Text: "Clicks: ${this.clicks || 0}"

// Initialize:
this.clicks = 0;

onClick: {
  this.clicks++;
  this.text = `Clicks: ${this.clicks}`;
}
```

### Conditional Button
```typescript
// Button: Context-Aware Action
// Text: "${canJoin ? 'Join Game' : 'Game Full'}"

onClick: {
  if (canJoin) {
    // Join the game
    team.addClient(client);
  } else {
    // Show error message
    console.log('Cannot join - game is full');
  }
}
```

## Best Practices

- Use clear, action-oriented button text ("Start Game", not "Go")
- Provide visual feedback on hover and click
- Use appropriate button sizes (minimum 44x44px for touch)
- Ensure sufficient contrast for text readability
- Disable or hide buttons when actions are unavailable
- Use consistent button styling across your interface
- Add loading states for async actions
- Test button interactions thoroughly
- Use meaningful onClick handlers
- Consider keyboard accessibility (focus states)
- Use rounded corners for friendlier appearance
- Group related buttons together
- Use color to indicate button importance/danger
- Test on different screen sizes
- Provide clear feedback after button clicks

