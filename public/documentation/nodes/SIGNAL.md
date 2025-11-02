# Signal Node

Signals are used to send custom events between nodes in your Multyx workspace.

## Overview

Signal nodes allow you to define custom event types that can be triggered and listened to throughout your game logic. They provide a powerful way to communicate between different parts of your system.

## Type String

Define the data type that will be sent with the signal. This can be any valid TypeScript type.

### Examples

- `string` - A simple text message
- `number` - A numeric value
- `{ x: number, y: number }` - A position object
- `CustomType` - A custom interface you've defined

## Usage

Signals can be triggered from any code block and listened to in trigger conditions.

## Best Practices

- Use descriptive signal names
- Define clear type signatures
- Document what the signal represents
- Keep signal data minimal

