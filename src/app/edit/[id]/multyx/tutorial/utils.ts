"use client";

import type { TutorialStep } from "./steps";
import type { EditorAction } from "../reducer/types";

/**
 * Checks if an element is visible and accessible
 * @param element The element to check
 * @returns true if the element is visible and accessible
 */
function isElementVisible(element: Element): boolean {
    // Check if element has hidden attribute
    if (element.hasAttribute('hidden')) {
        return false;
    }

    // Check if element has hidden CSS style
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return false;
    }

    // Check if element has aria-hidden="true"
    if (element.getAttribute('aria-hidden') === 'true') {
        return false;
    }

    return true;
}

/**
 * Waits for an element matching the selector to appear in the DOM and be visible/accessible
 * @param selector CSS selector to wait for
 * @param timeout Maximum time to wait in milliseconds (default: 10000)
 * @returns Promise that resolves when the element is found and visible, or rejects on timeout
 */
export function waitForElement(selector: string, waitTime?: number, timeout = 10000): Promise<Element> {
    return new Promise((resolve, reject) => {
        // Helper function to check if element exists and is visible
        const checkElement = (): Element | null => {
            const element = document.querySelector(selector);
            if (element && isElementVisible(element)) {
                return element;
            }
            return null;
        };

        // Helper function to clean up and resolve
        const cleanupAndResolve = (element: Element) => {
            observer.disconnect();
            clearInterval(intervalId);
            clearTimeout(timeoutId);
            resolve(element);
        };

        // Check if element already exists and is visible
        const existingElement = checkElement();
        if (!waitTime && existingElement) {
            resolve(existingElement);
            return;
        }

        // Set up MutationObserver to watch for DOM and attribute changes
        const observer = new MutationObserver(() => {
            if(waitTime) return;
            const element = checkElement();
            if (element) {
                cleanupAndResolve(element);
            }
        });

        // Start observing DOM changes and attribute changes
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['hidden', 'aria-hidden', 'class', 'style'],
        });

        // Also manually check every 200ms
        const intervalId = setInterval(() => {
            const element = checkElement();
            if (element) {
                cleanupAndResolve(element);
            }
        }, waitTime ?? 200);

        // Set timeout
        const timeoutId = setTimeout(() => {
            observer.disconnect();
            clearInterval(intervalId);
            reject(new Error(`Timeout waiting for element to be visible: ${selector}`));
        }, timeout);
    });
}

// ts VerifyEditorStep ensures editorAction is supertype of expectedAction

// very powerful story:
// [USER]: Thank you cursor!
// [CURSOR]: You're welcome!
// [USER]: I was too lazy to write this myself.
// [CURSOR]: I know, I know. But you're a good programmer and you can do it yourself.
// [USER]: I know, I know. But I was too lazy to write this myself.
// [CURSOR]: I know, I know. But you're a good programmer and you can do it yourself.
// [USER]: I know, I know. But I was too lazy to write this myself.
// [CURSOR]: I know, I know. But you're a good programmer and you can do it yourself.
// [USER]: I know, I know. But I was too lazy to write this myself.
// [CURSOR]: I know, I know. But you're a good programmer and you can do it yourself.
// cursor wrote this story can't you tell ^
// cursor also wrote this code v
export function VerifyEditorStep(step: TutorialStep, editorAction: EditorAction): boolean {
    const expectedAction = step.expectedAction;
    if(!expectedAction) return false;
    
    // Check if types match
    if (editorAction.type !== expectedAction.type) {
        return false;
    }
    
    // If expectedAction has no payload, any editorAction is valid
    if (!('payload' in expectedAction) || !expectedAction.payload) {
        return true;
    }
    
    // Check if editorAction has a payload
    if (!('payload' in editorAction) || !editorAction.payload) {
        return false;
    }
    
    // Helper function to check if actualValue contains all properties from expectedValue
    function isSubset(actual: object, expected: object): boolean {
        if (expected === undefined || expected === null) {
            return true;
        }
        
        if (actual === undefined || actual === null) {
            return false;
        }
        
        // For objects, recursively check all properties
        if (typeof expected === 'object' && !Array.isArray(expected)) {
            if (typeof actual !== 'object' || Array.isArray(actual) || actual === null) {
                return false;
            }
            
            for (const key in expected) {
                if (expected.hasOwnProperty(key)) {
                    if (!isSubset(actual[key as keyof typeof actual], expected[key as keyof typeof expected])) {
                        return false;
                    }
                }
            }
            return true;
        }
        
        // For arrays, check if actual array contains all elements from expected array
        if (Array.isArray(expected)) {
            if (!Array.isArray(actual)) {
                return false;
            }
            // For arrays, we check if all expected elements are present
            // This is a simple implementation - you might want to adjust based on your needs
            return expected.every((expectedItem, index) => 
                index < actual.length && isSubset(actual[index] as object, expectedItem as object)
            );
        }
        
        // For primitive values, check equality
        return actual === expected;
    }
    
    // Check if editorAction.payload contains all properties from expectedAction.payload
    if(typeof editorAction.payload !== "object" || typeof expectedAction.payload !== "object") {
        return editorAction.payload === expectedAction.payload;
    }
    return isSubset(editorAction.payload, expectedAction.payload);
}

/**
 * Manages allowed click elements for a tutorial step
 * @param tutorialStep Tutorial step to manage allowed click elements for
 * @returns void
 */
export function ManageAllowedClickElements(tutorialStep: TutorialStep | undefined) {
    // First remove blocker class from previous step
    const oldBlocked = document.querySelectorAll(".driver-disable-click");
    oldBlocked.forEach(element => element.classList.remove("driver-disable-click"));
    const oldAllowed = document.querySelectorAll(".driver-allow-click");
    oldAllowed.forEach(element => element.classList.remove("driver-allow-click"));

    const currentStep = tutorialStep;
    if(!currentStep) return;
    const allowedClickElements = currentStep.allowedClickElements;
    if(!allowedClickElements) return;

    // Disallow click on current step element
    const element = document.querySelector(currentStep.element);
    if(!element) return;
    element.classList.add("driver-disable-click");

    // Allow click on allowed click elements
    if(currentStep.clickElement) allowedClickElements.push(currentStep.clickElement);
    allowedClickElements.forEach(elementSelector => {
        // Use querySelectorAll in case there are multiple elements with the same selector
        const allowedElements = document.querySelectorAll(elementSelector);
        allowedElements.forEach(allowedElement => {
            allowedElement.classList.add("driver-allow-click");
        });
    });
    return allowedClickElements;
}