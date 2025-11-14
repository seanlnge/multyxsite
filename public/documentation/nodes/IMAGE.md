# Image Node

An **Image** element displays static or dynamic images.

## Overview

Image nodes render images from URLs or uploaded assets. They support various image formats and can be styled with borders, scaling, and positioning options. Images are essential for icons, sprites, backgrounds, avatars, and visual content.

## Fields

### Src (Required)
The image source URL or path.

**Type:** `string`

Can be a direct URL, asset path, or dynamic expression:

**Examples:**
```typescript
"/assets/player-avatar.png"
"https://example.com/images/logo.png"
"/assets/items/${itemId}.png"
"${client.self.avatarUrl}"
```

### Children (Optional)
Array of child display element node UUIDs.

**Type:** `string[]`
**Default:** `[]`

Images can contain child elements for overlays (text, icons, etc.).

### Position (Required)
Defines where and how the image is positioned.

**Type:** `PositionSchema`

**Sub-fields:**
- **anchor**: Anchor point (`'center'`, `'left'`, `'right'`, etc.)
- **x**: Horizontal offset (e.g., "50px", "10%")
- **y**: Vertical offset (e.g., "50px", "10%")
- **width**: Image width (e.g., "100px", "50%")
- **height**: Image height (e.g., "100px", "auto")
- **zIndex**: Layering order
- **rotation**: Rotation in degrees
- **parent**: Optional parent element UUID

### Style (Required)
Visual styling for the image.

**Type:** Extended `StyleSchema` with image properties

**Standard Style Fields:**
- **background**: `{ color, opacity }`
- **border**: `{ color, width, radius }`
- **opacity**: Overall opacity (0-1)
- **zIndex**: Z-index for layering
- **tailwind**: Additional Tailwind CSS classes

**Image-Specific Style Fields:**
- **image**:
  - **fit** (`enum`): How the image fits within its container
    - `'cover'`: Scale to cover entire area, may crop
    - `'contain'`: Scale to fit within area, no cropping
    - `'fill'`: Stretch to fill area, may distort
    - `'none'`: Original size, no scaling
    - `'scale-down'`: Like none or contain, whichever is smaller

### Actions (Required)
Event handlers for image interactions.

**Type:** `ActionSchema`

Available events: `onClick`, `onHover`, `onFocus`, `onBlur`, `onMouseEnter`, `onMouseLeave`, `onMouseMove`, `onMouseDown`, `onMouseUp`

### Initialize (Optional)
Code that runs once when the image is created.

**Type:** `WorkspaceCode`

Use for:
- Preloading images
- Setting up image state
- Initializing animation frames

### Update (Optional)
Code that runs every frame to update the image.

**Type:** `WorkspaceCode`

Use for:
- Sprite animations
- Dynamic image source changes
- Image transformations

## Use Cases

- **Avatars**: Player profile pictures
- **Icons**: UI icons, item icons, status icons
- **Backgrounds**: Background images, patterns
- **Sprites**: Game character sprites, animations
- **Logos**: Branding, team logos
- **Items**: Inventory items, collectibles
- **Decorations**: Visual embellishments
- **Instructional**: Tutorial images, help graphics

## Example

```typescript
// Image Node: Player Avatar
// Src: "${client.self.avatarUrl || '/assets/default-avatar.png'}"

// Position:
{
  anchor: "topleft",
  x: "20px",
  y: "20px",
  width: "64px",
  height: "64px",
  zIndex: 10,
  rotation: 0
}

// Style:
{
  background: { color: "transparent", opacity: 0 },
  border: { color: "#ffffff", width: "2px", radius: "50%" },
  opacity: 1,
  zIndex: 10,
  tailwind: "shadow-lg",
  image: {
    fit: "cover"
  }
}

// Actions:
onClick: {
  console.log('Avatar clicked:', client.self.username);
  // Open player profile, etc.
}

onHover: {
  // Show player name tooltip
  this.style.opacity = 0.8;
}
```

## Image Fit Modes

### Cover (Best for Backgrounds)
```typescript
image: { fit: "cover" }
// Scales image to cover entire area
// Maintains aspect ratio
// May crop edges
```

### Contain (Best for Icons/Logos)
```typescript
image: { fit: "contain" }
// Scales image to fit within area
// Maintains aspect ratio
// No cropping, may have empty space
```

### Fill (Stretch to Fit)
```typescript
image: { fit: "fill" }
// Stretches to fill entire area
// May distort aspect ratio
// No cropping or empty space
```

### None (Original Size)
```typescript
image: { fit: "none" }
// Shows image at original size
// No scaling
// May overflow or have empty space
```

## Dynamic Image Examples

### Item Icon
```typescript
// Image: Dynamic item icon
// Src: "/assets/items/${client.self.selectedItem}.png"

// Update to change based on state:
if (client.self.selectedItem !== this.lastItem) {
  this.src = `/assets/items/${client.self.selectedItem}.png`;
  this.lastItem = client.self.selectedItem;
}
```

### Animated Sprite
```typescript
// Image: Animated character sprite

// Initialize:
this.frameIndex = 0;
this.frameCount = 8;
this.frameDelay = 5;
this.frameCounter = 0;

// Update:
this.frameCounter++;
if (this.frameCounter >= this.frameDelay) {
  this.frameCounter = 0;
  this.frameIndex = (this.frameIndex + 1) % this.frameCount;
  this.src = `/assets/character/frame${this.frameIndex}.png`;
}
```

### Health Bar Icon
```typescript
// Image: Health state icon
// Update based on health percentage

// Update:
const healthPercent = client.self.health / client.self.maxHealth;
if (healthPercent > 0.5) {
  this.src = "/assets/health-high.png";
} else if (healthPercent > 0.25) {
  this.src = "/assets/health-medium.png";
} else {
  this.src = "/assets/health-low.png";
}
```

## Styling Patterns

### Circular Avatar
```typescript
{
  border: { color: "#ffffff", width: "3px", radius: "50%" },
  image: { fit: "cover" }
}
```

### Rounded Card Image
```typescript
{
  border: { color: "#333", width: "1px", radius: "12px" },
  image: { fit: "cover" }
}
```

### Icon with Shadow
```typescript
{
  border: { color: "transparent", width: "0px", radius: "0px" },
  tailwind: "drop-shadow-lg",
  image: { fit: "contain" }
}
```

## Loading States

Handle image loading gracefully:

```typescript
// Initialize:
this.imageLoaded = false;
this.image = new Image();
this.image.onload = () => {
  this.imageLoaded = true;
};
this.image.onerror = () => {
  console.error('Failed to load image:', this.src);
  this.src = '/assets/fallback.png'; // Fallback image
};
this.image.src = this.src;
```

## Best Practices

- Use appropriate image formats (PNG for transparency, JPEG for photos)
- Optimize image sizes for web (compress, resize)
- Provide fallback images for failed loads
- Use consistent image dimensions for similar content
- Set width and height to prevent layout shifts
- Use `cover` for backgrounds, `contain` for icons/logos
- Preload critical images in initialize
- Cache loaded images for better performance
- Use appropriate file naming conventions
- Test with slow network connections
- Consider lazy loading for many images
- Use CDN or optimized hosting for images
- Provide alt text semantics (in accessibility layer)
- Handle missing/invalid image URLs gracefully
- Use circular masks for avatars (border-radius: 50%)

