# Group Node

Groups are organizational containers that help structure your workspace by grouping related nodes together. They provide a way to create logical hierarchies and make complex workspaces more manageable.

## Overview

Group nodes serve as organizational tools that don't contain executable code but instead reference other nodes in your workspace. They're perfect for creating logical boundaries around related functionality.

## Properties

### Title
A descriptive name for the group that will be displayed in the graph view. This helps identify the group's purpose at a glance.

### Description (Optional)
A longer description that explains what the group contains or its purpose. This is especially useful for documentation and team collaboration.

### References
An array of node IDs that belong to this group. You can add and remove nodes dynamically through the group modal interface.

## Visual Behavior

### Zoomed Out View
When the graph is zoomed out (zoom < 0.8), groups appear as:
- Large purple rectangles with solid borders
- Title prominently displayed
- Description shown if available
- Node count indicator

### Zoomed In View
When the graph is zoomed in (zoom >= 0.8), groups appear as:
- Minimal dashed purple borders
- Just the title and node count
- Individual nodes inside become clearly visible

## Usage

1. **Create a Group**: Use the "Group" option when creating a new node
2. **Set Properties**: Configure the title and optional description
3. **Add Nodes**: Use the dropdown to select and add nodes to the group
4. **Organize**: Drag nodes into groups or use the modal interface
5. **Visualize**: Groups automatically adapt their appearance based on zoom level

## Best Practices

- Use descriptive titles that clearly indicate the group's purpose
- Group related functionality together (e.g., "Player Management", "Game Logic")
- Add descriptions for complex groups to aid team understanding
- Don't over-nest groups - keep the hierarchy shallow for clarity
- Use groups to create logical boundaries in large workspaces

## Progressive Disclosure

Groups are designed to support progressive disclosure workflows:

- **Beginner View**: See high-level group organization
- **Intermediate View**: Understand group contents and relationships
- **Expert View**: Access individual nodes and detailed implementations

This makes complex multiplayer game architectures more approachable for developers at different skill levels.

## Technical Notes

- Groups don't have executable code and return empty arrays in the build process
- Group references are stored as simple arrays of node IDs
- Groups can reference any other node type (including other groups)
- Deleting a group removes the group but keeps all contained nodes
- Groups support all standard node operations (rename, delete, etc.)
