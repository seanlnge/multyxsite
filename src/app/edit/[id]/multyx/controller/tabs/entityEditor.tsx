"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { 
    Pencil, 
    Square, 
    Circle, 
    Type, 
    Eraser, 
    Upload, 
    Undo2, 
    Redo2, 
    Trash2, 
    Download,
    Minus,
    Plus,
    type LucideIcon
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Slider } from "~/app/components/ui/slider";
import { 
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "~/app/components/ui/tooltip";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";

type EntityNode = WorkspaceNode<"entity">;

type Tool = "pen" | "square" | "circle" | "text" | "eraser";

type Props = {
    entity: EntityNode;
    isOpen: boolean;
    onClose: () => void;
};

const CANVAS_SIZE = 256;
const DISPLAY_SIZE = 400;

export function EntityEditorDialog({ entity, isOpen, onClose }: Props) {
    const { state, editor } = useEditor();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const previewCanvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const [activeTool, setActiveTool] = useState<Tool>("pen");
    const [color, setColor] = useState("#000000");
    const [brushSize, setBrushSize] = useState(5);
    
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
    const [currentPos, setCurrentPos] = useState<{ x: number; y: number } | null>(null);
    
    const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null);
    const textInputRef = useRef<HTMLInputElement>(null);
    const [canvasMounted, setCanvasMounted] = useState(false);

    // History state
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);

    const loadHistoryIndex = useCallback((index: number) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx || !history[index]) return;

        const img = new Image();
        img.onload = () => {
            ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
            ctx.drawImage(img, 0, 0);
            setHistoryIndex(index);
        };
        img.src = history[index]!;
    }, [history]);

    const saveToHistory = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dataUrl = canvas.toDataURL();
        
        setHistory(prev => {
            const newHistory = prev.slice(0, historyIndex + 1);
            return [...newHistory, dataUrl];
        });
        setHistoryIndex(prev => prev + 1);
    }, [historyIndex]);

    const undo = useCallback(() => {
        if (historyIndex <= 0) return;
        loadHistoryIndex(historyIndex - 1);
    }, [historyIndex, loadHistoryIndex]);

    const redo = useCallback(() => {
        if (historyIndex >= history.length - 1) return;
        loadHistoryIndex(historyIndex + 1);
    }, [historyIndex, history.length, loadHistoryIndex]);

    // Initialize canvas and disable anti-aliasing
    useEffect(() => {
        if (!isOpen || !canvasRef.current) {
            if (!isOpen && canvasMounted) {
                setCanvasMounted(false);
                setHistory([]);
                setHistoryIndex(-1);
            }
            return;
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const imageRef = state.entityImageRefs[entity.id];
        
        const drawInitialImage = () => {
            if (!canvas) return;
            const innerCtx = canvas.getContext("2d");
            if (innerCtx) {
                innerCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
                
                if (imageRef) {
                    innerCtx.imageSmoothingEnabled = false;
                    innerCtx.drawImage(imageRef, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
                }
                
                // Initial history state
                const dataUrl = canvas.toDataURL();
                setHistory([dataUrl]);
                setHistoryIndex(0);
            }
        };

        if (imageRef) {
            if (imageRef.complete && imageRef.naturalWidth !== 0) {
                drawInitialImage();
            } else {
                imageRef.addEventListener("load", drawInitialImage);
                return () => imageRef.removeEventListener("load", drawInitialImage);
            }
        } else {
            ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
            const dataUrl = canvas.toDataURL();
            setHistory([dataUrl]);
            setHistoryIndex(0);
        }
    }, [isOpen, canvasMounted, entity.id, state.entityImageRefs]);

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
        const scaleX = CANVAS_SIZE / rect.width;
        const scaleY = CANVAS_SIZE / rect.height;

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
            ctx.strokeStyle = activeTool === "eraser" ? "rgba(0,0,0,1)" : color;
            ctx.lineWidth = brushSize;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
        }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const pos = getCanvasCoordinates(e);
        setCurrentPos(pos);

        if (!isDrawing) return;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        const previewCanvas = previewCanvasRef.current;
        const pCtx = previewCanvas?.getContext("2d");
        
        if (!canvas || !ctx || !previewCanvas || !pCtx) return;

        if (activeTool === "pen" || activeTool === "eraser") {
            ctx.globalCompositeOperation = activeTool === "eraser" ? "destination-out" : "source-over";
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            ctx.globalCompositeOperation = "source-over";
        } else if (activeTool === "square" || activeTool === "circle") {
            // Draw preview on separate canvas
            pCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
            pCtx.fillStyle = color;
            pCtx.globalAlpha = 0.5;
            
            if (startPos) {
                if (activeTool === "square") {
                    pCtx.fillRect(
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
                    pCtx.beginPath();
                    pCtx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
                    pCtx.fill();
                }
            }
        }
    };

    const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing || !startPos) return;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        const previewCanvas = previewCanvasRef.current;
        const pCtx = previewCanvas?.getContext("2d");
        
        if (!canvas || !ctx || !pCtx) return;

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

        pCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        setIsDrawing(false);
        setStartPos(null);
        setCurrentPos(null);
        saveToHistory();
    };

    const handleTextBlur = () => {
        if (!textInput || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        if (textInput.value.trim()) {
            ctx.fillStyle = color;
            ctx.font = `${Math.floor(brushSize * 3)}px Arial`;
            ctx.textBaseline = "top";
            ctx.fillText(textInput.value, textInput.x, textInput.y);
            saveToHistory();
        }

        setTextInput(null);
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        saveToHistory();
    };

    const downloadCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const link = document.createElement("a");
        link.download = `${entity.node.name || "entity"}.png`;
        link.href = canvas.toDataURL();
        link.click();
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
                    saveToHistory();
                }
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const handleSave = useCallback(async () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((b) => resolve(b), "image/png");
        });

        if (!blob) {
            console.error("Failed to create blob from canvas");
            return;
        }

        const img = new Image();
        img.onload = () => {
            editor.setEntityImageAndPending(entity.id, img, blob);
        };
        img.src = canvas.toDataURL();

        onClose();
    }, [entity.id, editor, onClose]);

    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen || textInput) return;

            // Tool shortcuts
            if (e.key.toLowerCase() === "b") setActiveTool("pen");
            if (e.key.toLowerCase() === "e") setActiveTool("eraser");
            if (e.key.toLowerCase() === "s") setActiveTool("square");
            if (e.key.toLowerCase() === "c") setActiveTool("circle");
            if (e.key.toLowerCase() === "t") setActiveTool("text");

            // Undo/Redo
            if ((e.ctrlKey || e.metaKey) && e.key === "z") {
                e.preventDefault();
                if (e.shiftKey) redo();
                else undo();
            }
            if ((e.ctrlKey || e.metaKey) && e.key === "y") {
                e.preventDefault();
                redo();
            }

            // Save shortcut
            if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                e.preventDefault();
                void handleSave();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, textInput, undo, redo, activeTool, handleSave]);

    const ToolButton = ({ 
        tool, 
        icon: Icon, 
        label,
        shortcut 
    }: { 
        tool: Tool; 
        icon: LucideIcon; 
        label: string;
        shortcut?: string;
    }) => (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    className={`w-10 h-10 flex items-center justify-center rounded-md border transition-all ${
                        activeTool === tool
                            ? "bg-m-accent text-m-black border-m-accent shadow-[0_0_15px_rgba(var(--m-accent-rgb),0.3)]"
                            : "border-slate-800 hover:border-slate-700 bg-slate-900/50 text-slate-400 hover:text-slate-200"
                    }`}
                    onClick={() => setActiveTool(tool)}
                >
                    <Icon className="w-5 h-5" />
                </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="bg-slate-900 text-slate-200 border-slate-800">
                <p>{label} {shortcut && <span className="text-slate-500 text-xs ml-2">({shortcut})</span>}</p>
            </TooltipContent>
        </Tooltip>
    );

    return (
        <TooltipProvider>
            <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
                <DialogContent className="max-w-[850px] bg-m-black text-m-white border-slate-800 p-0 overflow-hidden shadow-2xl">
                    <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-m-black/50 backdrop-blur-sm">
                        <DialogHeader>
                            <DialogTitle className="text-lg font-medium">
                                Editing <span className="text-m-accent">{entity.node.name}</span>
                            </DialogTitle>
                        </DialogHeader>
                    </div>

                    <div className="flex gap-0 h-[500px]">
                        {/* Left Toolbar */}
                        <div className="flex flex-col gap-6 w-16 shrink-0 border-r border-slate-800 bg-m-black/30 p-3">
                            <div className="flex flex-col gap-2">
                                <ToolButton tool="pen" icon={Pencil} label="Brush" shortcut="B" />
                                <ToolButton tool="eraser" icon={Eraser} label="Eraser" shortcut="E" />
                                <ToolButton tool="square" icon={Square} label="Square" shortcut="S" />
                                <ToolButton tool="circle" icon={Circle} label="Circle" shortcut="C" />
                                <ToolButton tool="text" icon={Type} label="Text" shortcut="T" />
                            </div>

                            <div className="h-px bg-slate-800 w-full" />

                            <div className="flex flex-col gap-3 items-center">
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="relative w-10 h-10 rounded-md border border-slate-800 overflow-hidden cursor-pointer hover:border-slate-600 transition-colors">
                                            <div 
                                                className="absolute inset-0" 
                                                style={{ backgroundColor: color }} 
                                            />
                                            <input
                                                type="color"
                                                value={color}
                                                onChange={(e) => setColor(e.target.value)}
                                                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                            />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent side="right" className="bg-slate-900 text-slate-200 border-slate-800">
                                        <p>Pick Color</p>
                                    </TooltipContent>
                                </Tooltip>
                                
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            className="w-10 h-10 flex items-center justify-center rounded-md border border-slate-800 bg-slate-900/50 hover:border-m-accent/50 text-slate-400 hover:text-m-accent transition-all"
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            <Upload className="w-5 h-5" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent side="right" className="bg-slate-900 text-slate-200 border-slate-800">
                                        <p>Upload Image</p>
                                    </TooltipContent>
                                </Tooltip>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                />
                            </div>
                        </div>

                        {/* Middle: Canvas */}
                        <div className="flex-1 bg-[#090909] flex items-center justify-center p-8 relative overflow-hidden">
                            {/* Grid background for canvas area backdrop */}
                            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                                style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 0)', backgroundSize: '20px 20px' }} 
                            />
                            
                            <div className="relative group shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                                <div 
                                    className="relative overflow-hidden cursor-crosshair"
                                    style={{ 
                                        width: DISPLAY_SIZE, 
                                        height: DISPLAY_SIZE,
                                        backgroundImage: `
                                            linear-gradient(45deg, #09090b 25%, transparent 25%), 
                                            linear-gradient(-45deg, #09090b 25%, transparent 25%), 
                                            linear-gradient(45deg, transparent 75%, #09090b 75%), 
                                            linear-gradient(-45deg, transparent 75%, #09090b 75%)
                                        `,
                                        backgroundSize: '20px 20px',
                                        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                                        backgroundColor: '#18181b'
                                    }}
                                >
                                    <canvas
                                        ref={(el) => {
                                            canvasRef.current = el;
                                            if (el && !canvasMounted) setCanvasMounted(true);
                                        }}
                                        width={CANVAS_SIZE}
                                        height={CANVAS_SIZE}
                                        className="absolute inset-0 z-0"
                                        style={{ width: DISPLAY_SIZE, height: DISPLAY_SIZE, imageRendering: "pixelated" }}
                                        onMouseDown={handleMouseDown}
                                        onMouseMove={handleMouseMove}
                                        onMouseUp={handleMouseUp}
                                        onMouseLeave={() => {
                                            setIsDrawing(false);
                                            setStartPos(null);
                                            setCurrentPos(null);
                                            const pCtx = previewCanvasRef.current?.getContext("2d");
                                            pCtx?.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
                                        }}
                                    />
                                    
                                    <canvas
                                        ref={previewCanvasRef}
                                        width={CANVAS_SIZE}
                                        height={CANVAS_SIZE}
                                        className="absolute inset-0 pointer-events-none z-10"
                                        style={{ width: DISPLAY_SIZE, height: DISPLAY_SIZE }}
                                    />

                                    {/* Brush Cursor Preview */}
                                    {!isDrawing && !textInput && currentPos && (
                                        <div 
                                            className="absolute pointer-events-none border border-white mix-blend-difference rounded-full z-20"
                                            style={{
                                                left: (currentPos.x / CANVAS_SIZE) * DISPLAY_SIZE - (brushSize * (DISPLAY_SIZE / CANVAS_SIZE)) / 2,
                                                top: (currentPos.y / CANVAS_SIZE) * DISPLAY_SIZE - (brushSize * (DISPLAY_SIZE / CANVAS_SIZE)) / 2,
                                                width: brushSize * (DISPLAY_SIZE / CANVAS_SIZE),
                                                height: brushSize * (DISPLAY_SIZE / CANVAS_SIZE),
                                            }}
                                        />
                                    )}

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
                                            className="absolute bg-transparent border-none text-white focus-visible:ring-0 p-0 leading-none h-auto z-30"
                                            style={{
                                                left: `${(textInput.x / CANVAS_SIZE) * DISPLAY_SIZE}px`,
                                                top: `${(textInput.y / CANVAS_SIZE) * DISPLAY_SIZE}px`,
                                                width: "200px",
                                                fontSize: `${Math.floor(brushSize * (DISPLAY_SIZE / CANVAS_SIZE) * 3)}px`,
                                                color: color,
                                                fontFamily: "Arial",
                                            }}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Sidebar: Settings & Actions */}
                        <div className="w-64 flex flex-col gap-8 border-l border-slate-800 bg-m-black/30 p-6 overflow-y-auto">
                            <div className="space-y-6">
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-4 block">Tool Settings</label>
                                    
                                    <div className="space-y-4 bg-slate-900/40 p-4 rounded-lg border border-slate-800/50">
                                        <div className="flex items-center justify-between text-xs text-slate-400">
                                            <span>Brush Size</span>
                                            <span className="text-m-accent font-mono bg-m-accent/10 px-2 py-0.5 rounded">{brushSize}px</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button 
                                                onClick={() => setBrushSize(Math.max(1, brushSize - 1))}
                                                className="p-1 hover:bg-slate-800 rounded transition-colors text-slate-500 hover:text-slate-300"
                                            >
                                                <Minus className="w-3 h-3" />
                                            </button>
                                            <Slider
                                                value={[brushSize]}
                                                onValueChange={(val) => setBrushSize(val[0] ?? 5)}
                                                min={1}
                                                max={50}
                                                step={1}
                                                className="flex-1"
                                            />
                                            <button 
                                                onClick={() => setBrushSize(Math.min(50, brushSize + 1))}
                                                className="p-1 hover:bg-slate-800 rounded transition-colors text-slate-500 hover:text-slate-300"
                                            >
                                                <Plus className="w-3 h-3" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 mt-auto">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">Actions</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="bg-slate-900/50 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-20"
                                        onClick={undo}
                                        disabled={historyIndex <= 0}
                                    >
                                        <Undo2 className="w-3.5 h-3.5 mr-2" /> Undo
                                    </Button>
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="bg-slate-900/50 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-20"
                                        onClick={redo}
                                        disabled={historyIndex >= history.length - 1}
                                    >
                                        <Redo2 className="w-3.5 h-3.5 mr-2" /> Redo
                                    </Button>
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="bg-slate-900/50 border border-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-950/20 hover:border-red-900/50"
                                        onClick={clearCanvas}
                                    >
                                        <Trash2 className="w-3.5 h-3.5 mr-2" /> Clear
                                    </Button>
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="bg-slate-900/50 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                                        onClick={downloadCanvas}
                                    >
                                        <Download className="w-3.5 h-3.5 mr-2" /> Export
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-slate-800 flex justify-end gap-3 bg-m-black/50 backdrop-blur-sm">
                        <Button variant="ghost" onClick={onClose} className="text-slate-500 hover:text-slate-300 hover:bg-transparent">
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleSave} 
                            className="bg-m-accent text-m-black hover:bg-m-accent/90 px-10 font-bold shadow-[0_0_20px_rgba(var(--m-accent-rgb),0.2)]" 
                        >
                            Save Changes
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </TooltipProvider>
    );
}
