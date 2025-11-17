const rings = [1, 6, 12, 24, 48, 96]; // any more and you got too many basis nodes bru :crying:
const ringMax = [1, 7, 19, 43, 91, 187];

// Circular layout function
export const getCircularPosition = (index: number, total: number) => {
    // Rings
    const ringNumber = ringMax.findIndex(ring => index + 1 <= ring);
    const maxRingNumber = ringMax.findIndex(ring => total + 1 <= ring);
    const radius = 200 * ringNumber;
    const ringIndex = index - rings[ringNumber]!;

    // If the ring is not the last ring, calculate the position normally
    if(ringNumber != maxRingNumber) {
        const angle = (ringIndex / rings[ringNumber]!) * 2 * Math.PI;
        
        return {
            x: Math.cos(angle) * radius,
            y: Math.sin(angle) * radius
        };
    }

    // If the ring is the last ring, calculate the position in a spiral
    const nodesInLastRing = total - ringMax[ringNumber-1]!;
    const angle = (ringIndex / nodesInLastRing) * 2 * Math.PI;

    return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius
    };
}