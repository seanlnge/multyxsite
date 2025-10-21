# Switch Node

A **Switch** node is a workflow node that tests a value against multiple cases and continues with the action of the matching case.

## How It Works

1. **Source Evaluation**: The switch node evaluates a state or function result
2. **Case Matching**: It compares the result against a list of predefined cases
3. **Action Execution**: The workflow continues to the action associated with the matching case
4. **Default Handling**: If no case matches, it either executes the default action or finishes the workflow

## Configuration

### Source
- **State Node**: Reference to a state node whose value will be tested
- **Function Node**: Reference to a function whose return value will be tested

### Cases
- **Value**: The expected value to match against
- **Action**: The workflow action to execute if this case matches

### Default Action
- **Default Action**: Optional action to execute if no cases match
- **No Default**: If no default action is set, the workflow finishes

## Use Cases

- **State-Based Routing**: Route workflow based on game state
- **User Input Processing**: Handle different user selections
- **Error Handling**: Route different error types to appropriate handlers
- **Game Logic**: Implement complex conditional logic

## Example

```
Switch Node (source: gameState):
├── Case: "lobby" → Action: Continue to Lobby Logic
├── Case: "playing" → Action: Continue to Game Logic
├── Case: "paused" → Action: Continue to Pause Logic
└── Default: Continue to Error Handler
```

## Best Practices

- Use clear, meaningful case values
- Always consider a default case for unexpected values
- Keep case values simple (strings, numbers, booleans)
- Document the expected source values for maintainability
- Use default actions to handle edge cases gracefully
