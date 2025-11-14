# Random Node

A **Random** node randomly selects one branch from multiple options based on weighted probabilities.

## Overview

Random nodes provide probabilistic branching in workflows. They randomly select one workflow path from multiple options, with each option having a configurable weight that determines its probability of being chosen. This enables randomized game mechanics, procedural generation, and varied gameplay experiences.

## Fields

### Weight (Required)
Array of numbers representing the relative probability of each case.

**Type:** `number[]`

Each number represents the weight (relative probability) of the corresponding case. Higher weights mean higher probability of selection.

**Example:**
```typescript
[0.5, 0.3, 0.2]  // 50%, 30%, 20% chances
[1, 1, 1]         // Equal probability (33.33% each)
[70, 20, 10]      // 70%, 20%, 10% (weights are normalized)
[2, 1]            // 66.67%, 33.33%
```

### Cases (Required)
Array of workflow node UUIDs representing each possible branch.

**Type:** `string[]` (array of node UUIDs)
**Default:** `[]`

Each case corresponds to a weight at the same index. The number of cases must match the number of weights.

## How It Works

1. **Weight Normalization**: Weights are normalized to probabilities (sum to 1.0)
2. **Random Selection**: A random number determines which case is selected
3. **Branch Execution**: The selected case's workflow node is executed

## Probability Calculation

Weights are converted to probabilities:
```
probability[i] = weight[i] / sum(all weights)
```

**Example:**
```typescript
Weights: [50, 30, 20]
Sum: 100
Probabilities:
  - Case 0: 50/100 = 50%
  - Case 1: 30/100 = 30%
  - Case 2: 20/100 = 20%
```

## Use Cases

- **Loot Drops**: Random item rewards with rarity tiers
- **Enemy Spawning**: Varied enemy types with different probabilities
- **Event Selection**: Random game events or encounters
- **Procedural Generation**: Random level layouts or content
- **Dialogue Variation**: Random NPC responses or dialogue branches
- **Reward Systems**: Random rewards with weighted chances
- **Game Mechanics**: Any gameplay element with chance-based outcomes

## Example

```typescript
// Random Node: Loot Drop
// Weight: [0.5, 0.3, 0.15, 0.05]  // Common, Uncommon, Rare, Legendary
// Cases: [commonLoot, uncommonLoot, rareLoot, legendaryLoot]

// 50% chance: Common loot
// 30% chance: Uncommon loot
// 15% chance: Rare loot
// 5% chance: Legendary loot
```

## Practical Examples

### Enemy Spawner
```typescript
// Random Node: Spawn Enemy Type
// Weight: [60, 30, 10]  // Grunt, Elite, Boss
// Cases: [spawnGrunt, spawnElite, spawnBoss]

// 60% chance to spawn a grunt
// 30% chance to spawn an elite
// 10% chance to spawn a boss
```

### Dynamic Events
```typescript
// Random Node: Random Game Event
// Weight: [1, 1, 1, 1]  // Equal probability
// Cases: [meteorShower, treasureChest, enemyAmbush, mysteryBox]

// 25% chance for each event type
```

### Loot Rarity System
```typescript
// Random Node: Determine Loot Rarity
// Weight: [0.70, 0.20, 0.08, 0.02]
// Cases: [commonLoot, rareLoot, epicLoot, legendaryLoot]

// Realistic loot distribution with rare items being much rarer
```

## Advanced Usage

### Conditional Randomization
Use If/Switch nodes before Random nodes to change probabilities based on game state:

```typescript
// If player has luck bonus:
Random Node: weight: [0.4, 0.3, 0.2, 0.1]  // Better odds

// If player has no bonus:
Random Node: weight: [0.7, 0.2, 0.08, 0.02]  // Normal odds
```

### Chained Random Decisions
```typescript
// First random: Choose category
Random Node 1: weight: [0.5, 0.5]
  Cases: [weaponCategory, armorCategory]

// Second random (in weaponCategory): Choose specific weapon
Random Node 2: weight: [0.4, 0.3, 0.3]
  Cases: [sword, axe, bow]
```

## Testing Randomness

For testing, you may want to:
- Test each branch independently
- Use fixed seeds for reproducible results (if supported)
- Verify weight calculations
- Test edge cases (all weights 0, negative weights)

## Best Practices

- Use clear, descriptive names for random branches
- Document the purpose and probability of each case
- Normalize weights to sum to 1.0 for clarity (0.5, 0.3, 0.2)
- Or use whole numbers that represent percentages (50, 30, 20)
- Ensure weights array length matches cases array length
- Test all branches to ensure they work correctly
- Use meaningful weights that create balanced gameplay
- Consider player experience when setting probabilities
- Document rare outcomes clearly
- Avoid too many branches (reduces readability)
- Use Switch nodes before Random for conditional probabilities
- Test probability distribution over many iterations
- Consider using constants/variables for weights that may change

