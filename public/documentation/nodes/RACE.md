# Race Node

A **Race** node is a workflow node that executes multiple functions simultaneously and continues with the action of whichever function completes first.

## How It Works

1. **Function Execution**: The race node calls multiple functions at the same time
2. **Race Condition**: Whichever function finishes first determines the next action
3. **Workflow Continuation**: The workflow continues to the action associated with the winning function

## Configuration

### Functions & Actions
- **Functions**: List of functions to execute simultaneously
- **Actions**: Each function has a corresponding action that will be executed if that function finishes first

## Use Cases

- **Timeout Handling**: Race a function against a timer
- **Alternative Approaches**: Try multiple strategies and use whichever succeeds first
- **Load Balancing**: Race multiple server requests and use the fastest response
- **User Interaction**: Race user input against automatic timeout

## Example

```
Race Node:
├── Function A (calculateResult) → Action: Continue to Success
├── Function B (timeout) → Action: Continue to Error
└── Function C (fallback) → Action: Continue to Fallback
```

If `calculateResult` finishes first, the workflow continues to Success.
If `timeout` finishes first, the workflow continues to Error.
If `fallback` finishes first, the workflow continues to Fallback.

## Best Practices

- Use async functions for race conditions to ensure proper timing
- Ensure at least one function will complete to avoid hanging workflows
- Consider cleanup actions for functions that don't win the race
- Use meaningful action names to make workflow logic clear
