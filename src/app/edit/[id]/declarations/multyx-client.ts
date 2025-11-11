export const MultyxClientTypeDeclaration = `declare module "types" {
    export type RawObject<V = any> = {
        [key: string | number | symbol]: V;
    };
    export type Value = string | number | boolean;
    export type Constraint = (n: Value) => Value | null;
    export type EditUpdate = {
        instruction: 'edit';
        path: string[];
        value: any;
    };
    export type InputUpdate = {
        instruction: 'input';
        input: string;
        data?: RawObject<Value>;
    };
    export type ResponseUpdate = {
        instruction: 'resp';
        name: string;
        response: any;
    };
    export type Update = EditUpdate | InputUpdate | ResponseUpdate;
}
declare module "message" {
    import { Update } from "types";
    export function UncompressUpdate(str: string): {
        instruction: string;
        team: boolean;
        path: string[];
        value: any;
        property?: undefined;
        data?: undefined;
        name?: undefined;
        response?: undefined;
        uuid?: undefined;
        publicData?: undefined;
        clientUUID?: undefined;
        client?: undefined;
        tps?: undefined;
        constraintTable?: undefined;
        clients?: undefined;
        teams?: undefined;
        space?: undefined;
    } | {
        instruction: string;
        property: string;
        data: any;
        team?: undefined;
        path?: undefined;
        value?: undefined;
        name?: undefined;
        response?: undefined;
        uuid?: undefined;
        publicData?: undefined;
        clientUUID?: undefined;
        client?: undefined;
        tps?: undefined;
        constraintTable?: undefined;
        clients?: undefined;
        teams?: undefined;
        space?: undefined;
    } | {
        instruction: string;
        name: string;
        response: any;
        team?: undefined;
        path?: undefined;
        value?: undefined;
        property?: undefined;
        data?: undefined;
        uuid?: undefined;
        publicData?: undefined;
        clientUUID?: undefined;
        client?: undefined;
        tps?: undefined;
        constraintTable?: undefined;
        clients?: undefined;
        teams?: undefined;
        space?: undefined;
    } | {
        instruction: string;
        uuid: string;
        publicData: any;
        team?: undefined;
        path?: undefined;
        value?: undefined;
        property?: undefined;
        data?: undefined;
        name?: undefined;
        response?: undefined;
        clientUUID?: undefined;
        client?: undefined;
        tps?: undefined;
        constraintTable?: undefined;
        clients?: undefined;
        teams?: undefined;
        space?: undefined;
    } | {
        instruction: string;
        clientUUID: string;
        team?: undefined;
        path?: undefined;
        value?: undefined;
        property?: undefined;
        data?: undefined;
        name?: undefined;
        response?: undefined;
        uuid?: undefined;
        publicData?: undefined;
        client?: undefined;
        tps?: undefined;
        constraintTable?: undefined;
        clients?: undefined;
        teams?: undefined;
        space?: undefined;
    } | {
        instruction: string;
        client: any;
        tps: any;
        constraintTable: any;
        clients: any;
        teams: any;
        space: any;
        team?: undefined;
        path?: undefined;
        value?: undefined;
        property?: undefined;
        data?: undefined;
        name?: undefined;
        response?: undefined;
        uuid?: undefined;
        publicData?: undefined;
        clientUUID?: undefined;
    };
    export function CompressUpdate(update: Update): string;
    export class Message {
        name: string;
        data: any;
        time: number;
        native: boolean;
        private constructor();
        static BundleOperations(deltaTime: number, operations: Update[]): string;
        static Native(update: Update): string;
        static Parse(str: string): Message;
        static Create(name: string, data: any): string;
    }
}
declare module "controller" {
    import { RawObject } from "types";
    export class Controller {
        private mouseGetter;
        listening: Set<string>;
        ws: WebSocket;
        preventDefault: boolean;
        keys: RawObject<boolean>;
        mouse: {
            x: number;
            y: number;
            down: boolean;
            centerX: number;
            centerY: number;
            scaleX: number;
            scaleY: number;
        };
        constructor(ws: WebSocket);
        /**
         * Map the canvas to specified top left and bottom right positions
         * @param canvas HTML canvas element
         * @param canvasContext 2D rendering context for canvas
         * @param top Canvas position to correspond to top of canvas
         * @param left Canvas position to correspond to left of canvas
         * @param bottom Canvas position to correspond to bottom of canvas
         * @param right Canvas position to correspond to right of canvas
         * @param anchor Anchor the origin at a specific spot on the canvas
         */
        mapCanvasPosition(canvas: HTMLCanvasElement, position: {
            top?: number;
            bottom?: number;
            left?: number;
            right?: number;
            anchor?: 'center' | 'left' | 'right' | 'top' | 'bottom' | 'topleft' | 'topright' | 'bottomleft' | 'bottomright';
        }): void;
        /**
         * @param centerX Anchor x-value corresponding to mouse position x-value of 0
         * @param centerY Anchor y-value corresponding to mouse position y-value of 0
         * @param anchor HTML Element to read mouse position relative to
         * @param scaleX Number of anchor pixels corresponding to a mouse position x-value change of 1
         * @param scaleY Number of anchor pixels corresponding to a mouse position y-value change of 1
         */
        mapMousePosition(centerX: number, centerY: number, anchor?: HTMLElement, scaleX?: number, scaleY?: number): void;
        /**
         * Map mouse position to the corresponding canvas coordinates on screen
         * @param canvas Canvas element in DOM
         */
        mapMouseToCanvas(canvas: HTMLCanvasElement): void;
        /**
         * Utilize mouse coordinates of another object
         * @param mouseGetter Callback that returns the mouse coordinates at any given time
         */
        setMouseAs(mouseGetter: () => {
            x: number;
            y: number;
        }): void;
        private relayInput;
    }
}
declare module "utils" {
    import { Constraint, RawObject, Value } from "types";
    export const Unpack: unique symbol;
    export const Done: unique symbol;
    export const Add: unique symbol;
    export const Edit: unique symbol;
    export class EditWrapper<T> {
        value: T;
        constructor(value: T);
    }
    /**
     * Set a customized interpolation curve for values to follow
     * @param values Slices to interpolate through. Time must be between 0 and 1, while progress is the percentage between the old value and new value at the respective time, where 0 represents old value and 1 represents new value
     * @example
     * \`\`\`js
     * car.get('speed').interpolate([
     *  { time: 0, progress: 0 },
     *  { time: 0.2, progress: 0.6 },
     *  { time: 0.4, progress: 1.2 },
     *  { time: 0.6, progress: 1.4 },
     *  { time: 0.8, progress: 1.2 },
     *  { time: 1, progress: 1 }
     * ]);
     * \`\`\`
     */
    export function Interpolate(object: RawObject, property: string, interpolationCurve: {
        time: number;
        progress: number;
    }[]): void;
    export function BuildConstraint(name: string, args: Value[]): Constraint | void;
}
declare module "items/router" {
    export default function MultyxClientItemRouter(data: any): any;
}
declare module "items/list" {
    import Multyx from "index";
    import { type MultyxClientItem, type MultyxClientObject, MultyxClientValue } from "items/index";
    import { EditWrapper, Unpack } from "utils";
    export default class MultyxClientList {
        protected list: MultyxClientItem[];
        private multyx;
        propertyPath: string[];
        editable: boolean;
        private editCallbacks;
        addEditCallback(callback: (index: number, value: any, oldValue: any) => void): void;
        get value(): any[];
        get length(): number;
        set length(length: number);
        /**
         * Shifting operations are needed to ensure that operations on elements in
         * the list do not need to worry about the index of the element.
         *
         * Instead of changing each element's value when shifting, these shift
         * operations are used to ensure that each MultyxClientItem stays the same
         * @param index Index to shift from, -1 if special operation
         * @param shift Shift amount, positive for right, negative for left
         */
        private handleShiftOperation;
        constructor(multyx: Multyx, list: any[] | EditWrapper<any[]>, propertyPath: string[], editable: boolean);
        has(index: number): boolean;
        get(index: number | string[]): MultyxClientItem;
        private recursiveSet;
        set(index: number | string[], value: any): boolean;
        delete(index: number, native?: boolean): boolean;
        /**
         * Wait for a specific index to be set
         * @param index Index to wait for
         * @returns Promise that resolves when the value is set
         */
        await(index: number): Promise<unknown>;
        push(...items: any): number;
        pop(): MultyxClientItem | null;
        unshift(...items: any[]): number;
        shift(): MultyxClientList | MultyxClientObject | MultyxClientValue;
        slice(start?: number, end?: number): (MultyxClientList | MultyxClientObject | MultyxClientValue)[];
        splice(start: number, deleteCount?: number, ...items: any[]): (MultyxClientList | MultyxClientObject | MultyxClientValue)[];
        setSplice(start: number, deleteCount?: number, ...items: any[]): void;
        filter(predicate: (value: any, index: number, array: MultyxClientList) => boolean): (MultyxClientList | MultyxClientObject | MultyxClientValue)[];
        setFilter(predicate: (value: any, index: number, array: MultyxClientList) => boolean): void;
        map(callbackfn: (value: any, index: number, array: MultyxClientList) => any): any[];
        flat(): (MultyxClientList | MultyxClientObject | MultyxClientValue)[];
        setFlat(): void;
        reduce(callbackfn: (accumulator: any, currentValue: any, index: number, array: MultyxClientList) => any, startingAccumulator: any): any;
        reduceRight(callbackfn: (accumulator: any, currentValue: any, index: number, array: MultyxClientList) => any, startingAccumulator: any): any;
        reverse(): this;
        forEach(callbackfn: (value: any, index: number, array: MultyxClientList) => void): void;
        every(predicate: (value: any, index: number, array: MultyxClientList) => boolean): boolean;
        some(predicate: (value: any, index: number, array: MultyxClientList) => boolean): boolean;
        find(predicate: (value: any, index: number, array: MultyxClientList) => boolean): MultyxClientList | MultyxClientObject | MultyxClientValue;
        findIndex(predicate: (value: any, index: number, array: MultyxClientList) => boolean): number;
        entries(): [any, number][];
        keys(): number[];
        [Unpack](constraints: any[]): void;
        [Symbol.iterator](): Iterator<MultyxClientItem>;
        toString: () => string;
        valueOf: () => any[];
        [Symbol.toPrimitive]: () => any[];
    }
}
declare module "items/value" {
    import type Multyx from "index";
    import { Constraint, RawObject, Value } from "types";
    import { Edit, EditWrapper, Unpack } from "utils";
    export default class MultyxClientValue {
        private _value;
        private multyx;
        propertyPath: string[];
        editable: boolean;
        constraints: {
            [key: string]: Constraint;
        };
        private readModifiers;
        private editCallbacks;
        get value(): Value;
        set value(v: Value);
        addReadModifier(modifier: (value: Value) => Value): void;
        addEditCallback(callback: (value: Value, previousValue: Value) => void): void;
        [Edit](updatePath: string[], value: any): void;
        constructor(multyx: Multyx, value: Value | EditWrapper<Value>, propertyPath: string[], editable: boolean);
        set(value: Value | EditWrapper<Value>): boolean;
        bindElement(element: HTMLElement): void;
        /**
         * Unpack constraints sent from server and store
         * @param constraints Packed constraints from server
         */
        [Unpack](constraints: RawObject): void;
        toString: () => string;
        valueOf: () => Value;
        [Symbol.toPrimitive]: () => Value;
    }
}
declare module "items/object" {
    import { RawObject } from "types";
    import { Edit, EditWrapper, Unpack } from "utils";
    import type Multyx from "index";
    import { type MultyxClientItem } from "items/index";
    export default class MultyxClientObject {
        protected object: RawObject<MultyxClientItem>;
        private multyx;
        propertyPath: string[];
        editable: boolean;
        private editCallbacks;
        get value(): {};
        addEditCallback(callback: (key: any, value: any) => void): void;
        [Edit](updatePath: string[], value: any): void;
        constructor(multyx: Multyx, object: RawObject | EditWrapper<RawObject>, propertyPath: string[], editable: boolean);
        has(property: any): boolean;
        get(property: string | string[]): MultyxClientItem;
        private recursiveSet;
        set(property: string | string[], value: any): boolean;
        delete(property: any, native?: boolean): boolean;
        keys(): any[];
        values(): any[];
        entries(): [any, any][];
        /**
         * Wait for a specific property to be set
         * @param property Property to wait for
         * @returns Promise that resolves when the value is set
         */
        await(property: string): Promise<unknown>;
        /**
         * Unpack constraints from server
         * @param constraints Packed constraints object mirroring MultyxClientObject shape
         */
        [Unpack](constraints: RawObject): void;
    }
}
declare module "items/index" {
    import MultyxClientList from "items/list";
    import MultyxClientObject from "items/object";
    import MultyxClientValue from "items/value";
    type MultyxClientItem<T = any> = T extends any[] ? MultyxClientList : T extends object ? MultyxClientObject : MultyxClientValue;
    function IsMultyxClientItem(value: any): value is MultyxClientItem;
    export { MultyxClientList, MultyxClientObject, MultyxClientValue, MultyxClientItem, IsMultyxClientItem, };
}
declare module "options" {
    export type Options = {
        port?: number;
        secure?: boolean;
        uri?: string;
        verbose?: boolean;
        logUpdateFrame?: boolean;
    };
    export const DefaultOptions: Options;
}
declare module "index" {
    import { Add, Done } from "utils";
    import { RawObject } from "types";
    import { Controller } from "controller";
    import { MultyxClientObject } from "items/index";
    import { Options } from "options";
    export default class Multyx {
        ws: WebSocket;
        uuid: string;
        joinTime: number;
        ping: number;
        events: Map<string | Symbol, ((data?: any) => void)[]>;
        self: RawObject;
        tps: number;
        all: RawObject;
        space: string;
        clients: {
            [key: string]: MultyxClientObject;
        };
        teams: MultyxClientObject;
        controller: Controller;
        options: Options;
        [Done]: ((...args: any[]) => void)[];
        static Start: symbol;
        static Connection: symbol;
        static Disconnect: symbol;
        static Edit: symbol;
        static Native: symbol;
        static Custom: symbol;
        static Any: symbol;
        constructor(options?: Options, callback?: () => void);
        /**
         * Listen for a message from the server
         * @param name Name of the message
         * @param callback Function to call when the message is received
         */
        on(name: string | Symbol, callback: (data: RawObject) => any): void;
        /**
         * Send a message to the server
         * @param name Name of the message
         * @param data Data to send
         */
        send(name: string, data: any): void;
        /**
         * Send a message to the server and wait for a response
         * @param name Name of the message
         * @param data Data to send
         * @returns Promise that resolves when the message is received
         */
        await(name: string, data?: any): Promise<unknown>;
        /**
         * Loop over a function
         * @param callback Function to call on a loop
         * @param timesPerSecond Recommended to leave blank. Number of times to loop in each second, if undefined, use requestAnimationFrame
         */
        loop(callback: () => void, timesPerSecond?: number): void;
        /**
         * Add a function to be called after each frame
         * @param callback Function to call after each frame
         */
        [Add](callback: () => void): void;
        /**
         * Parse a native event from the server
         * @param msg Message to parse
         */
        private parseNativeEvent;
        private initialize;
        private parseSelf;
        private updateSpace;
    }
}
`;