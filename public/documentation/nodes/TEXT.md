# Text Node

A **Text** element displays static or dynamic text content.

## Overview

Text nodes render text content with customizable styling. They can display static text, dynamic content from game state, or computed values. Text elements are essential for labels, headings, scores, messages, and any textual information in your interface.

## Fields

### Text (Required)
The text content to display.

**Type:** `string`

Can be static text or include expressions/variables that are evaluated:

**Examples:**
```typescript
"Welcome to the game!"
"Score: ${client.self.score}"
"Round ${team.self.round} of 10"
"Player: ${client.self.username}"
```

### Position (Required)
Defines where and how the text is positioned.

**Type:** `PositionSchema`

**Sub-fields:**
- **anchor**: Anchor point (`'center'`, `'left'`, `'right'`, `'top'`, `'bottom'`, etc.)
- **x**: Horizontal offset (e.g., "50px", "10%")
- **y**: Vertical offset (e.g., "50px", "10%")
- **width**: Text container width (e.g., "200px", "100%")
- **height**: Text container height (e.g., "40px", "auto")
- **zIndex**: Layering order
- **rotation**: Rotation in degrees
- **parent**: Optional parent element UUID

### Style (Required)
Visual styling for the text.

**Type:** Extended `StyleSchema` with text properties

**Standard Style Fields:**
- **background**: `{ color, opacity }`
- **border**: `{ color, width, radius }`
- **opacity**: Overall opacity (0-1)
- **zIndex**: Z-index for layering
- **tailwind**: Additional Tailwind CSS classes

**Text-Specific Style Fields:**
- **text**:
  - **color** (`string`): Text color (CSS color)
  - **size** (`string`): Font size (e.g., "16px", "1.5em")
  - **weight** (`number`): Font weight (100-900, 400=normal, 700=bold)
  - **family** (`string`): Font family (e.g., "Arial", "sans-serif")
  - **align** (`enum`): Text alignment (`'left'`, `'center'`, `'right'`)
  - **decoration** (`enum`): Text decoration (`'none'`, `'underline'`, `'overline'`, `'line-through'`)
  - **transform** (`enum`): Text transform (`'none'`, `'uppercase'`, `'lowercase'`, `'capitalize'`)
  - **overflow** (`enum`): Overflow handling (`'clip'`, `'ellipsis'`, `'string'`)
  - **wrap** (`enum`): Text wrapping (`'wrap'`, `'nowrap'`, `'wrap-reverse'`)

### Actions (Required)
Event handlers for text interactions.

**Type:** `ActionSchema`

Available events: `onClick`, `onHover`, `onFocus`, `onBlur`, `onMouseEnter`, `onMouseLeave`, `onMouseMove`, `onMouseDown`, `onMouseUp`

### Initialize (Optional)
Code that runs once when the text element is created.

**Type:** `WorkspaceCode`

### Update (Optional)
Code that runs every frame to update the text.

**Type:** `WorkspaceCode`

Use for dynamically updating text content based on game state.

## Use Cases

- **Labels**: Static text labels for UI elements
- **Scores**: Dynamic score displays
- **Player Names**: Display player usernames
- **Status Messages**: Game state messages
- **Timers**: Countdown timers, elapsed time
- **Instructions**: Game instructions, help text
- **Headings**: Section titles, menu headers
- **Notifications**: Temporary messages, alerts

## Example

```typescript
// Text Node: Score Display
// Text: "Score: ${client.self.score}"

// Position:
{
  anchor: "top",
  x: "0px",
  y: "20px",
  width: "200px",
  height: "40px",
  zIndex: 10,
  rotation: 0
}

// Style:
{
  background: { color: "transparent", opacity: 0 },
  border: { color: "transparent", width: "0px", radius: "0px" },
  opacity: 1,
  zIndex: 10,
  tailwind: "text-center",
  text: {
    color: "#ffffff",
    size: "24px",
    weight: 700,
    family: "Arial, sans-serif",
    align: "center",
    decoration: "none",
    transform: "none",
    overflow: "ellipsis",
    wrap: "nowrap"
  }
}

// Update (for dynamic content):
// Update text content every frame
this.text = `Score: ${client.self.score}`;

// Actions:
onClick: {
  console.log('Score clicked');
}
```

## Dynamic Text Updates

### Using Template Literals
```typescript
// Static: "Welcome to the game!"
// Dynamic: "Score: ${client.self.score}"
// Complex: "Round ${team.self.round}: ${team.self.phase}"
```

### Using Update Code
```typescript
// Update:
// Compute and set text content
const timeRemaining = Math.max(0, gameEndTime - Date.now());
const seconds = Math.floor(timeRemaining / 1000);
this.text = `Time: ${seconds}s`;
```

## Styling Examples

### Heading Text
```typescript
text: {
  color: "#ffffff",
  size: "32px",
  weight: 700,
  family: "Arial, sans-serif",
  align: "center",
  decoration: "none",
  transform: "uppercase",
  overflow: "clip",
  wrap: "nowrap"
}
```

### Body Text
```typescript
text: {
  color: "#cccccc",
  size: "16px",
  weight: 400,
  family: "Arial, sans-serif",
  align: "left",
  decoration: "none",
  transform: "none",
  overflow: "ellipsis",
  wrap: "wrap"
}
```

### Emphasized Text
```typescript
text: {
  color: "#ff6600",
  size: "20px",
  weight: 600,
  family: "Arial, sans-serif",
  align: "center",
  decoration: "underline",
  transform: "none",
  overflow: "clip",
  wrap: "nowrap"
}
```

## Best Practices

- Use clear, readable fonts (Arial, sans-serif)
- Ensure sufficient contrast between text and background
- Use appropriate font sizes (16px+ for body text)
- Set width to accommodate text content
- Use ellipsis overflow for truncated text
- Use wrapping for multi-line text blocks
- Test text at different lengths
- Use meaningful text content
- Update text efficiently (avoid unnecessary updates)
- Consider accessibility (font size, contrast)
- Use text transform for consistent casing
- Handle empty/null values gracefully
- Test with various screen sizes
- Use z-index to layer text appropriately

