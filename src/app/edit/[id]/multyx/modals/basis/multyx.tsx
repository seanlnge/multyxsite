"use client";


export default function MultyxModal() {
    
    return (
        <div>
            <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <span className="text-2xl font-semibold">
                        Multyx
                    </span>
                    <span className="text-gray-500 font-medium capitalize">Multyx</span>
                </h1>
            </div>
            
            <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-lg">Parameters</div>
                </div>
            </div>
        </div>
    );
}