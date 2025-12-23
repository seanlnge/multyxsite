"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, Square, Circle, Type, Eraser, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "~/app/components/ui/dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";

type TemplateNode = WorkspaceNode<"template">;

type Tool = "color" | "pen" | "square" | "circle" | "text" | "eraser";

type Props = {
    template: TemplateNode;
    isOpen: boolean;
    onClose: () => void;
};

const CANVAS_SIZE = 256;

export function TemplateEditorDialog({ template, isOpen, onClose }: Props) {
    const { state, editor } = useEditor();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [activeTool, setActiveTool] = useState<Tool>("pen");
    const [color, setColor] = useState("#000000");
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
    const [currentPos, setCurrentPos] = useState<{ x: number; y: number } | null>(null);
    const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null);
    const textInputRef = useRef<HTMLInputElement>(null);
    const [canvasMounted, setCanvasMounted] = useState(false);

    // Initialize canvas and disable anti-aliasing
    useEffect(() => {
        if (!isOpen || !canvasRef.current) {
            if (!isOpen && canvasMounted) setCanvasMounted(false);
            return;
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const imageRef = state.templateImageRefs[template.id];
        
        const drawImage = () => {
            if (!canvas) return;
            const innerCtx = canvas.getContext("2d");
            if (innerCtx) {
                // Clear canvas first
                innerCtx.fillStyle = "white";
                innerCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
                
                if (imageRef) {
                    innerCtx.imageSmoothingEnabled = false;
                    innerCtx.drawImage(imageRef, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
                }
            }
        };

        if (imageRef) {
            if (imageRef.complete && imageRef.naturalWidth !== 0) {
                drawImage();
            } else {
                imageRef.addEventListener("load", drawImage);
                return () => imageRef.removeEventListener("load", drawImage);
            }
        } else {
            // If no image, just clear to white
            ctx.fillStyle = "white";
            console.log("CLEAR");
            ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        }
    }, [isOpen, canvasMounted, template.id, state.templateImageRefs]);

    // Focus text input when it appears
    useEffect(() => {
        if (textInput && textInputRef.current) {
            textInputRef.current.focus();
        }
    }, [textInput]);

    const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        // Use integer dimensions to avoid anti-aliasing from fractional offsets
        const scaleX = CANVAS_SIZE / Math.floor(rect.width);
        const scaleY = CANVAS_SIZE / Math.floor(rect.height);

        return {
            x: Math.floor((e.clientX - rect.left) * scaleX),
            y: Math.floor((e.clientY - rect.top) * scaleY),
        };
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        const pos = getCanvasCoordinates(e);

        if (activeTool === "text") {
            setTextInput({ x: pos.x, y: pos.y, value: "" });
            return;
        }

        setIsDrawing(true);
        setStartPos(pos);
        setCurrentPos(pos);

        if (activeTool === "pen" || activeTool === "eraser") {
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
        }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        const pos = getCanvasCoordinates(e);
        setCurrentPos(pos);

        if (activeTool === "pen") {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        } else if (activeTool === "eraser") {
            ctx.strokeStyle = "white";
            ctx.lineWidth = 10;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        }
    };

    const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing || !startPos) return;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        const pos = getCanvasCoordinates(e);

        if (activeTool === "square") {
            ctx.fillStyle = color;
            ctx.fillRect(
                Math.min(startPos.x, pos.x),
                Math.min(startPos.y, pos.y),
                Math.abs(pos.x - startPos.x),
                Math.abs(pos.y - startPos.y)
            );
        } else if (activeTool === "circle") {
            const centerX = (startPos.x + pos.x) / 2;
            const centerY = (startPos.y + pos.y) / 2;
            const radius = Math.sqrt(
                Math.pow(pos.x - startPos.x, 2) + Math.pow(pos.y - startPos.y, 2)
            ) / 2;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            ctx.fill();
        }

        setIsDrawing(false);
        setStartPos(null);
        setCurrentPos(null);
    };

    const handleTextBlur = () => {
        if (!textInput || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        if (textInput.value.trim()) {
            ctx.fillStyle = color;
            ctx.font = "16px Arial";
            ctx.fillText(textInput.value, textInput.x, textInput.y);
        }

        setTextInput(null);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !canvasRef.current) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const ctx = canvasRef.current?.getContext("2d");
                if (ctx) {
                    ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
                }
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const handleSave = async () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Convert canvas to blob for later upload
        const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((b) => resolve(b), "image/png");
        });

        if (!blob) {
            console.error("Failed to create blob from canvas");
            return;
        }

        // Update local ref immediately for UI feedback and store in pending for workspace save
        // We do this in one action to avoid race conditions
        const img = new Image();
        img.onload = () => {
            editor.setTemplateImageAndPending(template.id, img, blob);
        };
        img.src = canvas.toDataURL();

        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-4xl dark:bg-m-black dark:text-m-white">
                <DialogHeader>
                    <DialogTitle>
                        Editing <span className="text-m-accent">{template.node.name}</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="flex gap-4">
                    {/* Left side: Tools */}
                    <div className="flex flex-col justify-between gap-3 w-16">
                        {/* Color picker */}
                        <button
                            className={`w-12 h-12 rounded-sm border-2 transition-colors ${
                                activeTool === "color"
                                    ? "border-m-accent"
                                    : "border-slate-300 dark:border-slate-700"
                            }`}
                            onClick={() => setActiveTool("color")}
                            title="Color"
                        >
                            <input
                                type="color"
                                value={color}
                                onChange={(e) => setColor(e.target.value)}
                                className="w-full h-full cursor-pointer"
                            />
                        </button>

                        {/* Pen tool */}
                        <button
                            className={`w-12 h-12 flex items-center justify-center rounded-sm border-2 transition-colors ${
                                activeTool === "pen"
                                    ? "border-m-accent bg-m-accent/10"
                                    : "border-slate-300 dark:border-slate-700 hover:border-m-accent/50"
                            }`}
                            onClick={() => setActiveTool("pen")}
                            title="Pen"
                        >
                            <Pencil className="w-5 h-5" />
                        </button>

                        {/* Square tool */}
                        <button
                            className={`w-12 h-12 flex items-center justify-center rounded-sm border-2 transition-colors ${
                                activeTool === "square"
                                    ? "border-m-accent bg-m-accent/10"
                                    : "border-slate-300 dark:border-slate-700 hover:border-m-accent/50"
                            }`}
                            onClick={() => setActiveTool("square")}
                            title="Square"
                        >
                            <Square className="w-5 h-5" />
                        </button>

                        {/* Circle tool */}
                        <button
                            className={`w-12 h-12 flex items-center justify-center rounded-sm border-2 transition-colors ${
                                activeTool === "circle"
                                    ? "border-m-accent bg-m-accent/10"
                                    : "border-slate-300 dark:border-slate-700 hover:border-m-accent/50"
                            }`}
                            onClick={() => setActiveTool("circle")}
                            title="Circle"
                        >
                            <Circle className="w-5 h-5" />
                        </button>

                        {/* Text tool */}
                        <button
                            className={`w-12 h-12 flex items-center justify-center rounded-sm border-2 transition-colors ${
                                activeTool === "text"
                                    ? "border-m-accent bg-m-accent/10"
                                    : "border-slate-300 dark:border-slate-700 hover:border-m-accent/50"
                            }`}
                            onClick={() => setActiveTool("text")}
                            title="Text"
                        >
                            <Type className="w-5 h-5" />
                        </button>

                        {/* Eraser tool */}
                        <button
                            className={`w-12 h-12 flex items-center justify-center rounded-sm border-2 transition-colors ${
                                activeTool === "eraser"
                                    ? "border-m-accent bg-m-accent/10"
                                    : "border-slate-300 dark:border-slate-700 hover:border-m-accent/50"
                            }`}
                            onClick={() => setActiveTool("eraser")}
                            title="Eraser"
                        >
                            <Eraser className="w-5 h-5" />
                        </button>

                        {/* Upload tool */}
                        <button
                            className="w-12 h-12 flex items-center justify-center rounded-sm border-2 border-slate-300 dark:border-slate-700 hover:border-m-accent/50 transition-colors"
                            onClick={() => fileInputRef.current?.click()}
                            title="Upload Image"
                        >
                            <Upload className="w-5 h-5" />
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleFileUpload}
                        />
                    </div>

                    {/* Right side: Canvas */}
                    <div className="relative">
                        <div className="p-2 rounded-sm bg-white border-2 border-slate-300 dark:border-slate-700">
                            <canvas
                                ref={(el) => {
                                    canvasRef.current = el;
                                    if (el && !canvasMounted) setCanvasMounted(true);
                                }}
                                width={CANVAS_SIZE}
                                height={CANVAS_SIZE}
                                className="cursor-crosshair"
                                style={{ width: "400px", height: "400px" }}
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={() => {
                                    setIsDrawing(false);
                                    setStartPos(null);
                                    setCurrentPos(null);
                                }}
                            />

                            {/* Shape Preview Layer */}
                            {isDrawing && startPos && currentPos && (activeTool === "square" || activeTool === "circle") && (
                                <div 
                                    className="absolute pointer-events-none border-2 border-dotted border-slate-400"
                                    style={{
                                        left: `${Math.min(startPos.x, currentPos.x) * (400 / CANVAS_SIZE) + 8}px`,
                                        top: `${Math.min(startPos.y, currentPos.y) * (400 / CANVAS_SIZE) + 8}px`,
                                        width: `${Math.abs(startPos.x - currentPos.x) * (400 / CANVAS_SIZE)}px`,
                                        height: `${Math.abs(startPos.y - currentPos.y) * (400 / CANVAS_SIZE)}px`,
                                        borderRadius: activeTool === "circle" ? "50%" : "0"
                                    }}
                                />
                            )}
                        </div>

                        {/* Text input overlay */}
                        {textInput && (
                            <Input
                                ref={textInputRef}
                                value={textInput.value}
                                onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
                                onBlur={handleTextBlur}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleTextBlur();
                                    }
                                }}
                                className="absolute bg-transparent border-none text-black"
                                style={{
                                    left: `${(textInput.x / CANVAS_SIZE) * 400 + 8}px`,
                                    top: `${(textInput.y / CANVAS_SIZE) * 400 + 8}px`,
                                    width: "200px",
                                }}
                            />
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button 
                        onClick={handleSave} 
                        className="bg-green-600 hover:bg-green-700" 
                    >
                        Save
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
