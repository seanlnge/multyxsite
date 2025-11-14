# Box Node

A **Box** element serves as a container for organizing and grouping display elements.

## Overview

Box nodes are versatile containers that group and organize other display elements. They provide structure for layouts, apply backgrounds and borders, and control spacing between elements. Boxes are the building blocks for creating complex, organized interfaces.

## Fields

### Children (Optional)
Array of child display element node UUIDs.

**Type:** `string[]`
**Default:** `[]`

Boxes can contain any type of display element (Text, Button, Image, Canvas, Input, or other Boxes).

### Position (Required)
Defines where and how the box is positioned.

**Type:** `PositionSchema`

**Sub-fields:**
- **anchor**: Anchor point (`'center'`, `'left'`, `'right'`, etc.)
- **x**: Horizontal offset (e.g., "50px", "10%")
- **y**: Vertical offset (e.g., "50px", "10%")
- **width**: Box width (e.g., "300px", "100%")
- **height**: Box height (e.g., "200px", "auto")
- **zIndex**: Layering order
- **rotation**: Rotation in degrees
- **parent**: Optional parent element UUID

### Style (Required)
Visual styling for the box.

**Type:** `StyleSchema`

**Style Fields:**
- **background**: `{ color, opacity }`
  - **color**: Background color (CSS color)
  - **opacity**: Background opacity (0-1)
- **border**: `{ color, width, radius }`
  - **color**: Border color
  - **width**: Border width (e.g., "2px")
  - **radius**: Border radius for rounded corners (e.g., "8px")
- **opacity**: Overall opacity (0-1)
- **zIndex**: Z-index for layering
- **tailwind**: Additional Tailwind CSS classes for layout and styling

### Actions (Required)
Event handlers for box interactions.

**Type:** `ActionSchema`

Available events: `onClick`, `onHover`, `onFocus`, `onBlur`, `onMouseEnter`, `onMouseLeave`, `onMouseMove`, `onMouseDown`, `onMouseUp`

### Initialize (Optional)
Code that runs once when the box is created.

**Type:** `WorkspaceCode`

### Update (Optional)
Code that runs every frame to update the box.

**Type:** `WorkspaceCode`

## Use Cases

- **Layout Containers**: Organize elements with flexbox/grid
- **Panels**: Info panels, status panels, control panels
- **Cards**: Card-based layouts for items, players, data
- **Modal Dialogs**: Overlay dialogs and popups
- **Sections**: Logical grouping of related elements
- **Backgrounds**: Colored backgrounds for visual separation
- **Borders**: Visual boundaries around content
- **Scrollable Areas**: Containers for scrollable content

## Example

```typescript
// Box Node: Player Card Container
// Children: [playerAvatar, playerName, playerScore, playerStatus]

// Position:
{
  anchor: "topleft",
  x: "20px",
  y: "20px",
  width: "300px",
  height: "150px",
  zIndex: 5,
  rotation: 0
}

// Style:
{
  background: { color: "#2a2a2a", opacity: 0.95 },
  border: { color: "#444444", width: "2px", radius: "12px" },
  opacity: 1,
  zIndex: 5,
  tailwind: "flex flex-col p-4 gap-2 shadow-xl"
}

// Actions:
onClick: {
  console.log('Player card clicked');
  // Show player details, etc.
}

onMouseEnter: {
  // Highlight on hover
  this.style.border.color = "#666666";
}

onMouseLeave: {
  // Remove highlight
  this.style.border.color = "#444444";
}
```

## Layout Patterns with Tailwind

### Vertical Stack (Column)
```typescript
tailwind: "flex flex-col gap-4 p-4"
// Stacks children vertically with 16px gap and padding
```

### Horizontal Row
```typescript
tailwind: "flex flex-row gap-2 items-center"
// Arranges children horizontally with 8px gap, vertically centered
```

### Grid Layout
```typescript
tailwind: "grid grid-cols-3 gap-4 p-4"
// Creates 3-column grid with 16px gaps
```

### Centered Content
```typescript
tailwind: "flex items-center justify-center"
// Centers children both horizontally and vertically
```

### Scrollable Container
```typescript
tailwind: "overflow-y-auto max-h-96 p-4"
// Makes box scrollable vertically with max height
```

## Styling Examples

### Card Container
```typescript
{
  background: { color: "#ffffff", opacity: 1 },
  border: { color: "#e0e0e0", width: "1px", radius: "8px" },
  opacity: 1,
  zIndex: 1,
  tailwind: "shadow-md hover:shadow-lg transition-shadow p-6"
}
```

### Dark Panel
```typescript
{
  background: { color: "#1a1a1a", opacity: 0.9 },
  border: { color: "#333333", width: "2px", radius: "0px" },
  opacity: 1,
  zIndex: 1,
  tailwind: "p-4"
}
```

### Translucent Overlay
```typescript
{
  background: { color: "#000000", opacity: 0.7 },
  border: { color: "transparent", width: "0px", radius: "0px" },
  opacity: 1,
  zIndex: 100,
  tailwind: "fixed inset-0 flex items-center justify-center"
}
```

### Bordered Section
```typescript
{
  background: { color: "transparent", opacity: 0 },
  border: { color: "#4CAF50", width: "3px", radius: "12px" },
  opacity: 1,
  zIndex: 1,
  tailwind: "p-6 m-4"
}
```

## Nested Boxes

Boxes can contain other boxes for complex hierarchical layouts:

```typescript
// Outer Box: Main Container
{
  tailwind: "flex flex-col gap-4 p-4",
  children: [headerBox, contentBox, footerBox]
}

// Header Box (child of Outer Box)
{
  tailwind: "flex justify-between items-center p-2 bg-gray-800",
  children: [titleText, closeButton]
}

// Content Box (child of Outer Box)
{
  tailwind: "flex-1 overflow-y-auto p-4",
  children: [/* content elements */]
}

// Footer Box (child of Outer Box)
{
  tailwind: "flex justify-end gap-2 p-2 bg-gray-800",
  children: [cancelButton, confirmButton]
}
```

## Responsive Layouts

Use Tailwind responsive classes for adaptable designs:

```typescript
tailwind: "flex flex-col md:flex-row gap-4 p-4"
// Stacks vertically on small screens, horizontally on medium+
```

## Interactive Box Examples

### Collapsible Panel
```typescript
// Box: Collapsible Section

// Initialize:
this.isExpanded = false;

// Actions:
onClick: {
  this.isExpanded = !this.isExpanded;
  this.style.height = this.isExpanded ? "auto" : "50px";
}
```

### Draggable Box
```typescript
// Box: Draggable Window

// Initialize:
this.isDragging = false;
this.dragStartX = 0;
this.dragStartY = 0;

// Actions:
onMouseDown: {
  this.isDragging = true;
  this.dragStartX = event.clientX - this.position.x;
  this.dragStartY = event.clientY - this.position.y;
}

onMouseMove: {
  if (this.isDragging) {
    this.position.x = event.clientX - this.dragStartX;
    this.position.y = event.clientY - this.dragStartY;
  }
}

onMouseUp: {
  this.isDragging = false;
}
```

### Highlighting Box
```typescript
// Box: Selectable Item

// Actions:
onClick: {
  // Toggle selection
  this.selected = !this.selected;
  this.style.border.color = this.selected ? "#4CAF50" : "#444444";
  this.style.border.width = this.selected ? "3px" : "1px";
}
```

## Best Practices

- Use boxes to group related elements logically
- Apply consistent spacing with padding/margins (Tailwind classes)
- Use flexbox/grid for responsive layouts
- Keep nesting levels manageable (avoid deep hierarchies)
- Use z-index to control layering
- Provide clear visual hierarchy with backgrounds/borders
- Use rounded corners for friendlier appearance
- Test layouts at different screen sizes
- Use opacity for overlay effects
- Apply shadows for depth (Tailwind shadow classes)
- Use gaps for consistent spacing between children
- Document the purpose of each box container
- Use semantic organization (header, content, footer)
- Consider performance with many nested boxes
- Use overflow properties for scrollable content

