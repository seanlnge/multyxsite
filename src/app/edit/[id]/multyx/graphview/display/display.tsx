"use client";

import { useEditor } from "../../reducer/provider";
import { isDisplayNodeType, isNodeType } from "../../utils";
import { getNodeHexColor } from "../../nodes/nodeInfo";
import type { WorkspaceNode, DisplayNodeType } from "../../reducer/types";
import { useState, useMemo, useRef, useEffect } from "react";
import { Smartphone, Laptop, Monitor } from "lucide-react";
import { Button } from "~/app/components/ui/button";

// Helper to parse position string (e.g., "50px", "-25px", or "25%") or legacy numeric value
function parsePositionValue(value: string | number): { number: number; unit: 'px' | '%' } {
    // Handle legacy numeric values
    if (typeof value === 'number') {
        return { number: value, unit: 'px' };
    }
    
    const regex = /^(-?\d+(?:\.\d+)?)(px|%)$/;
    const match = regex.exec(value);
    if (!match) return { number: 0, unit: 'px' };
    return {
        number: parseFloat(match[1]!),
        unit: match[2] as 'px' | '%'
    };
}

// Calculate absolute pixel value from position string or number
function calculatePixels(value: string | number, parentSize: number): number {
    const parsed = parsePositionValue(value);
    if (parsed.unit === '%') {
        return (parsed.number / 100) * parentSize;
    }
    return parsed.number;
}

// Calculate position based on anchor
function calculatePosition(
    anchor: string,
    x: string | number,
    y: string | number,
    width: string | number,
    height: string | number,
    parentWidth: number,
    parentHeight: number
): { left: number; top: number; width: number; height: number } {
    const w = calculatePixels(width, parentWidth);
    const h = calculatePixels(height, parentHeight);
    const xOffset = calculatePixels(x, parentWidth);
    const yOffset = calculatePixels(y, parentHeight);

    let left = 0;
    let top = 0;

    switch (anchor) {
        case 'topleft':
            left = xOffset;
            top = yOffset;
            break;
        case 'top':
            left = (parentWidth - w) / 2 + xOffset;
            top = yOffset;
            break;
        case 'topright':
            left = parentWidth - w - xOffset;
            top = yOffset;
            break;
        case 'left':
            left = xOffset;
            top = (parentHeight - h) / 2 + yOffset;
            break;
        case 'center':
            left = (parentWidth - w) / 2 + xOffset;
            top = (parentHeight - h) / 2 + yOffset;
            break;
        case 'right':
            left = parentWidth - w - xOffset;
            top = (parentHeight - h) / 2 + yOffset;
            break;
        case 'bottomleft':
            left = xOffset;
            top = parentHeight - h - yOffset;
            break;
        case 'bottom':
            left = (parentWidth - w) / 2 + xOffset;
            top = parentHeight - h - yOffset;
            break;
        case 'bottomright':
            left = parentWidth - w - xOffset;
            top = parentHeight - h - yOffset;
            break;
    }

    return { left, top, width: w, height: h };
}

interface DisplayNodeProps {
    node: WorkspaceNode<Exclude<DisplayNodeType, "display">>;
    parentWidth: number;
    parentHeight: number;
    allNodes: WorkspaceNode<Exclude<DisplayNodeType, "display">>[];
    onNodeClick: (nodeId: string) => void;
}

function DisplayNodeComponent({ node, parentWidth, parentHeight, allNodes, onNodeClick }: DisplayNodeProps) {
    const position = node.node.position;
    const style = node.node.style;
    
    const { left, top, width, height } = calculatePosition(
        position.anchor,
        position.x,
        position.y,
        position.width,
        position.height,
        parentWidth,
        parentHeight
    );

    const borderColor = getNodeHexColor(node.nodeType);
    const borderRadius = style?.border?.radius ?? "0px";
    
    // Get background color and opacity
    const bgColor = style?.background?.color ?? 'transparent';
    const bgOpacity = style?.background?.opacity ?? 1;
    const nodeOpacity = style?.opacity ?? 1;
    const finalOpacity = bgOpacity * nodeOpacity;
    
    // Convert hex color to rgba if needed
    let backgroundColor = 'transparent';
    if (bgColor !== 'transparent' && bgColor) {
        if (bgColor.startsWith('#')) {
            // Convert hex to rgba
            const hex = bgColor.slice(1);
            const r = parseInt(hex.slice(0, 2), 16);
            const g = parseInt(hex.slice(2, 4), 16);
            const b = parseInt(hex.slice(4, 6), 16);
            backgroundColor = `rgba(${r}, ${g}, ${b}, ${finalOpacity})`;
        } else if (bgColor.startsWith('rgb')) {
            // Handle rgb/rgba colors
            if (bgColor.startsWith('rgba')) {
                backgroundColor = bgColor.replace(/[\d.]+\)$/, `${finalOpacity})`);
            } else {
                backgroundColor = bgColor.replace('rgb', 'rgba').replace(')', `, ${finalOpacity})`);
            }
        } else {
            // Assume it's a named color or other format, use opacity on the element
            backgroundColor = bgColor;
        }
    }

    // Find direct children of this node
    const children = allNodes.filter((n) => {
        const nPos = n.node.position;
        return nPos?.parent === node.nodeId;
    });

    // Check if this is a text node and get text content
    const isTextNode = isNodeType(node, "text");
    const textContent = isTextNode ? node.node.text : "";
    
    // Get text style safely
    const textStyleRaw = style && 'text' in style ? style.text : undefined;

    // Build text styles for text nodes
    const textStyles: React.CSSProperties = {};
    if (textStyleRaw) {
        if ('color' in textStyleRaw && textStyleRaw.color) textStyles.color = textStyleRaw.color;
        if ('size' in textStyleRaw && textStyleRaw.size) {
            const sizeRegex = /^(\d+(?:\.\d+)?)(px|%)$/;
            const sizeMatch = sizeRegex.exec(String(textStyleRaw.size));
            if (sizeMatch) {
                textStyles.fontSize = String(textStyleRaw.size);
            }
        }
        if ('weight' in textStyleRaw && textStyleRaw.weight && typeof textStyleRaw.weight === 'string') {
            textStyles.fontWeight = textStyleRaw.weight;
        } else if ('weight' in textStyleRaw && textStyleRaw.weight && typeof textStyleRaw.weight === 'number') {
            textStyles.fontWeight = textStyleRaw.weight;
        }
        if ('family' in textStyleRaw && textStyleRaw.family && typeof textStyleRaw.family === 'string') {
            textStyles.fontFamily = textStyleRaw.family;
        }
        // Note: textAlign is handled separately in the span element
        if ('decoration' in textStyleRaw && textStyleRaw.decoration && typeof textStyleRaw.decoration === 'string' && textStyleRaw.decoration !== 'none') {
            textStyles.textDecoration = textStyleRaw.decoration;
        }
        if ('transform' in textStyleRaw && textStyleRaw.transform && typeof textStyleRaw.transform === 'string' && textStyleRaw.transform !== 'none') {
            textStyles.textTransform = textStyleRaw.transform as React.CSSProperties['textTransform'];
        }
        if ('overflow' in textStyleRaw && textStyleRaw.overflow === 'ellipsis') {
            textStyles.overflow = 'hidden';
            textStyles.textOverflow = 'ellipsis';
            textStyles.whiteSpace = 'nowrap';
        } else if ('wrap' in textStyleRaw && textStyleRaw.wrap === 'nowrap') {
            textStyles.whiteSpace = 'nowrap';
        } else if ('wrap' in textStyleRaw && textStyleRaw.wrap === 'wrap') {
            textStyles.whiteSpace = 'normal';
        }
    }

    return (
        <div
            id={node.nodeType == "button" ? "display-button" : undefined}
            onClick={(e) => {
                e.stopPropagation();
                onNodeClick(node.nodeId);
            }}
            style={{
                position: 'absolute',
                left: `${left}px`,
                top: `${top}px`,
                width: `${width}px`,
                height: `${height}px`,
                border: `2px solid ${borderColor}`,
                borderRadius: typeof borderRadius === 'string' ? borderRadius : `${String(borderRadius)}px`,
                background: backgroundColor,
                opacity: bgColor !== 'transparent' && bgColor && !bgColor.startsWith('rgba') && !bgColor.startsWith('rgb') ? nodeOpacity : 1,
                cursor: 'pointer',
                zIndex: position?.zIndex ?? 0,
                transform: `rotate(${position?.rotation ?? 0}deg)`,
                padding: isTextNode ? '4px' : '0',
                overflow: textStyleRaw && 'overflow' in textStyleRaw && textStyleRaw.overflow === 'clip' ? 'hidden' : 
                         textStyleRaw && 'overflow' in textStyleRaw && textStyleRaw.overflow === 'ellipsis' ? 'hidden' : 'visible',
            }}
        >
            {/* Text content for text nodes */}
            {isTextNode && (
                <div
                    style={{
                        ...textStyles,
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: textStyleRaw && 'align' in textStyleRaw && textStyleRaw.align === 'center' ? 'center' : 
                                      textStyleRaw && 'align' in textStyleRaw && textStyleRaw.align === 'right' ? 'flex-end' : 'flex-start',
                        overflowWrap: 'break-word',
                        wordBreak: 'break-word',
                    }}
                >
                    <span style={{ 
                        textAlign: (textStyleRaw && 'align' in textStyleRaw && textStyleRaw.align && typeof textStyleRaw.align === 'string' ? textStyleRaw.align : 'left') as React.CSSProperties['textAlign'],
                        width: textStyleRaw && 'align' in textStyleRaw && (textStyleRaw.align === 'center' || textStyleRaw.align === 'right') ? '100%' : 'auto',
                    }}>
                        {textContent}
                    </span>
                </div>
            )}

            {/* Component name in bottom right */}
            <div
                style={{
                    position: 'absolute',
                    bottom: '4px',
                    right: '4px',
                    fontSize: '10px',
                    color: borderColor,
                    backgroundColor: 'rgba(255, 255, 255, 0.8)',
                    padding: '2px 4px',
                    borderRadius: '2px',
                    pointerEvents: 'none',
                }}
            >
                {node.nodeName}
            </div>

            {/* Render children recursively */}
            {children
                .sort((a, b) => {
                    const aPos = a.node.position;
                    const bPos = b.node.position;
                    const aZ = aPos?.zIndex ?? 0;
                    const bZ = bPos?.zIndex ?? 0;
                    return aZ - bZ;
                })
                .map((child) => (
                <DisplayNodeComponent
                    key={child.nodeId}
                    node={child}
                    parentWidth={width}
                    parentHeight={height}
                    allNodes={allNodes}
                    onNodeClick={onNodeClick}
                />
            ))}
        </div>
    );
}

export default function DisplayNodeflow() {
    const { state, editor } = useEditor();
    const [previewWidth, setPreviewWidth] = useState(1280);
    const [previewHeight, setPreviewHeight] = useState(720);
    const containerRef = useRef<HTMLDivElement>(null);
    const [containerSize, setContainerSize] = useState({ width: 1000, height: 800 });

    // Device presets
    const devicePresets = [
        { name: "Phone", icon: Smartphone, width: 390, height: 844 },
        { name: "Laptop", icon: Laptop, width: 1280, height: 720 },
        { name: "Desktop", icon: Monitor, width: 1920, height: 1080 }
    ];
    
    // Get the active tab node (the display root node)
    const activeNode = state.nodes[state.activeTab];
    
    // Measure container size and update on resize
    useEffect(() => {
        if (!containerRef.current) return;
        
        const updateSize = () => {
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setContainerSize({
                    width: rect.width,
                    height: rect.height
                });
            }
        };
        
        // Initial measurement
        updateSize();
        
        // Set up ResizeObserver to track container size changes
        const resizeObserver = new ResizeObserver(updateSize);
        resizeObserver.observe(containerRef.current);
        
        // Also listen to window resize as a fallback
        window.addEventListener('resize', updateSize);
        
        return () => {
            resizeObserver.disconnect();
            window.removeEventListener('resize', updateSize);
        };
    }, []);
    
    // Get child nodes from the display node - memoized (always call hooks before early return)
    const childNodes = useMemo(() => {
        if (!activeNode || !isDisplayNodeType(activeNode.nodeType)) {
            return [];
        }
        const displayNode = activeNode as WorkspaceNode<DisplayNodeType>;
        const childNodeIds = displayNode && "children" in displayNode.node ? displayNode.node.children : [];
        return childNodeIds
            .map((id: string) => state.nodes[id])
            .filter((node): node is WorkspaceNode<Exclude<DisplayNodeType, "display">> => 
                node !== undefined && isDisplayNodeType(node.nodeType) && node.nodeType !== "display"
            );
    }, [activeNode, state.nodes]);
    
    // Build hierarchy - find root nodes (nodes with undefined parent or parent not in display)
    const nodeMap = useMemo(() => {
        const map = new Map<string, WorkspaceNode<Exclude<DisplayNodeType, "display">>>();
        childNodes.forEach((node) => {
            map.set(node.nodeId, node);
        });
        return map;
    }, [childNodes]);

    const rootNodes = useMemo(() => {
        const roots = childNodes.filter((node) => {
            const position = node.node.position;
            return !position?.parent || !nodeMap.has(position.parent);
        });
        // Sort by z-index to ensure correct rendering order
        return roots.sort((a, b) => {
            const aPos = a.node.position;
            const bPos = b.node.position;
            const aZ = aPos?.zIndex ?? 0;
            const bZ = bPos?.zIndex ?? 0;
            return aZ - bZ;
        });
    }, [childNodes, nodeMap]);
    
    // Now check if we have a valid display node
    if (!activeNode || !isDisplayNodeType(activeNode.nodeType)) {
        return (
            <div className="flex items-center justify-center h-full w-full">
                <p className="text-gray-500">No display nodes found</p>
            </div>
        );
    }

    const handleNodeClick = (nodeId: string) => {
        editor.openNode(nodeId);
    };

    // Calculate scale to fit the preview box within available space with 40px padding on all sides
    const PADDING = 40;
    const controlsHeight = 40; // Approximate height of the controls div
    const availableWidth = containerSize.width - (PADDING * 2);
    const availableHeight = containerSize.height - (PADDING * 2) - controlsHeight;
    
    const scaleX = availableWidth / previewWidth;
    const scaleY = availableHeight / previewHeight;
    const scale = Math.min(scaleX, scaleY, 1); // Never scale up, only down

    return (
        <div 
            ref={containerRef}
            className="h-full w-full bg-gray-50 dark:bg-gray-900"
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: `${PADDING}px`,
                overflow: 'hidden'
            }}
        >
            {/* Preview controls - fixed position */}
            <div className="flex gap-4 items-center justify-center text-sm text-gray-600 dark:text-gray-400 mb-4">
                <label className="flex gap-2 items-center">
                    Width:
                    <input
                        type="number"
                        value={previewWidth}
                        onChange={(e) => setPreviewWidth(parseInt(e.target.value) || 1280)}
                        className="w-20 px-2 py-1 border rounded dark:bg-gray-800 dark:border-gray-700"
                    />
                    px
                </label>
                <label className="flex gap-2 items-center">
                    Height:
                    <input
                        type="number"
                        value={previewHeight}
                        onChange={(e) => setPreviewHeight(parseInt(e.target.value) || 720)}
                        className="w-20 px-2 py-1 border rounded dark:bg-gray-800 dark:border-gray-700"
                    />
                    px
                </label>
                <div className="flex gap-1 ml-2">
                    {devicePresets.map((preset) => (
                        <Button
                            key={preset.name}
                            variant="outline"
                            size="sm"
                            className="h-8 px-2 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
                            onClick={() => {
                                setPreviewWidth(preset.width);
                                setPreviewHeight(preset.height);
                            }}
                            title={`${preset.name} (${preset.width}x${preset.height})`}
                        >
                            <preset.icon className="w-4 h-4" />
                        </Button>
                    ))}
                </div>
            </div>

            {/* Scaled preview window container */}
            <div 
                style={{
                    transform: `scale(${scale})`,
                    transformOrigin: 'top center',
                    marginTop: 'auto',
                    marginBottom: 'auto',
                }}
            >
                {/* Resizable preview window */}
                <div
                    style={{
                        width: `${previewWidth}px`,
                        height: `${previewHeight}px`,
                        border: '2px dashed #6366f1',
                        position: 'relative',
                        backgroundColor: 'white',
                        overflow: 'hidden',
                    }}
                    className="dark:bg-gray-800"
                >
                    {rootNodes.length === 0 ? (
                        <div className="flex items-center justify-center h-full w-full text-gray-400">
                            No display components
                        </div>
                    ) : (
                        rootNodes.map((node) => (
                            <DisplayNodeComponent
                                key={node.nodeId}
                                node={node}
                                parentWidth={previewWidth}
                                parentHeight={previewHeight}
                                allNodes={childNodes}
                                onNodeClick={handleNodeClick}
                            />
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
