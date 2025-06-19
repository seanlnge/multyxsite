"use client";

import { useState, useReducer } from "react";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";

import { Card, CardContent, CardHeader } from "~/app/components/ui/card";
import { Input } from "~/app/components/ui/input";
import { Button } from "~/app/components/ui/button";
import { useToast } from "@/components/hooks/use-toast";
import { ArrowLeftIcon, ArrowRightIcon, Loader2 } from "lucide-react";
import { ToastAction } from "~/app/components/ui/toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Separator } from "~/app/components/ui/separator";
import { Template } from "~/lib/templates";
import { Textarea } from "~/app/components/ui/textarea";

// Define the state type
interface GameState {
    name: string;
    tagline: string;
    description: string;
    ideChoice: 'traditional' | 'multyx' | null;
    template: string;
    githubUsername: string;
    githubRepo: string;
    githubClientPath: string;
    githubServerPath: string;
    githubBranch: string;
}

// Define action types
type GameAction = 
    | { type: 'SET_NAME'; payload: string }
    | { type: 'SET_TAGLINE'; payload: string }
    | { type: 'SET_DESCRIPTION'; payload: string }
    | { type: 'SET_IDE_CHOICE'; payload: 'traditional' | 'multyx' }
    | { type: 'SET_TEMPLATE'; payload: string }
    | { type: 'SET_GITHUB_USERNAME'; payload: string }
    | { type: 'SET_GITHUB_REPO'; payload: string }
    | { type: 'SET_GITHUB_CLIENT_PATH'; payload: string }
    | { type: 'SET_GITHUB_SERVER_PATH'; payload: string }
    | { type: 'SET_GITHUB_BRANCH'; payload: string };

// Initial state
const initialState: GameState = {
    name: "",
    tagline: "",
    description: "",
    ideChoice: null,
    template: "basic",
    githubUsername: "",
    githubRepo: "",
    githubClientPath: "",
    githubServerPath: "",
    githubBranch: "main"
};

// Reducer function
function gameReducer(state: GameState, action: GameAction): GameState {
    switch (action.type) {
        case 'SET_NAME':
            return { ...state, name: action.payload };
        case 'SET_TAGLINE':
            return { ...state, tagline: action.payload };
        case 'SET_DESCRIPTION':
            return { ...state, description: action.payload };
        case 'SET_IDE_CHOICE':
            return { ...state, ideChoice: action.payload };
        case 'SET_TEMPLATE':
            return { ...state, template: action.payload };
        case 'SET_GITHUB_USERNAME':
            return { ...state, githubUsername: action.payload };
        case 'SET_GITHUB_REPO':
            return { ...state, githubRepo: action.payload };
        case 'SET_GITHUB_CLIENT_PATH':
            return { ...state, githubClientPath: action.payload };
        case 'SET_GITHUB_SERVER_PATH':
            return { ...state, githubServerPath: action.payload };
        case 'SET_GITHUB_BRANCH':
            return { ...state, githubBranch: action.payload };
        default:
            return state;
    }
}

// Step 1: Basic Information
function BasicInfoStep({ state, dispatch }: { state: GameState; dispatch: React.Dispatch<GameAction> }) {
    return (
        <CardContent className="flex flex-col gap-6">
            <div>
                <p>What should we call your game?</p>
                <Input
                    type="text"
                    name="gamename"
                    placeholder="Game Name"
                    value={state.name}
                    maxLength={256}
                    onChange={e => dispatch({ type: 'SET_NAME', payload: e.target.value })}
                />
            </div>

            <div>
                <p>What's your game's tagline?</p>
                <Input
                    type="text"
                    name="tagline"
                    placeholder="A short, catchy description"
                    value={state.tagline}
                    maxLength={256}
                    onChange={e => dispatch({ type: 'SET_TAGLINE', payload: e.target.value })}
                />
            </div>

            <div>
                <p>What does your game do?</p>
                <Textarea
                    name="gamedesc"
                    placeholder="Full description of your game"
                    value={state.description}
                    maxLength={4096}
                    onChange={e => dispatch({ type: 'SET_DESCRIPTION', payload: e.target.value })}
                    className="resize-none h-24"
                />
            </div>
        </CardContent>
    );
}

// Step 2: Choose Your IDE
function ChooseIDEStep({ state, dispatch }: { state: GameState; dispatch: React.Dispatch<GameAction> }) {
    return (
        <CardContent className="flex flex-col gap-6">
            <div>
                <h2 className="text-md font-medium text-gray-600">Which editor would you like to build with?</h2>    
                <div className="grid grid-cols-2 gap-4">
                    {/* Traditional IDE Option */}
                    <div 
                        className={`p-6 my-2 rounded-lg border-2 cursor-pointer transition-all flex flex-col h-full ${
                            state.ideChoice === 'traditional' 
                                ? 'border-blue-500 bg-gradient-to-r from-blue-500/20 to-cyan-500/20' 
                                : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => dispatch({ type: 'SET_IDE_CHOICE', payload: 'traditional' })}
                    >
                        <h3 className="font-semibold mb-3">Traditional</h3>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li>• Code by hand</li>
                            <li>• Fully customizable</li>
                            <li>• Pull from GitHub</li>
                        </ul>
                        <div className="mt-auto pt-3 border-t border-gray-200">
                            <a href="https://multyx.com/docs/getting-started/traditional-ide" target="_blank" rel="noopener noreferrer">
                                <p className="text-sm text-blue-500 underline">
                                    Learn more
                                </p>
                            </a>
                        </div>
                    </div>

                    {/* Multyx IDE Option */}
                    <div 
                        className={`p-6 my-2 rounded-lg border-2 cursor-pointer transition-all flex flex-col h-full ${
                            state.ideChoice === 'multyx' 
                                ? 'border-blue-500 bg-gradient-to-r from-blue-500/20 to-cyan-500/20' 
                                : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => dispatch({ type: 'SET_IDE_CHOICE', payload: 'multyx' })}
                    >
                        <h3 className="font-bold mb-3">Multyx IDE</h3>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li>• Visualize your code</li>
                            <li>• Event-based architecture</li>
                            <li>• Use Multyx plugins</li>
                        </ul>
                        <div className="mt-auto pt-3 border-t border-gray-200">
                            <a href="https://multyx.com/docs/getting-started/multyx-ide" target="_blank" rel="noopener noreferrer">
                                <p className="text-sm text-blue-500 underline">
                                    Learn more
                                </p>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </CardContent>
    );
}

// Step 3: Traditional IDE Configuration
function TraditionalIDEStep({ state, dispatch }: { state: GameState; dispatch: React.Dispatch<GameAction> }) {
    return (
        <CardContent className="flex flex-col gap-6">
            <div>
                <h2 className="text-md font-medium text-gray-600 mb-4">Configure your traditional development setup</h2>
                
                <div className="space-y-6">
                    <div>
                        <p className="mb-2">What template would you like to use?</p>
                        <Select onValueChange={(value) => dispatch({ type: 'SET_TEMPLATE', payload: value })}>
                            <SelectTrigger defaultValue="basic">
                                <SelectValue placeholder="Basic" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="basic">Basic</SelectItem>
                                <SelectItem value="shooter">Shooter</SelectItem>
                                <SelectItem value="blackjack">Blackjack</SelectItem>
                                <Separator />
                                <SelectItem value="github">Import from GitHub</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {state.template === 'github' && (
                        <div className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                            <h3 className="font-medium text-gray-700">GitHub Repository Details</h3>
                            
                            <div>
                                <p className="mb-2">GitHub Username</p>
                                <Input
                                    placeholder="username" 
                                    value={state.githubUsername}
                                    onChange={(e) => dispatch({ type: 'SET_GITHUB_USERNAME', payload: e.target.value })}
                                />
                            </div>

                            <div>
                                <p className="mb-2">Repository Name</p>
                                <Input
                                    placeholder="repository-name" 
                                    value={state.githubRepo}
                                    onChange={(e) => dispatch({ type: 'SET_GITHUB_REPO', payload: e.target.value })}
                                />
                            </div>

                            <div>
                                <p className="mb-2">Server Code Folder Path (optional)</p>
                                <Input
                                    placeholder="path/to/server/folder" 
                                    value={state.githubServerPath}
                                    onChange={(e) => dispatch({ type: 'SET_GITHUB_SERVER_PATH', payload: e.target.value })}
                                />
                            </div>

                            <div>
                                <p className="mb-2">Client Code Folder Path (optional)</p>
                                <Input
                                    placeholder="path/to/client/folder" 
                                    value={state.githubClientPath}
                                    onChange={(e) => dispatch({ type: 'SET_GITHUB_CLIENT_PATH', payload: e.target.value })}
                                />
                            </div>

                            <div>
                                <p className="mb-2">GitHub Branch (optional)</p>
                                <Input
                                    placeholder="main"
                                    value={state.githubBranch}
                                    onChange={(e) => dispatch({ type: 'SET_GITHUB_BRANCH', payload: e.target.value })}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </CardContent>
    );
}

// Step 4: Multyx IDE Configuration
function MultyxIDEStep({ state, dispatch }: { state: GameState; dispatch: React.Dispatch<GameAction> }) {
    return (
        <CardContent className="flex flex-col gap-6">
            <div>
                <h2 className="text-md font-medium text-gray-600 mb-4">Configure your Multyx IDE setup</h2>
                
                <div className="space-y-6">
                    <div>
                        <p className="mb-2">What template would you like to use?</p>
                        <Select onValueChange={(value) => dispatch({ type: 'SET_TEMPLATE', payload: value })}>
                            <SelectTrigger defaultValue="basic">
                                <SelectValue placeholder="Basic" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="basic">Basic</SelectItem>
                                <SelectItem value="shooter">Shooter</SelectItem>
                                <SelectItem value="blackjack">Blackjack</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
        </CardContent>
    );
}

export default function() {
    const router = useRouter();
    const { toast } = useToast();
    const [state, dispatch] = useReducer(gameReducer, initialState);
    const [currentStep, setCurrentStep] = useState(1);
    const [loadingStatus, setLoadingStatus] = useState("");

    const { mutate: createGameMultyx } = api.game.createMultyx.useMutation({
        onMutate: () => setLoadingStatus("Creating your game..."),

        onSuccess: (response) => {
            const id = response?.id;

            setLoadingStatus("Complete! Sending you to the workspace...");
            router.push("/edit/" + id);
        },

        onError: (response) => {
            setLoadingStatus("");

            return toast({
                title: "Uh oh!",
                description: response?.message ?? "Unknown error occured, please try again",
                variant: "destructive",
                duration: 3000
            });
        }
    });

    const { mutate: createGameTraditional } = api.game.createTraditional.useMutation({
        onMutate: () => setLoadingStatus("Creating your game..."),

        onSuccess: (response) => {
            const id = response?.id;

            setLoadingStatus("Complete! Sending you to the workspace...");
            router.push("/edit/" + id);
        },

        onError: (response) => {
            setLoadingStatus("");

            return toast({
                title: "Uh oh!",
                description: response?.message ?? "Unknown error occured, please try again",
                variant: "destructive",
                duration: 3000
            });
        }
    });

    const nextStep = () => {
        if (currentStep === 1) {
            if (!state.name.trim()) {
                toast({
                    title: "Uh oh!",
                    description: "Your game must have a name",
                    variant: "destructive",
                    duration: 5000
                });
                return;
            }
            setCurrentStep(2);
        } else if (currentStep === 2) {
            if (!state.ideChoice) {
                toast({
                    title: "Uh oh!",
                    description: "Please choose an IDE option",
                    variant: "destructive",
                    duration: 5000
                });
                return;
            }
            setCurrentStep(3);
        } else if (currentStep === 3) {
            // Validate Traditional IDE step
            if (state.ideChoice === 'traditional') {
                if (!state.template) {
                    toast({
                        title: "Uh oh!",
                        description: "Please select a template",
                        variant: "destructive",
                        duration: 5000
                    });
                    return;
                }
                
                // Validate GitHub information if GitHub template is selected
                if (state.template === 'github') {
                    if (!state.githubUsername.trim() || !state.githubRepo.trim()) {
                        toast({
                            title: "Invalid GitHub Information",
                            description: "Please provide GitHub username and repository name",
                            variant: "destructive",
                            duration: 5000
                        });
                        return;
                    }
                }
            }
            
            // Validate Multyx IDE step
            if (state.ideChoice === 'multyx') {
                if (!state.template) {
                    toast({
                        title: "Uh oh!",
                        description: "Please select a template",
                        variant: "destructive",
                        duration: 5000
                    });
                    return;
                }
            }
            
            // Handle final step and create game
            if(state.ideChoice === 'multyx') return createGameMultyx({
                name: state.name,
                tagline: state.tagline,
                description: state.description,
                template: state.template as Template
            });

            const body: Parameters<typeof createGameTraditional>[0] = {
                name: state.name,
                tagline: state.tagline,
                description: state.description,
                template: state.template as Template
            }

            if(state.template === 'github') {
                body.githubRepo = {
                    repo: state.githubRepo,
                    githubUsername: state.githubUsername,
                    clientPath: state.githubClientPath,
                    serverPath: state.githubServerPath,
                    githubBranch: state.githubBranch
                }
            }
            return createGameTraditional(body);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const renderCurrentStep = () => {
        switch (currentStep) {
            case 1:
                return <BasicInfoStep state={state} dispatch={dispatch} />;
            case 2:
                return <ChooseIDEStep state={state} dispatch={dispatch} />;
            case 3:
                return state.ideChoice === 'traditional' 
                    ? <TraditionalIDEStep state={state} dispatch={dispatch} />
                    : <MultyxIDEStep state={state} dispatch={dispatch} />;
            default:
                return <BasicInfoStep state={state} dispatch={dispatch} />;
        }
    };

    const getStepTitle = () => {
        switch (currentStep) {
            case 1:
                return "Basic Information";
            case 2:
                return "Choose Your IDE";
            case 3:
                return state.ideChoice === 'traditional' ? "Traditional IDE Setup" : "Multyx IDE Setup";
            default:
                return "New Game";
        }
    };

    return (
        <main className="flex justify-center items-center py-16 min-h-[calc(100vh-72px)] bg-[url(/gradient_purple.png)] bg-cover bg-center bg-fixed">
            <Card className="w-full max-w-xl p-6">
                <CardHeader>
                    <h1 className="text-xl font-bold">{getStepTitle()}</h1>
                    <div className="w-full h-1 bg-gray-200 rounded-full mt-2">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" style={{ width: `${(currentStep / 3) * 100 - 17}%` }}></div>
                    </div>
                </CardHeader>
                
                {renderCurrentStep()}
                
                <div className="flex flex-row justify-between items-center gap-4 mt-4">
                    <div className="flex flex-row justify-start items-center gap-4">
                        {currentStep > 1 && (
                            <Button variant="outline" onClick={prevStep}>
                                <ArrowLeftIcon className="w-4 h-4" />
                                Back
                            </Button>
                        )}
                    </div>
                    <div className="flex flex-row justify-end items-center gap-4">
                        <Button onClick={nextStep} disabled={loadingStatus != "" || (currentStep == 1 && state.name.trim() == "") || (currentStep == 2 && state.ideChoice == null)}>
                            {loadingStatus != "" && <Loader2 className="animate-spin" />}
                            {currentStep === 3 ? "Create Game" : "Next"}
                        </Button>
                    </div>
                </div>
                {loadingStatus && <p className="mt-2 text-center">{loadingStatus}</p>}
            </Card>
        </main>
    );
}