"use client";

import { useEditor } from "../../reducer/provider";
import { isDisplayNodeType } from "../../utils";
import { getNodeHexColor } from "../../nodes/nodeInfo";
import type { WorkspaceNode, DisplayNodeType } from "../../reducer/types";
import { useState, useMemo } from "react";

// Helper to parse position string (e.g., "50px" or "25%") or legacy numeric value
function parsePositionValue(value: string | number): { number: number; unit: 'px' | '%' } {
    // Handle legacy numeric values
    if (typeof value === 'number') {
        return { number: value, unit: 'px' };
    }
    
    const match = value.match(/^(\d+(?:\.\d+)?)(px|%)$/);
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
    const position = node.node.position as any;
    const style = node.node.style as any;
    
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
    const borderRadius = style.border?.radius || 0;

    // Find direct children of this node
    const children = allNodes.filter((n) => {
        const nPos = n.node.position as any;
        return nPos.parent === node.nodeId;
    });

    return (
        <div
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
                borderRadius: borderRadius > 0 ? `${borderRadius}px` : '0',
                background: 'transparent',
                cursor: 'pointer',
                zIndex: position.zIndex || 0,
                transform: `rotate(${position.rotation || 0}deg)`,
            }}
        >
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
            {children.map((child) => (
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
    const [previewWidth, setPreviewWidth] = useState(1920);
    const [previewHeight, setPreviewHeight] = useState(1080);
    
    // Get the active tab node (the display root node)
    const activeNode = state.nodes[state.activeTab];
    
    if (!activeNode || !isDisplayNodeType(activeNode.nodeType)) {
        return (
            <div className="flex items-center justify-center h-full w-full">
                <p className="text-gray-500">No display nodes found</p>
            </div>
        );
    }
    
    // Get child nodes from the display node
    const childNodeIds = (activeNode.node as any).children || [];
    const childNodes = childNodeIds
        .map((id: string) => state.nodes[id])
        .filter((node: any) => node !== undefined) as WorkspaceNode<Exclude<DisplayNodeType, "display">>[];
    
    // Build hierarchy - find root nodes (nodes with undefined parent or parent not in display)
    const nodeMap = useMemo(() => {
        const map = new Map<string, WorkspaceNode<Exclude<DisplayNodeType, "display">>>();
        childNodes.forEach((node) => {
            map.set(node.nodeId, node);
        });
        return map;
    }, [childNodes]);

    const rootNodes = useMemo(() => {
        return childNodes.filter((node) => {
            const position = node.node.position as any;
            return !position.parent || !nodeMap.has(position.parent);
        });
    }, [childNodes, nodeMap]);

    const handleNodeClick = (nodeId: string) => {
        editor.openNode(nodeId);
    };

    // Calculate scale to fit the preview box within available space
    // Available space is viewport minus right panel (350px) and padding (40px on each side = 80px)
    const availableWidth = typeof window !== 'undefined' ? window.innerWidth - 350 - 80 : 1000;
    const availableHeight = typeof window !== 'undefined' ? window.innerHeight - 80 : 800;
    
    const scaleX = availableWidth / previewWidth;
    const scaleY = availableHeight / previewHeight;
    const scale = Math.min(scaleX, scaleY, 1); // Never scale up, only down

    return (
        <div className="flex items-center justify-center h-full w-full p-10 bg-gray-50 dark:bg-gray-900">
            <div className="flex flex-col gap-4 items-center">
                {/* Preview controls */}
                <div className="flex gap-4 items-center justify-center text-sm text-gray-600 dark:text-gray-400">
                    <label className="flex gap-2 items-center">
                        Width:
                        <input
                            type="number"
                            value={previewWidth}
                            onChange={(e) => setPreviewWidth(parseInt(e.target.value) || 1920)}
                            className="w-20 px-2 py-1 border rounded dark:bg-gray-800 dark:border-gray-700"
                        />
                        px
                    </label>
                    <label className="flex gap-2 items-center">
                        Height:
                        <input
                            type="number"
                            value={previewHeight}
                            onChange={(e) => setPreviewHeight(parseInt(e.target.value) || 1080)}
                            className="w-20 px-2 py-1 border rounded dark:bg-gray-800 dark:border-gray-700"
                        />
                        px
                    </label>
                </div>

                {/* Scaled preview window container */}
                <div 
                    style={{
                        transform: `scale(${scale})`,
                        transformOrigin: 'top center',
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
        </div>
    );
}
