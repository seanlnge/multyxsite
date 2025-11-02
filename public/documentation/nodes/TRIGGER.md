# Trigger Node

Triggers monitor conditions and start workflow execution when specific conditions are met.

## Overview

Trigger nodes monitor conditions and initiate workflow execution when the condition evaluates to true. They are the primary entry points for workflow logic in your Multyx workspace.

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

## Then

The "Then" field specifies the next workflow node to execute when the trigger's condition becomes true:

- **Workflow Node**: Choose another workflow node (trigger, call, switch, race) to continue execution
- **Finish Workflow**: If no "Then" is specified, the workflow finishes after the trigger fires

## Truth Table

The truth table shows all combinations of conditions that will trigger the workflow execution. Use this to verify your logic is correct.

## Best Practices

- Keep conditions simple and readable
- Use the truth table to verify logic
- Choose the right trigger mode (change vs frame)
- Always specify a "Then" action unless you want the workflow to finish
- Use meaningful workflow node names for better debugging

