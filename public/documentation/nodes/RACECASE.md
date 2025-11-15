# Race Case Node

A **Race Case** node defines one competing branch in a Race node.

## Overview

Race Case nodes are child nodes of Race nodes. Each Race Case represents one function that will be executed concurrently with other race cases. The first race case whose function completes determines the workflow path that continues. Race cases are essential for implementing timeout patterns, fallback strategies, and competitive execution.

## Fields

### Parent Race ID (Required)
Reference to the parent Race node this case belongs to.

**Type:** `string` (Race node UUID)

Links this race case to its parent race node.

### Function UUID (Required)
Reference to the function node to execute for this race case.

**Type:** `string` (function node UUID)

This function will be called as part of the race competition.

### Is Default (Required)
Whether this is the default/timeout case.

**Type:** `boolean`
**Default:** `false`

When `true`, this case is typically used as a timeout or fallback. There should generally be only one default case per race.

### Then (Optional)
The workflow node to execute if this race case wins.

**Type:** `string` (node UUID) or undefined
- If specified: Execute this workflow if this function completes first
- If undefined: Workflow finishes

## How It Works

1. **Concurrent Execution**: When the parent race executes, all race cases start simultaneously
2. **Function Execution**: This case's function is called
3. **Completion**: When the function completes, it competes to be first
4. **Winner Path**: If this case wins (completes first), its "then" path is executed

## Use Cases

- **Timeout Handling**: Define a timeout race case alongside main operation
- **Fallback Strategies**: Provide alternative execution paths
- **Performance Racing**: Race different algorithms or approaches
- **API Fallbacks**: Try multiple data sources
- **User Input with Timeout**: Race user action against timer

## Example

```typescript
// Parent Race Node: Fetch Player Data
// Context: { name: "playerData", type: "any" }

// Race Case 1: Primary Fetch
// Parent Race ID: raceNodeId
// Function UUID: fetchFromPrimaryAPI
// Is Default: false
// Then: ProcessPlayerData

// Race Case 2: Timeout
// Parent Race ID: raceNodeId
// Function UUID: timeoutAfter5Seconds
// Is Default: true
// Then: ShowErrorMessage

// Race Case 3: Fallback Fetch
// Parent Race ID: raceNodeId
// Function UUID: fetchFromBackupAPI
// Is Default: false
// Then: ProcessPlayerData

// Whichever function completes first wins and determines the workflow path
```

## Default vs. Non-Default Cases

**Non-Default Cases:**
- Regular competing functions
- Each has equal opportunity to win
- Typically represent primary execution paths

**Default Cases:**
- Usually timeouts or fallback strategies
- Marked with `isDefault: true`
- Often use timer functions
- Serve as safety nets

## Practical Examples

### Timeout Pattern
```typescript
// Race Case 1: Main Operation
{
  parentRaceId: raceNodeId,
  functionUuid: performComplexCalculation,
  isDefault: false,
  then: useCalculationResult
}

// Race Case 2: Timeout
{
  parentRaceId: raceNodeId,
  functionUuid: timeout10Seconds,
  isDefault: true,
  then: handleTimeout
}
```

### Multiple API Sources
```typescript
// Race Case 1: Primary API
{
  parentRaceId: raceNodeId,
  functionUuid: fetchFromPrimaryAPI,
  isDefault: false,
  then: processData
}

// Race Case 2: Secondary API
{
  parentRaceId: raceNodeId,
  functionUuid: fetchFromSecondaryAPI,
  isDefault: false,
  then: processData
}

// Race Case 3: Timeout
{
  parentRaceId: raceNodeId,
  functionUuid: timeout5Seconds,
  isDefault: true,
  then: showError
}
```

### User Input with Timeout
```typescript
// Race Case 1: Wait for User Input
{
  parentRaceId: raceNodeId,
  functionUuid: waitForUserChoice,
  isDefault: false,
  then: processUserChoice
}

// Race Case 2: Auto-Select After Timeout
{
  parentRaceId: raceNodeId,
  functionUuid: timeout30Seconds,
  isDefault: true,
  then: useDefaultChoice
}
```

## Race Case Functions

Functions used in race cases should:
- Be asynchronous (or synchronous but fast)
- Have no required parameters (or use context from parent)
- Return a value compatible with the race's context type
- Handle their own errors gracefully

**Example Timer Function:**
```typescript
// Function: timeout5Seconds
// Return Type: string

return new Promise((resolve) => {
  setTimeout(() => resolve("timeout"), 5000);
});
```

## Parent Race Context

The winning race case's function return value is stored in the parent race's context variable:

```typescript
// Parent Race: context = { name: "result", type: "any" }

// In subsequent workflow nodes after the race:
if (result === "timeout") {
  // Handle timeout case
} else {
  // Handle success case with actual data
}
```

## Best Practices

- Always include at least one timeout/default case
- Use descriptive function names that indicate purpose
- Mark only one case as default per race
- Ensure functions return compatible types
- Test each race case independently
- Handle errors within race case functions
- Use meaningful "then" paths for each outcome
- Document the purpose of each race case
- Consider what happens to "losing" functions (cleanup)
- Keep race case count manageable (2-4 cases typical)
- Use timeouts appropriate to your use case
- Test race conditions thoroughly

