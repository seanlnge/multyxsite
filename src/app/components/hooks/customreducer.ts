import { useState, useRef, useMemo } from "react";

type PromiseOrVoid<T> = T | Promise<T> | void | Promise<void>;

// Return type for the dispatch function, used recursively
export type ReturnDispatch<StateType, InternalMethods> = {
    [K in keyof InternalMethods]: (...args: InternalMethods[K] extends (
        state: StateType & { dispatch: ReturnDispatch<StateType, InternalMethods> },
        ...args: infer Args
    ) => PromiseOrVoid<StateType> ? Args : never) => void;
};

/**
 * This is a custom reducer that allows you to create a reducer with a custom API.
 * Built by hand btw. Fully type safe btw. Makes devex so good btw. Extensibile asf btw.
 * 
 * I am actually goated bro why tf does react not have this out of the box
 * 
 * This function is a fully-safe custom hook that acts the same as a reducer, but allows
 * defining a custom API through functions rather than actions.
 * 
 * This also helps developer experience through easy extensibility; devs can add new
 * methods simply by adding a new function to the internalMethods argument.
 * 
 * Through the rest of the codebase, reducer dispatch can be called with the custom API methods,
 * and the state will be updated accordingly, rather than having to define new actions.
 * 
 * Basically:
 * ```ts
 * const method1 = (state: StateType, message: string) => ({ ...state, message });
 * 
 * const { state, dispatch } = useCustomReducer(initialState, { method1 });
 * 
 * dispatch.method1("hello world"); // provides type hint (message: string) => void
 * ```
 */
export function useCustomReducer<
    StateType,
    InternalMethods extends Record<
        string,
        (
            state: StateType & { dispatch: ReturnDispatch<StateType, InternalMethods> },
            ...args: any[] // eslint-disable-line @typescript-eslint/no-explicit-any
        ) => PromiseOrVoid<StateType>
    >
>(
    initialState: StateType,
    internalMethods: InternalMethods
) {
    type CustomParameters<T extends keyof InternalMethods> = InternalMethods[T] extends (
        state: StateType & { dispatch: ReturnDispatch<StateType, InternalMethods> },
        ...args: infer Args
    ) => PromiseOrVoid<StateType> ? Args : never;

    const [state, setState] = useState<StateType>(initialState);
    
    // Keep a ref to the current state so dispatches always use the latest, even within the same event loop
    const stateRef = useRef(state);
    stateRef.current = state;
    
    const dispatch = useMemo(() => {
        const complete = (updatedState: StateType | void) => {
            if (updatedState) {
                stateRef.current = updatedState;
                setState(updatedState);
            }
        };

        const internalReducer = <T extends keyof InternalMethods>(key: T, args: CustomParameters<T>) => {
            const currentState = stateRef.current;
            const updatedState = internalMethods[key]!({ ...currentState, dispatch}, ...args);
            
            if (updatedState instanceof Promise) {
                void updatedState.then(complete);
            } else {
                complete(updatedState);
            }
        };

        return Object.fromEntries(Object.keys(internalMethods).map(key => [
            key, (...args: CustomParameters<keyof InternalMethods>) => internalReducer(key, args)
        ])) as { [K in keyof InternalMethods]: (...args: CustomParameters<K>) => void };
    }, [internalMethods]);

    return { state, dispatch };
}