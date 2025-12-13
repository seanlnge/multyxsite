"use client";

import { useState, useReducer, useEffect } from "react";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";

import { Card, CardContent, CardHeader } from "~/app/components/ui/card";
import { Input } from "~/app/components/ui/input";
import { Button } from "~/app/components/ui/button";
import { useToast } from "@/components/hooks/use-toast";
import { ArrowLeftIcon, Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import type { Template } from "~/server/workspace/templates";
import { Textarea } from "~/app/components/ui/textarea";

// Define the state type
interface GameState {
    name: string;
    tagline: string;
    description: string;
    ideChoice: 'multyx';
    template: Template;
}

// Define action types
type GameAction = 
    | { type: 'SET_NAME'; payload: string }
    | { type: 'SET_TAGLINE'; payload: string }
    | { type: 'SET_DESCRIPTION'; payload: string }
    | { type: 'SET_TEMPLATE'; payload: Template };

// Initial state
const initialState: GameState = {
    name: "",
    tagline: "",
    description: "",
    ideChoice: 'multyx',
    template: "shooter" as Template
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

        case 'SET_TEMPLATE':
            return { ...state, template: action.payload };
        default:
            return state;
    }
}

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
                <p>What&apos;s your game&apos;s tagline?</p>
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

function MultyxIDEStep({ dispatch }: { state: GameState; dispatch: React.Dispatch<GameAction> }) {
    return (
        <CardContent className="flex flex-col gap-6">
            <div>
                <h2 className="text-md font-medium text-gray-600 mb-4">Configure your Multyx IDE setup</h2>
                
                <div className="space-y-6">
                    <div>
                        <p className="mb-2">What template would you like to use?</p>
                        <Select onValueChange={(value) => dispatch({ type: 'SET_TEMPLATE', payload: value as Template })}>
                            <SelectTrigger defaultValue="shooter">
                                <SelectValue placeholder="Shooter" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="tutorial">Tutorial</SelectItem>
                                <SelectItem value="empty">Empty</SelectItem>
                                <SelectItem value="test">Test</SelectItem>
                                <SelectItem value="shooter">Shooter</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
        </CardContent>
    );
}

function NewGamePage() {
    const router = useRouter();
    const { toast } = useToast();
    const [state, dispatch] = useReducer(gameReducer, initialState);
    const [currentStep, setCurrentStep] = useState(1);
    const [loadingStatus, setLoadingStatus] = useState("");

    const { refetch: checkNameAvailability, data: nameAvailability, isFetchedAfterMount: nameAvailabilityFetched } = api.game.checkNameAvailability.useQuery({ name: state.name }, { enabled: false });
    const { mutate: createGameMultyx } = api.game.create.useMutation({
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

    useEffect(() => {
        if (nameAvailabilityFetched) {
            setLoadingStatus("");
            if (!nameAvailability) {
                toast({
                    title: "Uh oh!",
                    description: "Game with this name already exists",
                    variant: "destructive",
                    duration: 5000
                });
                return;
            } else {
                setCurrentStep(2);
            }            
        }
    }, [nameAvailabilityFetched, nameAvailability, toast]);

    const nextStep = () => {
        if (currentStep === 1) {
            if (!state.name.trim()) {
                toast({
                    title: "Uh oh!",
                    description: "Your game must have a name",
                    variant: "destructive",
                    duration: 5000
                });
            } else {
                setLoadingStatus("Checking if game name is available...");
                void checkNameAvailability();
            }
        } else if (currentStep === 2) {
            if (!state.template) {
                toast({
                    title: "Uh oh!",
                    description: "Please select a template",
                    variant: "destructive",
                    duration: 5000
                });
            } else {    
                // Create game with Multyx IDE
                return createGameMultyx({
                    name: state.name,
                    tagline: state.tagline,
                    description: state.description,
                    template: state.template
                });
            }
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
                return <MultyxIDEStep state={state} dispatch={dispatch} />;
            default:
                return <BasicInfoStep state={state} dispatch={dispatch} />;
        }
    };

    const getStepTitle = () => {
        switch (currentStep) {
            case 1:
                return "Basic Information";
            case 2:
                return "Multyx IDE Setup";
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
                            <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" style={{ width: `${(2 * currentStep + (loadingStatus ? 1 : 0) - 1) / 4 * 100}%` }}></div>
                        </div>
                </CardHeader>
                
                {renderCurrentStep()}
                
                <div className="flex flex-row justify-between items-center gap-4 mt-4">
                    <div className="flex flex-row justify-start items-center gap-4 w-20">
                        {currentStep > 1 && (
                            <Button variant="outline" onClick={prevStep}>
                                <ArrowLeftIcon className="w-4 h-4" />
                                Back
                            </Button>
                        )}
                    </div>
                    {loadingStatus && <p className="mt-2 text-center">{loadingStatus}</p>}
                    <div className="flex flex-row justify-end items-center gap-4 w-20">
                        <Button onClick={nextStep} disabled={loadingStatus != "" || (currentStep == 1 && state.name.trim() == "") || (currentStep == 2 && !state.template)}>
                            {loadingStatus != "" && <Loader2 className="animate-spin" />}
                            {currentStep === 2 ? "Create Game" : "Next"}
                        </Button>
                    </div>
                </div>
            </Card>
        </main>
    );
}

export default NewGamePage;