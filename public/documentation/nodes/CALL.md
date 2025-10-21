# Call Node

A **Call** node is a workflow node that executes a specific function with arguments and then continues to the next workflow step.

## How It Works

1. **Function Selection**: Choose a function node to execute
2. **Argument Passing**: Provide specific arguments to pass to the function
3. **Execution**: The function is called with the provided arguments
4. **Workflow Continuation**: After the function completes, the workflow continues to the next step

## Configuration

### Function
- **Function Selection**: Choose from available function nodes
- **Parameter Display**: Shows the function's expected parameters for reference

### Arguments
- **Name**: Parameter name (must match function parameter)
- **Value**: Value to pass to the parameter
- **Dynamic Arguments**: Add/remove arguments as needed

### Then
- **Next Step**: Choose the next workflow node to execute after the function completes
- **Finish Workflow**: If no next step is selected, the workflow finishes

## Use Cases

- **Function Invocation**: Call specific functions with custom parameters
- **Data Processing**: Process data through a function with specific inputs
- **Utility Functions**: Call helper functions during workflow execution
- **API Calls**: Invoke functions that make external API calls

## Example

```
Call Node:
├── Function: calculateScore
├── Arguments:
│   ├── playerId: "player123"
│   ├── gameMode: "competitive"
│   └── difficulty: "hard"
└── Then: Continue to UpdateLeaderboard
```

## Best Practices

- Ensure argument names match function parameter names exactly
- Use appropriate data types for arguments (strings, numbers, booleans)
- Consider error handling for function calls that might fail
- Document expected argument values for complex functions
- Use meaningful function names to make workflow logic clear
- Test function calls with different argument combinations
