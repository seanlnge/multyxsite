
// Circular layout function
export const getCircularPosition = (index: number, total: number, radius = 200) => {
    const angle = (index / total) * 2 * Math.PI;
    return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius
    };
}
