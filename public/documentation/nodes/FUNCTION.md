# Function Node

Functions are reusable blocks of code that can be called from other nodes in your Multyx workspace.

## Overview

Function nodes allow you to write TypeScript code that can be invoked from triggers, states, or other functions. They support parameters and return values, making your code modular and maintainable.

## Parameters

You can define parameters for your function with specific types. Parameters are passed to your function when it's called.

### Adding Parameters

1. Click the **Edit Parameters** button
2. Add parameter name and type
3. Click **Update Parameters**

## Return Types

Functions can return values of any TypeScript type. The return type is specified in the function settings.

## Example

```typescript
// A simple function that adds two numbers
return a + b;
```

## Best Practices

- Keep functions focused on a single task
- Use descriptive parameter names
- Document complex logic with comments
- Return meaningful values

