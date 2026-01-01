# Input Node

An **Input** element allows users to enter text, numbers, or other data.

## Overview

Input nodes create text input fields that capture user data. They support various input types (text, number, email, password, etc.), placeholder text, and validation. Input elements are essential for forms, chat systems, player names, and any scenario requiring user-entered data.

## Fields

### Value (Required)
The current value of the input field.

**Type:** `any`

Can be bound to game state or managed locally:

**Examples:**
```typescript
client.self.username
""  // Empty string for new input
this.inputValue  // Local state
```

### Placeholder (Required)
Placeholder text shown when input is empty.

**Type:** `any` (typically string)

**Examples:**
```typescript
"Enter your name..."
"Type a message"
"Search players"
```

### Disabled (Required)
Whether the input is disabled (non-interactive).

**Type:** `boolean`

When `true`, users cannot type in the input field.

### Position (Required)
Defines where and how the input is positioned.

**Type:** `PositionSchema`

**Sub-fields:**
- **anchor**: Anchor point (`'center'`, `'left'`, `'right'`, etc.)
- **x**: Horizontal offset (e.g., "50px", "10%")
- **y**: Vertical offset (e.g., "50px", "10%")
- **width**: Input width (e.g., "300px", "100%")
- **height**: Input height (e.g., "40px")
- **zIndex**: Layering order
- **rotation**: Rotation in degrees
- **parent**: Optional parent element UUID

### Type (Required)
The HTML input type.

**Type:** `enum`

**Options:**
- `'text'`: Standard text input
- `'number'`: Numeric input with up/down controls
- `'email'`: Email address input with validation
- `'password'`: Password input (masked characters)
- `'tel'`: Telephone number input
- `'url'`: URL input with validation
- `'search'`: Search input (may have search icon)
- `'date'`: Date picker input
- `'time'`: Time picker input
- `'datetime-local'`: Date and time picker
- `'month'`: Month picker
- `'week'`: Week picker

### Style (Required)
Visual styling for the input.

**Type:** `StyleSchema`

**Style Fields:**
- **background**: `{ color, opacity }`
- **border**: `{ color, width, radius }`
- **opacity**: Overall opacity (0-1)
- **zIndex**: Z-index for layering
- **tailwind**: Additional Tailwind CSS classes for styling

### Actions (Required)
Event handlers for input interactions.

**Type:** `ActionSchema`

**Most Important Events for Inputs:**
- **onFocus**: Triggered when input gains focus (user clicks/tabs into it)
- **onBlur**: Triggered when input loses focus (user clicks away)
- **onChange**: Triggered when input value changes (use with caution for performance)

Other events: `onClick`, `onHover`, `onMouseEnter`, `onMouseLeave`, `onMouseMove`, `onMouseDown`, `onMouseUp`

### Initialize (Optional)
Code that runs once when the input is created.

**Type:** `WorkspaceCode`

### Update (Optional)
Code that runs every frame to update the input.

**Type:** `WorkspaceCode`

Use sparingly with inputs to avoid performance issues.

## Use Cases

- **Player Names**: Enter username or character name
- **Chat Systems**: Type chat messages
- **Search**: Search players, items, or content
- **Forms**: Data entry forms, settings
- **Passwords**: Login/registration systems
- **Numeric Input**: Enter scores, quantities, values
- **Configuration**: Game settings, preferences

## Example

```typescript
// Input Node: Player Name Input
// Value: client.self.username || ""
// Placeholder: "Enter your name..."
// Disabled: false
// Type: "text"

// Position:
{
  anchor: "center",
  x: "0px",
  y: "0px",
  width: "300px",
  height: "40px",
  zIndex: 10,
  rotation: 0
}

// Style:
{
  background: { color: "#ffffff", opacity: 1 },
  border: { color: "#cccccc", width: "2px", radius: "8px" },
  opacity: 1,
  zIndex: 10,
  tailwind: "text-gray-800 px-4 py-2 focus:border-blue-500 focus:outline-hidden"
}

// Actions:
onBlur: {
  // Save the username when user finishes typing
  client.self.username = this.value.trim();
  console.log('Username set to:', client.self.username);
}

onFocus: {
  // Highlight input when focused
  this.style.border.color = "#4CAF50";
}
```

## Input Types Examples

### Text Input
```typescript
// Type: "text"
// For general text entry
// Placeholder: "Enter text..."
```

### Password Input
```typescript
// Type: "password"
// For password entry (characters hidden)
// Placeholder: "Enter password"
```

### Number Input
```typescript
// Type: "number"
// For numeric entry with up/down controls
// Placeholder: "Enter a number"
// Value should be a number type
```

### Email Input
```typescript
// Type: "email"
// For email addresses with validation
// Placeholder: "email@example.com"
```

### Search Input
```typescript
// Type: "search"
// For search functionality
// Placeholder: "Search..."
```

## Value Handling

### Binding to Client State
```typescript
// Input value bound to client state
// Value: client.self.username

// On blur, value is automatically synced:
onBlur: {
  console.log('Username:', client.self.username);
}
```

### Local State Management
```typescript
// Initialize:
this.localValue = "";

// Value: this.localValue

// On blur, process the value:
onBlur: {
  if (this.localValue.length >= 3) {
    client.self.username = this.localValue;
  } else {
    alert("Username must be at least 3 characters");
    this.localValue = "";
  }
}
```

### Real-time Validation
```typescript
// Initialize:
this.isValid = true;

// On change (use sparingly):
onChange: {
  // Validate as user types
  this.isValid = this.value.length >= 3 && this.value.length <= 20;
  
  // Update border color based on validity
  this.style.border.color = this.isValid ? "#4CAF50" : "#f44336";
}

onBlur: {
  if (this.isValid) {
    client.self.username = this.value;
  }
}
```

## Styling Patterns

### Standard Input
```typescript
{
  background: { color: "#ffffff", opacity: 1 },
  border: { color: "#cccccc", width: "2px", radius: "8px" },
  opacity: 1,
  zIndex: 1,
  tailwind: "px-4 py-2 text-gray-800 focus:border-blue-500 focus:outline-hidden"
}
```

### Dark Theme Input
```typescript
{
  background: { color: "#2a2a2a", opacity: 1 },
  border: { color: "#444444", width: "2px", radius: "8px" },
  opacity: 1,
  zIndex: 1,
  tailwind: "px-4 py-2 text-white focus:border-blue-400 focus:outline-hidden"
}
```

### Search Input
```typescript
{
  background: { color: "#f5f5f5", opacity: 1 },
  border: { color: "transparent", width: "0px", radius: "20px" },
  opacity: 1,
  zIndex: 1,
  tailwind: "px-6 py-3 text-gray-800 placeholder-gray-500 focus:outline-hidden"
}
```

### Disabled Input
```typescript
// Disabled: true
{
  background: { color: "#e0e0e0", opacity: 0.6 },
  border: { color: "#999999", width: "1px", radius: "8px" },
  opacity: 0.7,
  zIndex: 1,
  tailwind: "px-4 py-2 text-gray-600 cursor-not-allowed"
}
```

## Interactive Examples

### Chat Input
```typescript
// Input: Chat Message
// Type: "text"
// Placeholder: "Type a message..."

// Initialize:
this.message = "";

// Value: this.message

// Actions:
onKeyPress: {
  if (event.key === 'Enter' && this.message.trim()) {
    // Send message
    sendChatMessage(client, this.message);
    this.message = "";  // Clear input
  }
}

onBlur: {
  // Optional: Save draft
  client.self.chatDraft = this.message;
}
```

### Numeric Bet Input
```typescript
// Input: Bet Amount
// Type: "number"
// Placeholder: "Enter bet amount"

// Value: client.self.currentBet || 0

// Actions:
onBlur: {
  const bet = parseInt(this.value) || 0;
  
  // Validate bet
  if (bet > 0 && bet <= client.self.funds) {
    client.self.currentBet = bet;
  } else {
    alert("Invalid bet amount");
    this.value = client.self.currentBet || 0;
  }
}
```

### Search Filter
```typescript
// Input: Player Search
// Type: "search"
// Placeholder: "Search players..."

// Initialize:
this.searchQuery = "";

// Value: this.searchQuery

// Update:
// Filter players based on search query
const filtered = allPlayers.filter(p => 
  p.username.toLowerCase().includes(this.searchQuery.toLowerCase())
);
// Update displayed player list...
```

## Best Practices

- Use appropriate input types for data being collected
- Provide clear placeholder text
- Validate input before saving to state
- Handle empty/invalid values gracefully
- Use onBlur for processing (better than onChange for performance)
- Disable inputs when not applicable
- Provide visual feedback for focus state
- Use min/max/pattern attributes for number/text validation
- Trim whitespace from text inputs
- Consider security for sensitive inputs (passwords)
- Test with various input lengths
- Provide clear error messages for invalid input
- Use consistent styling across all inputs
- Consider accessibility (focus indicators, labels)
- Handle special characters appropriately
- Test on mobile devices (virtual keyboard handling)

