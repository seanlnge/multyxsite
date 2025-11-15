# Display Node

Display nodes represent complete UI screens that can be shown to clients.

## Overview

Display nodes are top-level containers for user interfaces in your Multyx workspace. They can contain child display elements (Text, Button, Image, Box, Canvas, Input) and provide styling, actions, and lifecycle hooks for the entire display. Displays are set active for clients using Director workflow nodes.

## Fields

### Children (Optional)
Array of child display element node UUIDs.

**Type:** `string[]` (array of display element node UUIDs)
**Default:** `[]`

Child elements are rendered within this display and inherit its context.

### Style (Required)
Styling configuration for the display container.

**Type:** `StyleSchema`

**Sub-fields:**
- **background**:
  - `color` (string): Background color (CSS color value)
  - `opacity` (number): Background opacity (0-1)
- **border**:
  - `color` (string): Border color
  - `width` (string): Border width (e.g., "2px")
  - `radius` (string): Border radius (e.g., "8px")
- **opacity** (number): Overall opacity (0-1)
- **zIndex** (number): Z-index for layering
- **tailwind** (string): Additional Tailwind CSS classes

**Example:**
```typescript
{
  background: { color: "#1a1a1a", opacity: 1 },
  border: { color: "#333", width: "0px", radius: "0px" },
  opacity: 1,
  zIndex: 0,
  tailwind: "flex flex-col items-center justify-center"
}
```

### Actions (Required)
Event handlers for user interactions.

**Type:** `ActionSchema` (object with optional WorkspaceCode for each event)

**Available Events:**
- **onClick**: Triggered when display is clicked
- **onHover**: Triggered when mouse hovers over display
- **onFocus**: Triggered when display gains focus
- **onBlur**: Triggered when display loses focus
- **onMouseEnter**: Mouse enters display area
- **onMouseLeave**: Mouse leaves display area
- **onMouseMove**: Mouse moves within display
- **onMouseDown**: Mouse button pressed on display
- **onMouseUp**: Mouse button released on display

Each action can contain TypeScript code that runs when the event occurs.

### Initialize (Optional)
Code that runs once when the display is first shown.

**Type:** `WorkspaceCode` or undefined

Use for:
- Setting up initial state
- Fetching initial data
- Initializing display variables
- One-time setup operations

### Update (Optional)
Code that runs every frame while the display is active.

**Type:** `WorkspaceCode` or undefined

Use for:
- Continuous animations
- Real-time data updates
- Dynamic content changes
- Frame-based logic

## How It Works

1. **Display Activation**: A Director node sets this display as active for client(s)
2. **Initialization**: Initialize code runs once (if defined)
3. **Rendering**: Children elements are rendered according to their configurations
4. **Updates**: Update code runs every frame (if defined)
5. **Interactions**: User interactions trigger the defined action handlers

## Accessing Display Context

Within display code (initialize, update, actions), you have access to:
```typescript
client        // Current client data
team          // Current team data (if in a team)
multyx        // Game context and utilities
// ... other workspace state nodes and data
```

## Use Cases

- **Game Screens**: Main game interface, menus, results screens
- **Lobby Interfaces**: Waiting rooms, team selection
- **HUD/Overlays**: Health bars, scores, minimaps
- **Menus**: Settings, pause menus, character selection
- **Information Screens**: Rules, tutorials, achievements
- **Results/Summary**: End game screens, statistics

## Example

```typescript
// Display Node: Game Interface
// Children: [healthBar, scoreText, gameCanvas, pauseButton]
// Style:
{
  background: { color: "#000000", opacity: 0.8 },
  border: { color: "#ffffff", width: "2px", radius: "0px" },
  opacity: 1,
  zIndex: 10,
  tailwind: "w-full h-full flex flex-col"
}

// Initialize:
console.log("Game display initialized");
// Set up any initial state

// Update:
// Update any dynamic content every frame
if (multyx.deltaTime > 0) {
  // Frame-based updates
}

// Actions:
onClick: {
  console.log("Display clicked");
}
```

## Child Element Hierarchy

Displays can contain these child elements:
- **Text**: Display text content
- **Button**: Interactive button elements
- **Image**: Display images
- **Box**: Container for layout and grouping
- **Canvas**: Custom rendering surface
- **Input**: Text input fields

Each child element has its own position, style, and behavior.

## Display Lifecycle

1. **Creation**: Display node is created in workspace
2. **Activation**: Director node sets it as active for client(s)
3. **Initialization**: Initialize code runs once
4. **Active**: Update code runs every frame, user can interact
5. **Deactivation**: Another display becomes active
6. **Cleanup**: (Optional) Handle cleanup in code

## Best Practices

- Use meaningful display names (e.g., "MainMenu", "GameScreen")
- Organize child elements logically
- Keep initialize code focused on setup
- Use update code sparingly (performance impact)
- Add error handling in action handlers
- Use Tailwind classes for responsive layouts
- Test displays at different screen sizes
- Consider z-index for overlapping elements
- Document the purpose of each display
- Use consistent styling across displays
- Handle client state changes gracefully
- Test interactions thoroughly
- Consider accessibility in design


