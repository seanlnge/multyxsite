# Canvas Node

A **Canvas** element provides an HTML5 canvas for custom rendering and animations.

## Overview

Canvas nodes create an HTML5 canvas element that allows for low-level graphics rendering, animations, and interactive visual content. Perfect for games, data visualizations, custom animations, and any scenario requiring direct pixel manipulation or drawing operations.

## Fields

### Position (Required)
Defines where and how the canvas is positioned in the display.

**Type:** `PositionSchema`

**Sub-fields:**
- **anchor** (`enum`): Anchor point for positioning
  - Options: `'center'`, `'left'`, `'right'`, `'top'`, `'bottom'`, `'topleft'`, `'topright'`, `'bottomleft'`, `'bottomright'`
- **x** (`string`): Horizontal offset (e.g., "50px", "10%")
- **y** (`string`): Vertical offset (e.g., "50px", "10%")
- **width** (`string`): Canvas width (e.g., "600px", "100%")
- **height** (`string`): Canvas height (e.g., "400px", "100%")
- **zIndex** (`number`): Layering order
- **rotation** (`number`): Rotation in degrees
- **parent** (`string`, optional): UUID of parent element

### Style (Required)
Visual styling for the canvas container.

**Type:** `StyleSchema`

Same structure as Display node styling:
- **background**: `{ color, opacity }`
- **border**: `{ color, width, radius }`
- **opacity**: Overall opacity (0-1)
- **zIndex**: Z-index for layering
- **tailwind**: Additional Tailwind CSS classes

### Actions (Required)
Event handlers for canvas interactions.

**Type:** `ActionSchema`

Available events: `onClick`, `onHover`, `onFocus`, `onBlur`, `onMouseEnter`, `onMouseLeave`, `onMouseMove`, `onMouseDown`, `onMouseUp`

### Initialize (Optional)
Code that runs once when the canvas is created.

**Type:** `WorkspaceCode`

Use for:
- Getting canvas context (`canvas.getContext('2d')`)
- Setting up initial render state
- Loading assets (images, sprites)
- One-time setup

### Update (Optional)
Code that runs every frame while the canvas is active.

**Type:** `WorkspaceCode`

Use for:
- Rendering graphics
- Animations
- Game loops
- Continuous drawing operations

## Accessing the Canvas

Within initialize and update code, access the canvas element:

```typescript
// Get the canvas element
const canvas = document.getElementById('canvasId');
const ctx = canvas.getContext('2d');

// Or if stored in a variable during initialize:
// In initialize:
this.ctx = canvas.getContext('2d');

// In update:
this.ctx.clearRect(0, 0, canvas.width, canvas.height);
```

## Use Cases

- **Game Rendering**: 2D games with custom graphics
- **Data Visualization**: Charts, graphs, real-time data
- **Animations**: Custom animations and visual effects
- **Interactive Graphics**: Drawing applications, interactive maps
- **Particle Systems**: Visual effects, explosions, weather
- **Physics Simulations**: Visual physics demonstrations
- **Custom UI Elements**: Unique visual components

## Example

```typescript
// Canvas Node: Game Canvas
// Position:
{
  anchor: "center",
  x: "0px",
  y: "0px",
  width: "800px",
  height: "600px",
  zIndex: 1,
  rotation: 0
}

// Style:
{
  background: { color: "#000000", opacity: 1 },
  border: { color: "#333333", width: "2px", radius: "0px" },
  opacity: 1,
  zIndex: 1,
  tailwind: ""
}

// Initialize:
// Get canvas context and set up
const canvas = document.getElementById('gameCanvas');
this.ctx = canvas.getContext('2d');
this.playerX = 400;
this.playerY = 300;

// Load sprites
this.playerImage = new Image();
this.playerImage.src = '/assets/player.png';

// Update:
// Clear and redraw every frame
this.ctx.clearRect(0, 0, 800, 600);

// Draw background
this.ctx.fillStyle = '#1a1a1a';
this.ctx.fillRect(0, 0, 800, 600);

// Draw player
if (this.playerImage.complete) {
  this.ctx.drawImage(this.playerImage, this.playerX, this.playerY);
}

// Update player position
this.playerX += client.controller.keys.d ? 5 : 0;
this.playerX -= client.controller.keys.a ? 5 : 0;

// Actions:
onMouseMove: {
  // Track mouse position for aim, etc.
  this.mouseX = event.clientX;
  this.mouseY = event.clientY;
}

onClick: {
  // Handle click interactions
  console.log('Canvas clicked at', event.clientX, event.clientY);
}
```

## Canvas Drawing Techniques

### Basic Shapes
```typescript
// Rectangle
ctx.fillStyle = 'red';
ctx.fillRect(x, y, width, height);

// Circle
ctx.beginPath();
ctx.arc(x, y, radius, 0, Math.PI * 2);
ctx.fill();

// Line
ctx.beginPath();
ctx.moveTo(x1, y1);
ctx.lineTo(x2, y2);
ctx.stroke();
```

### Images
```typescript
// Draw image
ctx.drawImage(image, x, y, width, height);

// Draw part of image (sprite sheet)
ctx.drawImage(image, 
  sourceX, sourceY, sourceWidth, sourceHeight,
  destX, destY, destWidth, destHeight
);
```

### Text
```typescript
ctx.font = '20px Arial';
ctx.fillStyle = 'white';
ctx.fillText('Score: ' + score, x, y);
```

### Transformations
```typescript
ctx.save();                    // Save current state
ctx.translate(x, y);           // Move origin
ctx.rotate(angle);             // Rotate
ctx.scale(scaleX, scaleY);     // Scale
// ... draw transformed graphics
ctx.restore();                 // Restore state
```

## Performance Optimization

- **Clear only what changed**: Don't clear entire canvas if not needed
- **Use requestAnimationFrame**: For smooth animations (handled by update)
- **Limit draw calls**: Batch drawing operations
- **Use off-screen canvases**: For complex pre-rendered content
- **Optimize image loading**: Preload and cache images
- **Limit particle counts**: Keep particle systems manageable

## Best Practices

- Set canvas dimensions in position config, not in code
- Clear canvas at the start of each update frame
- Use `this` to store state between frames
- Preload images in initialize, draw in update
- Handle image loading asynchronously
- Use appropriate fill and stroke styles
- Save and restore context state for transformations
- Test performance with target frame rates
- Consider using WebGL for complex 3D graphics
- Document coordinate systems and scaling
- Handle different screen sizes/resolutions
- Use layers (multiple canvases) for complex scenes
- Implement proper error handling for image loading

