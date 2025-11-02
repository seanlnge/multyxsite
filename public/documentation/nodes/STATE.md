# State Node

States store and manage data in your Multyx workspace.

## Overview

State nodes hold values that persist throughout your game session. They can be checked in trigger conditions and modified by any code block.

## Code

The code block defines the initial value or calculation for the state. It runs when the state is initialized or needs to be recalculated.

## Per Client Setting

When enabled, each client maintains their own copy of this state. This is useful for:

- Player-specific data
- Individual progress tracking
- Personal settings

When disabled, the state is shared globally across all clients.

## Usage

States can be:
- Read from any code block
- Updated when needed
- Used in trigger conditions
- Reset to initial values

## Best Practices

- Initialize states with sensible default values
- Use per-client states for player-specific data
- Use global states for shared game data
- Keep state updates atomic

