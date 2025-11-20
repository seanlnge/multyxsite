"use client";

import { createContext, useContext, useReducer, useMemo, useCallback, useEffect, type ReactNode } from "react";
import { driver, type Driver } from "driver.js";
import "driver.js/dist/driver.css";
import { tutorialSteps, type TutorialStep } from "./steps";
import { EditorAction } from "../reducer/types";
import { VerifyEditorStep, waitForElement } from "./utils";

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
                const verified = VerifyEditorStep(step as TutorialStep, editorAction);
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

export function TutorialProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(tutorialReducer, initialState);

    // Initialize driver instance
    const instance = useMemo(() => {
        const driverInstance = driver({
            showProgress: false,
            allowClose: false,
            smoothScroll: true,
            disableActiveInteraction: false,
            onDestroyed: () => {
                dispatch({ type: "STOP_TUTORIAL" });
                //window.localStorage.setItem("tutorial-completed", "true");
            },
            onHighlightStarted: () => {
                // Update current step index when driver highlights an element
                const activeIndex = driverInstance.getActiveIndex();
                if (activeIndex !== undefined) {
                    dispatch({ type: "SET_STEP", payload: activeIndex });
                }
            },
        });
        return driverInstance;
    }, []);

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
    
    const previousStep = useCallback(() => dispatch({ type: "PREVIOUS_STEP" }), []);
    const stopTutorial = useCallback(() => dispatch({ type: "STOP_TUTORIAL" }), []);
    const verifyEditorStep = useCallback((action: EditorAction) => dispatch({ type: "VERIFY_EDITOR_STEP", payload: action }), []);

    // Add click listener for steps with clickElement
    useEffect(() => {
        if (!state.isActive || state.currentStepIndex < 0 || state.currentStepIndex >= tutorialSteps.length) {
            return;
        }

        const currentStep = tutorialSteps[state.currentStepIndex];
        if (!currentStep?.clickElement) return;
        
        const element = document.querySelector(currentStep.clickElement);
        if (!element) return;
        
        const handleClick = () => nextStep();
        element.addEventListener("click", handleClick);
        return () => element.removeEventListener("click", handleClick);
    }, [state.isActive, state.currentStepIndex, nextStep]);

    return (
        <TutorialContext.Provider
            value={{
                state,
                startTutorial,
                nextStep,
                previousStep,
                stopTutorial,
                verifyEditorStep,
            }}
        >
            {children}
        </TutorialContext.Provider>
    );
}

export function useTutorialContext() {
    const context = useContext(TutorialContext);
    if (context === undefined) {
        throw new Error("useTutorialContext must be used within a TutorialProvider");
    }
    return context;
}