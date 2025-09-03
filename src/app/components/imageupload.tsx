"use client";

import { useEffect, useState } from "react";
import { api } from "~/trpc/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Upload, Save, X } from "lucide-react";
import { useToast } from "./hooks/use-toast";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "./ui/dialog";

export default function ImageUpload({ gameId, isOpen, setIsOpen }: { gameId: number, isOpen: boolean, setIsOpen: (isOpen: boolean) => void }) {
    const [imageName, setImageName] = useState("");
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const { toast } = useToast();
    
    const { data: imageGetUrl } = api.game.getPresignedImageGetUrl.useQuery({ gameId: gameId });
    const { data: imagePutUrl } = api.game.getPresignedImagePutUrl.useQuery({ gameId: gameId });
    
    // Load existing image when component mounts
    useEffect(() => {
        if (!imageGetUrl) return;
        fetch(imageGetUrl)
            .then(res => res.blob())
            .then(blob => {
                const url = URL.createObjectURL(blob);
                setPreviewUrl(url);
            })
            .catch(() => {
                // Image doesn't exist yet, that's fine
            });
    }, [imageGetUrl]);

    // Handle file selection and preview
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setImageName(file.name);
        
        // Create preview URL for the selected file
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
    };

    // Save the image
    const handleSave = async () => {
        if (!imagePutUrl) {
            toast({
                title: "Error",
                description: "Unable to get upload URL",
                variant: "destructive"
            });
            return;
        }

        const file = document.getElementById("image-upload") as HTMLInputElement;
        if (!file?.files?.length) {
            toast({
                title: "No file selected",
                description: "Please select an image to upload",
                variant: "destructive"
            });
            return;
        }

        const image = file.files[0];
        try {
            const response = await fetch(imagePutUrl, { 
                method: "PUT", 
                body: image 
            });
            
            if (!response.ok) {
                throw new Error("Upload failed");
            }

            toast({
                title: "Success!",
                description: "Image uploaded successfully",
                className: "bg-green-300",
                duration: 3000
            });
            
            setIsOpen(false);
        } catch (error) {
            toast({
                title: "Upload failed",
                description: "There was an issue uploading your image",
                variant: "destructive"
            });
        }
    };

    // Cancel and reset
    const handleCancel = () => {
        setImageName("");
        setPreviewUrl(imageGetUrl ? previewUrl : null);
        setIsOpen(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Upload className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-m-white dark:bg-m-primary-blueshift border-slate-400 text-m-black dark:text-m-white">
                <DialogHeader>
                    <DialogTitle>Upload Game Image</DialogTitle>
                    <DialogDescription>
                        Choose an image to represent your game. This will be displayed to players.
                    </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                    {/* Image Preview */}
                    <div className="flex justify-center">
                        <div 
                            className="aspect-square w-full px-8 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50 dark:bg-slate-800 cursor-pointer transition-all duration-300"
                            style={{
                                backgroundImage: previewUrl ? `url("${previewUrl}")` : undefined,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                backgroundRepeat: 'no-repeat'
                            }}
                            onClick={() => document.getElementById('image-upload')?.click()}
                        >
                            {!previewUrl && (
                                <div className="text-center text-gray-500 dark:text-gray-400 hover:text-m-accent transition-all duration-300">
                                    <Upload className="h-8 w-8 mx-auto mb-2" />
                                    <p className="text-sm">No image selected</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* File Input */}
                    <div className="space-y-2">
                        <Input 
                            onChange={handleFileChange}
                            type="file" 
                            accept="image/*" 
                            id="image-upload" 
                            className="hidden"
                        />
                        {imageName && (
                            <p className="text-sm text-gray-600 text-center dark:text-gray-400 hover:text-m-accent transition-all duration-300">
                                Selected: {imageName}
                            </p>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button className="bg-m-black/10 dark:bg-m-white/10" onClick={handleCancel}>
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                    </Button>
                    <Button className="bg-m-black/20 dark:bg-m-white/20" onClick={handleSave}>
                        <Save className="h-4 w-4 mr-2" />
                        Save
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
