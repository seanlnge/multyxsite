import { useReactFlow } from "@xyflow/react";
import { useEditor } from "../../reducer/provider";
import { Button } from "@/components/ui/button";
import { 
    Circle, 
    Grid3X3, 
    Shuffle, 
    Layers,
    ZoomIn,
    ZoomOut,
    RotateCcw,
    ChevronLeft
} from 'lucide-react';  
import { useState } from "react";

// Custom control bar component
export function CustomControls() {
    const { state, editor } = useEditor();
    const { zoomIn, zoomOut, fitView } = useReactFlow();
    const [controlsOpen, setControlsOpen] = useState(false);
    
    const layoutModes = [
        { 
            mode: "hierarchical" as const, 
            icon: Layers, 
            label: "Hierarchical",
            description: "Organize nodes in layers"
        },
        { 
            mode: "circular" as const, 
            icon: Circle, 
            label: "Circular",
            description: "Arrange nodes in a circle"
        },
        { 
            mode: "grouped" as const, 
            icon: Grid3X3, 
            label: "Grouped",
            description: "Group by node type"
        },
        { 
            mode: "random" as const, 
            icon: Shuffle, 
            label: "Random",
            description: "Random positioning"
        },
    ];
    
    return (
        <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
            {/* Layout Mode Controls */}
            <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-lg p-1.5 shadow-lg">
                <div className={`flex flex-row justify-between items-center text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 ${controlsOpen ? "px-1" : "px-0"}`}>
                    {controlsOpen && <span className="font-header">Layout</span>}
                    <Button variant="ghost" size="icon" className="text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-6 p-0" onClick={() => setControlsOpen(!controlsOpen)}>
                        <ChevronLeft className={`w-3 h-3 ${controlsOpen ? "rotate-180" : ""}`} />
                    </Button>
                </div>
                <div className="flex flex-col justify-center items-center gap-0.5">
                    {layoutModes.map(({ mode, icon: Icon, label, description }) => (
                        <Button
                            key={mode}
                            variant={state.layoutMode === mode ? "default" : "ghost"}
                            className={`${controlsOpen ? "justify-start" : "justify-center"} text-xs h-6 px-1 w-full ${
                                state.layoutMode === mode 
                                    ? "bg-blue-500 text-white hover:bg-blue-600" 
                                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                            }`}
                            onClick={() => editor.setLayoutMode(mode)}
                            title={description}
                        >
                            <Icon className="w-3 h-3" />
                            {controlsOpen ? label : ""}
                        </Button>
                    ))}
                </div>
            </div>
            
            {/* Zoom Controls */}
            <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-lg p-1.5 shadow-lg">
                <div className="flex flex-col justify-center items-center gap-0.5">
                    <Button
                        variant="ghost"
                        size="sm"
                        className={`${controlsOpen ? "justify-start" : "justify-center"} text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-full p-0`}
                        onClick={() => zoomIn()}
                        title="Zoom In"
                    >
                        <ZoomIn className="w-3 h-3" />
                        {controlsOpen ? "Zoom In" : ""}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className={`${controlsOpen ? "justify-start" : "justify-center"} text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-full p-0`}
                        onClick={() => zoomOut()}
                        title="Zoom Out"
                    >
                        <ZoomOut className="w-3 h-3" />
                        {controlsOpen ? "Zoom Out" : ""}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className={`${controlsOpen ? "justify-start" : "justify-center"} text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-full p-0`}
                        onClick={() => fitView({ padding: 0.2, duration: 600 })}
                        title="Fit View"
                    >
                        <RotateCcw className="w-3 h-3" />
                        {controlsOpen ? "Fit View" : ""}
                    </Button>
                </div>
            </div>
        </div>
    );
}