# Trigger Node

Triggers execute code when specific conditions are met.

## Overview

Trigger nodes monitor conditions and execute their code block when the condition evaluates to true. They are the primary way to respond to events in your Multyx workspace.

## Conditions

Conditions are built using logical operators (AND/OR) to combine multiple checks:

- Click conditions to toggle between positive and negative
- Use AND for conditions that must all be true
- Use OR for conditions where any can be true
- Nest conditions for complex logic

## Trigger On

### Change
Execute only once when the condition changes from false to true. Useful for:
- One-time events
- State transitions
- Event-driven logic

### Frame
Execute every frame while the condition is true. Useful for:
- Continuous updates
- Game loops
- Real-time processing

## Truth Table

The truth table shows all combinations of conditions that will trigger the code execution. Use this to verify your logic is correct.

## Best Practices

- Keep conditions simple and readable
- Use the truth table to verify logic
- Choose the right trigger mode (change vs frame)
- Comment complex trigger logic

