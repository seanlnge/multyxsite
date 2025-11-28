"use client";

import { createContext, useContext, useReducer, useMemo, useCallback, useEffect, useState, useRef, type ReactNode } from "react";
import { driver, type Driver } from "driver.js";
import { tutorialSteps } from "./steps";
import type { EditorAction } from "../reducer/types";
import { ManageAllowedClickElements, VerifyEditorStep, waitForElement } from "./utils";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import "driver.js/dist/driver.css";
import "./custom-driver-style.css";

type TutorialState = {
    instance: Driver | null;
    isActive: boolean;
    currentStepIndex: number;
    editorSteps: EditorAction[];
};

type TutorialAction =
    | { type: "INIT_INSTANCE"; payload: Driver }
    | { type: "START_TUTORIAL" }
    | { type: "NEXT_STEP" }
    | { type: "PREVIOUS_STEP" }
    | { type: "SET_STEP"; payload: number }
    | { type: "STOP_TUTORIAL" }
    | { type: "VERIFY_EDITOR_STEP"; payload: EditorAction };

const initialState: TutorialState = {
    instance: null,
    isActive: false,
    currentStepIndex: 0,
    editorSteps: [],
};

function tutorialReducer(state: TutorialState, action: TutorialAction): TutorialState {
    switch (action.type) {
        case "INIT_INSTANCE":
            return {
                ...state,
                instance: action.payload,
            };
        case "START_TUTORIAL":
            if (state.instance) {
                state.instance.setSteps(tutorialSteps);
                state.instance.drive(0);
            }
            return {
                ...state,
                isActive: true,
                currentStepIndex: 0,
            };
        case "NEXT_STEP":
            if (state.instance && state.isActive) {
                state.instance.moveNext();

                // Update index from driver's state
                const activeIndex = state.instance.getActiveIndex();
                if (activeIndex !== undefined) {
                    return {
                        ...state,
                        currentStepIndex: activeIndex,
                    };
                }
            }
            return state;
        case "PREVIOUS_STEP":
            if (state.instance && state.isActive) {
                state.instance.movePrevious();
                // Update index from driver's state
                const activeIndex = state.instance.getActiveIndex();
                if (activeIndex !== undefined) {
                    return {
                        ...state,
                        currentStepIndex: activeIndex,
                    };
                }
            }
            return state;
        case "SET_STEP":
            return {
                ...state,
                currentStepIndex: action.payload,
            };
        case "STOP_TUTORIAL":
            if (state.instance) {
                state.instance.destroy();
            }
            return {
                ...state,
                isActive: false,
                currentStepIndex: 0,
            };
        case "VERIFY_EDITOR_STEP":
            if (state.instance && state.isActive) {
                const step = tutorialSteps[state.currentStepIndex];
                if(!step) return state;

                const editorAction = action.payload;
                const verified = VerifyEditorStep(step, editorAction);
                if(!verified) return state;
                
                state.instance.moveNext();
                const activeIndex = state.instance.getActiveIndex();
                if (activeIndex !== undefined) {
                    return {
                        ...state,
                        currentStepIndex: activeIndex,
                    };
                }
            }
            return state;
        default:
            return state;
    }
}

type TutorialContextType = {
    state: TutorialState;
    startTutorial: () => void;
    nextStep: () => void;
    previousStep: () => void;
    stopTutorial: () => void;
    verifyEditorStep: (action: EditorAction) => void;
};

const TutorialContext = createContext<TutorialContextType | undefined>(undefined);

export function TutorialProvider({ children, gameId }: { children: ReactNode; gameId: number }) {
    const [state, dispatch] = useReducer(tutorialReducer, initialState);
    const [showDestroyConfirm, setShowDestroyConfirm] = useState(false);
    const pendingDestroyRef = useRef(false);
    const driverInstanceRef = useRef<Driver | null>(null);
    const completionKey = useMemo(() => `tutorial-completed-${gameId}`, [gameId]);

    // Initialize driver instance
    const instance = useMemo(() => {
        const driverInstance = driver({
            showProgress: false,
            popoverClass: 'driverjs-theme',
            smoothScroll: true,
            disableActiveInteraction: false,
            allowKeyboardControl: false,
            onDestroyStarted: () => {
                if(!driverInstance.hasNextStep()) return dispatch({ type: "STOP_TUTORIAL" });

                // Show confirmation dialog when destroy is started
                if (!pendingDestroyRef.current) {
                    pendingDestroyRef.current = true;
                    setShowDestroyConfirm(true);
                }
            },
            onDestroyed: () => {
                setShowDestroyConfirm(false);
                pendingDestroyRef.current = false;
                dispatch({ type: "STOP_TUTORIAL" });
                window.localStorage.setItem(completionKey, "true");
            },
            onHighlightStarted: () => {
                // Update current step index when driver highlights an element
                const activeIndex = driverInstance.getActiveIndex();
                if (activeIndex !== undefined) {
                    dispatch({ type: "SET_STEP", payload: activeIndex });
                }
            },
        });

        driverInstanceRef.current = driverInstance;
        return driverInstance;
    }, [completionKey]);

    // Initialize instance on mount
    useEffect(() => {
        dispatch({ type: "INIT_INSTANCE", payload: instance });
    }, [instance]);

    // Helper function to hide the driver.js popover while keeping the overlay/highlight visible
    const hidePopover = useCallback(() => {
        // Find the driver.js popover element (it has class 'driver-popover')
        const popover = document.querySelector('.driver-popover');
        if (popover) {
            (popover as HTMLElement).style.display = 'none';
        }
    }, []);

    const startTutorial = useCallback(() => dispatch({ type: "START_TUTORIAL" }), []);
    
    const nextStep = useCallback(async () => {
        // Check if the next step requires waiting for an element
        const nextStepIndex = state.currentStepIndex + 1;
        const nextStep = tutorialSteps[nextStepIndex];
        
        if (nextStep?.wait) {
            // Hide the current popover before waiting (keep overlay/highlight visible)
            hidePopover();
            
            try {
                // Wait for the element to appear before moving to next step
                await waitForElement(nextStep.element, nextStep.waitTime);
            } catch (error) {
                // If element doesn't appear, log error but still proceed
                console.warn(`Failed to wait for element: ${nextStep.element}`, error);
            }
        }
        
        // Dispatch the action after waiting (or immediately if no wait required)
        dispatch({ type: "NEXT_STEP" });
    }, [state.currentStepIndex, hidePopover]);
    
    const previousStep = useCallback(async () => {
        const prevStepIndex = state.currentStepIndex - 1;
        const prevStep = tutorialSteps[prevStepIndex];

        if (prevStep?.wait) {
            hidePopover();
            try {
                await waitForElement(prevStep.element, prevStep.waitTime);
            } catch (error) {
                console.warn(`Failed to wait for element: ${prevStep.element}`, error);
            }
        }
        dispatch({ type: "PREVIOUS_STEP" });
    }, [state.currentStepIndex, hidePopover]);
    const stopTutorial = useCallback(() => dispatch({ type: "STOP_TUTORIAL" }), []);
    const verifyEditorStep = useCallback((action: EditorAction) => dispatch({ type: "VERIFY_EDITOR_STEP", payload: action }), []);

    const handleConfirmDestroy = useCallback(() => {
        setShowDestroyConfirm(false);
        pendingDestroyRef.current = false;
        // If destroy was already in progress, it will complete
        // If not, manually trigger destroy
        if (state.instance && state.isActive) {
            // Check if driver is still active (destroy might have been prevented)
            const currentIndex = state.instance.getActiveIndex();
            if (currentIndex !== undefined && currentIndex >= 0) {
                // Driver is still active, manually destroy
                state.instance.destroy();
            }
        }
    }, [state.instance, state.isActive]);

    const handleCancelDestroy = useCallback(() => {
        setShowDestroyConfirm(false);
        pendingDestroyRef.current = false;
        // If destroy was already in progress, we can't prevent it
        // But if it was prevented, the driver should still be active
        // Check if we need to restore the driver state
        if (state.instance && state.isActive) {
            const currentIndex = state.instance.getActiveIndex();
            // If driver is still active, we're good
            // If not, we might need to restart from the current step
            if (currentIndex === undefined || currentIndex < 0) {
                // Driver was destroyed, restart from current step
                const stepIndex = state.currentStepIndex;
                if (stepIndex >= 0 && stepIndex < tutorialSteps.length) {
                    state.instance.setSteps(tutorialSteps);
                    state.instance.drive(stepIndex);
                }
            }
        }
    }, [state.instance, state.isActive, state.currentStepIndex]);

    // Manage allowed click elements whenever the step changes
    useEffect(() => {
        if (!state.isActive || !state.instance || state.currentStepIndex < 0 || state.currentStepIndex >= tutorialSteps.length) {
            // Clean up when tutorial is not active
            if (!state.isActive) {
                const oldBlocked = document.querySelectorAll(".driver-disable-click");
                oldBlocked.forEach(element => element.classList.remove("driver-disable-click"));
                const oldAllowed = document.querySelectorAll(".driver-allow-click");
                oldAllowed.forEach(element => element.classList.remove("driver-allow-click"));
            }
            return;
        }

        // Use requestAnimationFrame to ensure DOM is ready after step change
        // This ensures the highlight/overlay from driver.js has been applied
        const frameId = requestAnimationFrame(() => {
            // Add a small additional delay to ensure all DOM updates are complete
            setTimeout(() => {
                ManageAllowedClickElements(tutorialSteps[state.currentStepIndex]);
            }, 50);
        });

        return () => {
            cancelAnimationFrame(frameId);
        };
    }, [state.isActive, state.currentStepIndex, state.instance]);

    // Add click listener for steps with clickElement
    useEffect(() => {
        if (!state.isActive || state.currentStepIndex < 0 || state.currentStepIndex >= tutorialSteps.length) {
            return;
        }

        const currentStep = tutorialSteps[state.currentStepIndex];
        if (!currentStep?.clickElement) return;
        
        const element = document.querySelector(currentStep.clickElement);
        if (!element) return;
        
        const handleClick = () => void nextStep();
        element.addEventListener("click", handleClick);
        return () => element.removeEventListener("click", handleClick);
    }, [state.isActive, state.currentStepIndex, nextStep]);

    const nextStepNoPromise = () => void nextStep();
    return (
        <TutorialContext.Provider
            value={{
                state,
                startTutorial,
                nextStep: nextStepNoPromise,
                previousStep,
                stopTutorial,
                verifyEditorStep,
            }}
        >
            {children}
            <AlertDialog 
                open={showDestroyConfirm} 
                onOpenChange={(open) => {
                    if (!open) {
                        // Dialog is being closed (e.g., ESC key, click outside)
                        handleCancelDestroy();
                    }
                }}
            >
                <div className={`absolute top-0 left-0 w-full h-full z-[1000000002] bg-black/40 ${showDestroyConfirm ? "block" : "hidden"}`} onClick={handleCancelDestroy}></div>
                <AlertDialogContent className="z-[1000000003] [&_*]:!pointer-events-auto">
                    <AlertDialogHeader>
                        <AlertDialogTitle>End Tutorial?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to end the tutorial?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={handleCancelDestroy}>Continue Tutorial</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDestroy}>End Tutorial</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </TutorialContext.Provider>
    );
}

export function useTutorialContext() {
    const context = useContext(TutorialContext);
    if (context === undefined) {
        throw new Error("useTutorialContext must be used within a TutorialProvider");
    }

    const stateRef = useRef(context.state);
    useEffect(() => {
        stateRef.current = context.state;
    }, [context.state]);

    const useTutorialEnforcement = (stepId: string, checkFn: () => boolean, deps: any[]) => {
        const checkFnRef = useRef(checkFn);
        useEffect(() => {
            checkFnRef.current = checkFn;
        });

        useEffect(() => {
            if (!context.state.isActive) return;

            const currentStep = tutorialSteps[context.state.currentStepIndex];
            if (currentStep?.identifier !== stepId) return;

            const isValid = checkFnRef.current();
            if (!isValid) {
                const timer = setTimeout(() => {
                    const currentState = stateRef.current;
                    if (!currentState.isActive) return;

                    const step = tutorialSteps[currentState.currentStepIndex];
                    if (step?.identifier === stepId) {
                        context.previousStep();
                    }
                }, 100);
                return () => clearTimeout(timer);
            }
        }, [...deps, context.state.isActive, context.state.currentStepIndex, stepId, context.previousStep]);
    };

    const onMoveCurrent = (stepId: string, callback: () => void) => {
        const cbRef = useRef(callback);
        useEffect(() => {
            cbRef.current = callback;
        });

        useEffect(() => {
            if (!context.state.isActive) return;

            const currentStep = tutorialSteps[context.state.currentStepIndex];
            if (currentStep?.identifier === stepId) {
                cbRef.current();
            }
        }, [context.state.currentStepIndex, context.state.isActive, stepId]);
    };

    const onMovePrevious = (stepId: string, callback: () => void) => {
        const cbRef = useRef(callback);
        useEffect(() => {
            cbRef.current = callback;
        });

        const lastIndexRef = useRef(context.state.currentStepIndex);

        useEffect(() => {
            const currentIndex = context.state.currentStepIndex;
            const lastIndex = lastIndexRef.current;

            if (context.state.isActive && currentIndex < lastIndex) {
                const stepWeLeft = tutorialSteps[lastIndex];
                if (stepWeLeft?.identifier === stepId) {
                    cbRef.current();
                }
            }
            lastIndexRef.current = currentIndex;
        }, [context.state.currentStepIndex, context.state.isActive, stepId]);
    };

    return {
        ...context,
        addTutorialEnforcement: useTutorialEnforcement,
        onMoveCurrent,
        onMovePrevious,
    };
}