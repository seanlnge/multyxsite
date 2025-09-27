export const hashNode = (nodeId: string) => {
    // A more robust string hash function (FNV-1a 32-bit)
    // https://en.wikipedia.org/wiki/Fowler–Noll–Vo_hash_function
    let hash = 0x811c9dc5; // FNV offset basis
    for (let i = 0; i < nodeId.length; i++) {
        hash ^= nodeId.charCodeAt(i);
        hash = (hash * 0x01000193) >>> 0; // FNV prime and force uint32
    }
    return hash;
}

// Grid-based random positioning with overlap prevention
export const getGridBasedRandomPosition = (nodeId: string, usedPositions: Set<string>, totalNodes: number) => {
    const hashInt = hashNode(nodeId);
    
    // Grid parameters
    const gridSize = 150; // Size of each grid cell
    const gridWidth = Math.ceil(Math.sqrt(totalNodes));
    
    // Try different grid positions until we find an unused one
    for (let attempt = 0; attempt < 100; attempt++) {
        // Use hash to determine grid position (0 to gridWidth exclusive)
        // 103/64 is a very good approximation of kmh/mph! so these numbers are good for random relative primes
        const gridX = Math.round(Math.sin(hashInt + attempt * 64) * gridWidth / 2);
        const gridY = Math.round(Math.sin(hashInt + attempt * 103) * gridWidth / 2);

        // Calculate actual position
        const finalX = gridX * gridSize;
        const finalY = gridY * gridSize;

        // Create a position key for overlap checking
        const positionKey = `${gridX},${gridY}`;
        
        if (!usedPositions.has(positionKey)) {
            usedPositions.add(positionKey);
            return { x: finalX, y: finalY };
        }
    }
    
    // Fallback: if we can't find a non-overlapping position, use a more spread out position
    const fallbackX = Math.sin(hashInt) * 600;
    const fallbackY = Math.cos(hashInt) * 600;
    return { x: fallbackX, y: fallbackY };
}

// Circular layout function
export const getCircularPosition = (nodeId: string, total: number, radius = 200, indexSet: Set<number> = new Set()) => {
    let index = hashNode(nodeId) % total;

    let iterCount = 0;
    while(iterCount < 100) {
        index += 1;
        index %= total;
        iterCount++;

        if(!indexSet.has(index)) break;
    }
    indexSet.add(index);
    
    const angle = (index / total) * 2 * Math.PI;
    return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius
    };
}

// Grouped layout function
type GroupedNode = { nodeId: string; nodeType: string; nodeName: string };
export const getGroupedPosition = (node: GroupedNode, index: number, nodesByType: Record<string, GroupedNode[]>) => {
    const nodeType = node.nodeType;
    const typeIndex = Object.keys(nodesByType).indexOf(nodeType);
    const nodesInType = nodesByType[nodeType];
    if(!nodesInType) return { x: 0, y: 0 };
    const indexInType = nodesInType.findIndex((n: GroupedNode) => n.nodeId === node.nodeId);
    
    // Position groups in a pattern
    const groupPositions = [
        { x: -300, y: -200 }, // triggers (top-left)
        { x: 300, y: -200 },  // interactive (top-right)
        { x: -300, y: 200 },  // functions (bottom-left)
        { x: 300, y: 200 },   // space (bottom-right)
        { x: 0, y: 0 },       // client/multyx (center)
    ];
    
    const basePos = groupPositions[typeIndex] ?? { x: 0, y: 0 };
    const spacing = 150;
    
    return {
        x: basePos.x + (indexInType * spacing) - ((nodesInType.length - 1) * spacing / 2),
        y: basePos.y
    };
}