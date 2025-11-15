# Race Node

A **Race** node executes multiple functions concurrently and continues with whichever completes first.

## Overview

Race nodes provide a way to execute multiple functions simultaneously and proceed with the first one that completes. This is useful for implementing timeouts, fallback strategies, and competitive execution paths. Race nodes work with Race Case child nodes that define each competing branch.

## Fields

### Context (Required)
Variable name and type to store the winning function's return value.

**Type:** `{ name: string, type: string }`

The return value from whichever function completes first will be stored in this context variable.

**Example:**
```typescript
{ name: "result", type: "any" }
{ name: "response", type: "string" }
```

### Cases (Required)
Array of Race Case node UUIDs that define each competing branch.

**Type:** `string[]` (array of Race Case node UUIDs)
**Default:** `[]`

Each Race Case specifies:
- A function to execute
- What to do next if that function wins
- Whether it's a default/timeout case

## How It Works

1. **Concurrent Execution**: All race case functions are executed simultaneously
2. **First Completion**: The first function to complete wins the race
3. **Result Storage**: The winning function's return value is stored in the context variable
4. **Other Cancellation**: Other functions are cancelled (if still running)
5. **Workflow Continuation**: The workflow continues to the winning race case's "then" node

## Race Cases

Race cases define each competing branch in the race. See the Race Case node documentation for details. Each race case has:
- **Function**: The function to execute
- **Then**: Where to go if this case wins
- **Is Default**: Whether this is a timeout/default case

## Use Cases

- **Timeout Handling**: Race a function against a timer function
- **Fallback Strategies**: Try multiple approaches and use the fastest
- **User Input with Timeout**: Race user input against automatic timeout
- **Load Balancing**: Race multiple server requests and use fastest response
- **Alternative Data Sources**: Try multiple APIs and use the first to respond
- **Competitive Calculations**: Use the fastest algorithm among several options

## Example

```typescript
// Race Node: Fetch Player Data
// Context: { name: "playerData", type: "any" }
// Cases: [primaryFetchCase, timeoutCase, fallbackCase]

// Race Case 1 (primary): fetchFromPrimaryServer
//   - Function: fetchPrimary
//   - Then: ProcessData
//   - IsDefault: false

// Race Case 2 (timeout): timeoutAfter5Seconds
//   - Function: timeout5s
//   - Then: ShowError
//   - IsDefault: true

// Race Case 3 (fallback): fetchFromBackupServer
//   - Function: fetchBackup
//   - Then: ProcessData
//   - IsDefault: false

// Whichever completes first determines the workflow path
```

## Best Practices

- Use async functions for race conditions
- Always include a timeout case to prevent hanging workflows
- Mark timeout cases with `isDefault: true`
- Ensure at least one function will complete successfully
- Consider cleanup for cancelled functions (if needed)
- Use meaningful case names for clarity
- Document the purpose of each race case
- Test timeout scenarios thoroughly
- Consider resource usage of concurrent execution
- Use race nodes when you truly need the first result
- Handle errors in individual race case functions
