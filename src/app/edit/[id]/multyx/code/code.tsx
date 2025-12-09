"use client";

import { Editor } from "@monaco-editor/react";
import type { Monaco } from "@monaco-editor/react";
import type { Uri, editor } from "monaco-editor";
import nightOwl from "../../nightowl.json";
import { useEffect, useState, useRef, useCallback } from "react";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import { PlusIcon, SettingsIcon } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "~/app/components/ui/dropdown-menu";
import { Checkbox } from "~/app/components/ui/checkbox";
import { Spinner } from "~/app/components/ui/spinner";
import { useDarkMode } from "~/app/components/hooks/use-darkmode";
import { useEditor } from "../reducer/provider";
import { ScopeItem, BuildDeclarationString } from "./scope";
import { GenerateScopeItems } from "./references";
import { MultyxTypeDeclaration } from "../../declarations/multyx";
import { MultyxClientTypeDeclaration } from "../../declarations/multyx-client";
import type { DisplayNodeType, WorkspaceCode, WorkspaceCodeBase, WorkspaceNode } from "../reducer/types";
import { isDisplayNodeType, isNodeType } from "../utils";
import { FrontendScopeItem, BuildFrontendDeclarationString } from "./frontend/scope";
import { AddFrontendScopeItemsDialog } from "./frontend/addscope";
import { GenerateFrontendScopeItems } from "./frontend/references";
import { useTutorialContext } from "../tutorial/provider";

// Helper function to get all codes from a node
function getAllCodes(node: WorkspaceNode) {
    const codes: WorkspaceCodeBase[] = [];
    
    if (node.nodeType === "function" && "code" in node.node) {
        codes.push(node.node.code);
    } else if (node.nodeType === "state" && "code" in node.node) {
        codes.push(node.node.code);
    } else if (node.nodeType === "script" && "code" in node.node) {
        codes.push(node.node.code);
    } else if (isDisplayNodeType(node.nodeType)) {
        // Handle display nodes with actions, initialize, and update
        const displayNode = node as WorkspaceNode<DisplayNodeType>;
        const nodeData = displayNode.node;
        
        // Add initialize and update codes
        if (nodeData.initialize?.uuid) {
            codes.push(nodeData.initialize);
        }
        if (nodeData.update?.uuid) {
            codes.push(nodeData.update);
        }
        
        // Add action codes
        const actions = nodeData.actions;
        if (actions) {
            Object.values(actions).forEach(action => {
                if (action?.uuid) {
                    codes.push(action);
                }
            });
        }
    }
    
    return codes;
}

// MultyX marker filter to suppress specific TypeScript errors
const MULTYX_PAIR = /(MultyxValue<[^>]+>)|(MultyxObject<[^>]+>)|(MultyxList<[^>]+>)/;
function setupMultyxMarkerFilter(editor: editor.IStandaloneCodeEditor, monaco: Monaco) {
    const model = editor.getModel()!;
    const TS_OWNER = "typescript"; // TS/JS markers
    const is2322 = (code: unknown) => code === 2322 || code === "2322" || (typeof code === "object" && code && (code as { value?: number }).value === 2322);
    const is2352 = (code: unknown) => code === 2352 || code === "2352" || (typeof code === "object" && code && (code as { value?: number }).value === 2352);

    // Tweak these if your types differ a bit:
    function shouldDrop(m: editor.IMarkerData): boolean {
        if ((m as { owner?: string }).owner !== "typescript") return false;
        if (!is2322(m.code) && !is2352(m.code)) return false;
        // Hide only when the message mentions MultyxValue
        return MULTYX_PAIR.test(m.message);
    }
    
    function filterTsMarkersForModel(m: editor.ITextModel) {
        const all = monaco.editor.getModelMarkers({ resource: m.uri });
        const keptTs = all.filter((mk: editor.IMarkerData) => (mk as { owner?: string }).owner === TS_OWNER && !shouldDrop(mk));
        const keptOthers = all.filter((mk: editor.IMarkerData) => (mk as { owner?: string }).owner !== TS_OWNER);

        // Replace TS markers with the filtered list
        monaco.editor.setModelMarkers(m, TS_OWNER, keptTs);
        // Re-apply non-TS markers under their owners (unchanged)
        const byOwner = new Map<string, editor.IMarkerData[]>();
        for (const k of keptOthers) {
            const owner = (k as { owner?: string }).owner ?? "unknown";
            const arr = byOwner.get(owner) ?? [];
            arr.push(k);
            byOwner.set(owner, arr);
        }
        for (const [owner, arr] of byOwner) {
            monaco.editor.setModelMarkers(m, owner, arr);
        }
    }

    // Re-filter whenever markers or content change
    const runSoon = (() => { let t: NodeJS.Timeout | undefined; return (fn: () => void) => { clearTimeout(t); t = setTimeout(fn, 0); }; })();

    const sub1 = monaco.editor.onDidChangeMarkers((e: readonly Uri[]) => {
        for (const uri of e) {
            const m = monaco.editor.getModel(uri);
            if (m && m === model) runSoon(() => filterTsMarkersForModel(m));
        }
    });

    const sub2 = editor.onDidChangeModelContent(() => runSoon(() => filterTsMarkersForModel(model)));

    // initial pass
    filterTsMarkersForModel(model);

    // optional: cleanup when disposing the editor
    (editor as { _multyxFilterCleanup?: () => void })._multyxFilterCleanup = () => { sub1.dispose(); sub2.dispose(); };
}

// Shared Monaco setup for Multyx editors (theme, diagnostics, declarations)
export function setupMultyxMonaco(
    instance: editor.IStandaloneCodeEditor,
    monaco: Monaco,
    options: {
        language: 'ts' | 'js' | 'html' | 'css';
        isAsync?: boolean;
        allowedNodeIds?: string[];
        nodesMap?: Record<string, WorkspaceNode>;
        contextBlocks?: Array<{ name: string; type: string }>;
        expressionType?: string;
        frontend?: boolean;
    }
) {
    // Theme setup
    monaco.editor.defineTheme('nightowl', nightOwl as editor.IStandaloneThemeData);
    const isDark = document.documentElement.classList.contains("dark");
    monaco.editor.setTheme(isDark ? "nightowl" : "vs");

    // Diagnostics configuration
    if (options.language === 'ts') {
        const ignoreCodes = [1108];
        if (options.isAsync) ignoreCodes.push(1375, 1378);
        monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: ignoreCodes });
        setupMultyxMarkerFilter(instance, monaco);
    }

    // Declarations: compute and inject extra libs
    function computeScopeItems(): ScopeItem[] {
        const items: ScopeItem[] = [
            { name: 'multyx', typeString: 'Multyx' }
        ];
        const nodes = options.nodesMap ?? {};
        
        for (const id of options.allowedNodeIds ?? []) {
            const node = nodes[id];
            if (!node) continue;
            if (isNodeType(node, 'team')) {
                const nodeName = node.nodeName ?? 'Team';
                items.push({ name: nodeName, typeString: 'Team', uuid: node.nodeId });
            } else if (isNodeType(node, 'state') && !node.node.perClient) {
                items.push({ name: node.nodeName ?? 'State', typeString: 'State', uuid: node.nodeId });
            } else if (isNodeType(node, 'function')) {
                items.push({ name: node.nodeName ?? 'Function', typeString: 'Function', uuid: node.nodeId });
            } else if (isNodeType(node, 'signal')) {
                items.push({ name: node.nodeName ?? 'Signal', typeString: 'Signal', uuid: node.nodeId });
            } else if (isNodeType(node, 'display')) {
                items.push({ name: node.nodeName ?? 'Display', typeString: 'Display', uuid: node.nodeId });
            }
        }
        
        // Add context blocks from previous workflow nodes
        if (options.contextBlocks) {
            for (const context of options.contextBlocks) {
                items.push({ name: context.name, typeString: context.type });
            }
        }
        
        return items;
    }

    function setExtraLibs() {
        const scopeItems = computeScopeItems();
        let declarationString = BuildDeclarationString(scopeItems, options.nodesMap ?? {});
        
        // Add expression type validation if provided
        if (options.expressionType) {
            declarationString += `\n\n// Expression type validation\nconst __expressionResult: ${options.expressionType} = (() => { return (undefined as any) as ${options.expressionType}; })();`;
        }
        
        // Select the appropriate Multyx type declaration based on frontend flag
        const multyxTypeDecl = options.frontend ? MultyxClientTypeDeclaration : MultyxTypeDeclaration;
        
        const multyxFilePath = `file:///multyx${Math.random().toString(36).substring(2, 15)}.d.ts`;
        const filePath = `file:///globals${Math.random().toString(36).substring(2, 15)}.d.ts`;
        const extraLibs = [
            { content: multyxTypeDecl, filePath: multyxFilePath },
            { content: declarationString, filePath: filePath }
        ];
        monaco.languages.typescript.typescriptDefaults.setExtraLibs(extraLibs);
    }

    setExtraLibs();

    return {
        update: (opts?: { 
            allowedNodeIds?: string[]; 
            nodesMap?: Record<string, WorkspaceNode>; 
            isAsync?: boolean;
            contextBlocks?: Array<{ name: string; type: string }>;
            expressionType?: string;
            frontend?: boolean;
        }) => {
            if (opts) {
                if (typeof opts.isAsync === 'boolean' && options.language === 'ts') {
                    const ignoreCodes = [1108];
                    if (opts.isAsync) ignoreCodes.push(1375, 1378);
                    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: ignoreCodes });
                }
                if (opts.allowedNodeIds) options.allowedNodeIds = opts.allowedNodeIds;
                if (opts.nodesMap) options.nodesMap = opts.nodesMap;
                if (opts.contextBlocks !== undefined) options.contextBlocks = opts.contextBlocks;
                if (opts.expressionType !== undefined) options.expressionType = opts.expressionType;
                if (opts.frontend !== undefined) options.frontend = opts.frontend;
            }
            setExtraLibs();
        }
    };
}

export function InlineCodeEditor({ codeUuid }: { codeUuid: string }) {
    const { state, editor } = useEditor();
    const darkModeRef = useRef(false);
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<Monaco | null>(null);
    const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);
    const [containerWidth, setContainerWidth] = useState(200);
    const [containerHeight, setContainerHeight] = useState(64);
    const isDarkMode = useDarkMode();

    const currentCode = state.codes[codeUuid];

    // Stop other global key listeners (e.g., preview/tester listeners) from swallowing spaces
    useEffect(() => {
        const handleSpace = (event: KeyboardEvent) => {
            if (event.code !== "Space" && event.key !== " ") return;
            if (!editorRef.current) return;
            if (!editorRef.current.hasTextFocus?.()) return;
            event.stopPropagation();
        };

        document.addEventListener("keydown", handleSpace, true);
        return () => document.removeEventListener("keydown", handleSpace, true);
    }, []);

    // Load code if not yet loaded
    useEffect(() => {
        if (currentCode && currentCode.code === null) {
            void editor.load(codeUuid);
        }
        if (!currentCode) {
            void editor.load(codeUuid);
        }
    }, [currentCode, codeUuid, editor]);

    // Track theme changes
    useEffect(() => {
        const updateTheme = () => {
            darkModeRef.current = document.documentElement.classList.contains("dark");
            if (monacoRef.current) {
                monacoRef.current.editor.setTheme(darkModeRef.current ? "nightowl" : "vs");
            }
        };
        const observer = new MutationObserver(updateTheme);
        observer.observe(document.documentElement, { attributes: true });
        updateTheme();
        return () => observer.disconnect();
    }, []);

    // Compute scope items for this script (includes previous context blocks)
    useEffect(() => {
        setScopeItems(GenerateScopeItems(codeUuid, state.nodes));
    }, [codeUuid, state.nodes]);

    // Helper to (re)inject declarations for scope/context
    const refreshExtraLibs = useCallback(() => {
        if (!monacoRef.current) return;
        const declarationString = BuildDeclarationString(scopeItems, state.nodes);
        const multyxFilePath = `file:///multyx${Math.random().toString(36).substring(2, 15)}.d.ts`;
        const globalsFilePath = `file:///globals${Math.random().toString(36).substring(2, 15)}.d.ts`;

        monacoRef.current.languages.typescript.typescriptDefaults.setExtraLibs([
            { content: MultyxTypeDeclaration, filePath: multyxFilePath },
            { content: declarationString, filePath: globalsFilePath }
        ]);
    }, [scopeItems, state.nodes]);

    useEffect(() => {
        refreshExtraLibs();
    }, [refreshExtraLibs]);

    // Update diagnostics for async/return use
    useEffect(() => {
        if (!monacoRef.current || !currentCode) return;
        if (currentCode.language !== "ts") return;
        const ignoreCodes = [1108]; // allow return outside function
        if (currentCode.async) {
            ignoreCodes.push(1375, 1378); // allow await outside async
        }
        monacoRef.current.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
            diagnosticCodesToIgnore: ignoreCodes
        });
    }, [currentCode]);

    // Resize based on content width/height
    const measureSize = useCallback(() => {
        const instance = editorRef.current;
        const monaco = monacoRef.current;

        const codeText = currentCode?.code ?? "";
        const lines = codeText.split("\n");
        const longestLineChars = lines.reduce((max, line) => Math.max(max, line.length), 0);

        const charWidth = (() => {
            if (!instance || !monaco) return 8;
            const fontInfo = instance.getOption(monaco.editor.EditorOption.fontInfo) as { typicalHalfwidthCharacterWidth?: number } | undefined;
            return fontInfo?.typicalHalfwidthCharacterWidth ?? 8;
        })();

        const contentWidth = instance?.getContentWidth?.() ?? longestLineChars * charWidth;
        const fallbackWidth = Math.max(longestLineChars * charWidth, contentWidth);
        const nextWidth = Math.min(800, Math.max(200, fallbackWidth + 32));

        const contentHeight = instance?.getContentHeight?.() ?? Math.max(1, lines.length) * 20;
        const paddingTopBottom = 16; // matches editor padding top+bottom
        const nextHeight = Math.max(40, contentHeight + paddingTopBottom);

        setContainerWidth(nextWidth);
        setContainerHeight(nextHeight);

        if (instance) {
            instance.layout({ width: nextWidth, height: nextHeight });
        }
    }, [currentCode?.code]);

    useEffect(() => {
        measureSize();
    }, [measureSize, currentCode?.code]);

    const monacoMount = (editorInstance: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        const code = state.codes[codeUuid];

        monaco.editor.defineTheme('nightowl', nightOwl as editor.IStandaloneThemeData);
        darkModeRef.current = document.documentElement.classList.contains("dark");
        monaco.editor.setTheme(darkModeRef.current ? "nightowl" : "vs");

        monacoRef.current = monaco;
        editorRef.current = editorInstance;

        monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
            allowJs: true,
            checkJs: true,
            allowNonTsExtensions: true,
            target: monaco.languages.typescript.ScriptTarget.ES2020,
            module: monaco.languages.typescript.ModuleKind.ESNext,
        });

        if (code?.language === "ts") {
            const ignoreCodes = [1108];
            if (code.async) ignoreCodes.push(1375, 1378);
            monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: ignoreCodes });
            setupMultyxMarkerFilter(editorInstance, monaco);
        }

        // Style adjustments for inline usage
        const domNode = editorInstance.getDomNode();
        if (domNode) {
            domNode.style.borderRadius = "0.5rem";
            domNode.style.overflow = "hidden";
            domNode.style.paddingLeft = "8px";
            domNode.style.paddingRight = "8px";
        }

        editorInstance.updateOptions({
            padding: { top: 8, bottom: 8 },
        });

        refreshExtraLibs();
        measureSize();

        const contentListener = editorInstance.onDidContentSizeChange(() => {
            measureSize();
        });

        return () => contentListener.dispose();
    };

    if (!currentCode || currentCode.code === null) {
        return (
            <div
                className="flex items-center justify-center rounded-md border border-slate-200/60 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/40"
                style={{ minWidth: 200, maxWidth: 1000, width: containerWidth }}
            >
                <Spinner size={20} className="text-m-primary" />
            </div>
        );
    }

    return (
        <div
            className="rounded-md border border-slate-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-950 shadow-sm"
            style={{ minWidth: 200, maxWidth: 800, width: containerWidth }}
        >
            <Editor
                className="shadow-transparent !z-0 w-full h-full"
                height={containerHeight}
                path={`file:///scripts/${codeUuid}.ts`}
                theme={darkModeRef.current ? "nightowl" : "vs"}
                options={{
                    minimap: { enabled: false },
                    lineNumbers: "off",
                    glyphMargin: false,
                    folding: false,
                    renderLineHighlight: "none",
                    scrollBeyondLastLine: false,
                    wordWrap: "off",
                    automaticLayout: true,
                    overviewRulerLanes: 0,
                    padding: { top: 8, bottom: 8 },
                    scrollbar: {
                        vertical: "hidden",
                        horizontal: containerWidth >= 800 ? "auto" : "hidden",
                        verticalScrollbarSize: 0,
                        horizontalScrollbarSize: 6,
                        useShadows: false,
                    },
                    lineDecorationsWidth: 0,
                    lineNumbersMinChars: 0,
                }}
                language={
                    currentCode.language === "ts" ? "typescript"
                        : currentCode.language === "js" ? "javascript"
                        : currentCode.language === "html" ? "html"
                        : "css"
                }
                value={currentCode.code ?? ""}
                onMount={monacoMount}
                onChange={(code) => {
                    if (currentCode && code !== undefined) {
                        currentCode.code = code;
                        measureSize();
                    }
                }}
            />
        </div>
    );
}

export default function CodeEditor({ selectedCodeUuid, frontend = false }: { selectedCodeUuid: string; frontend?: boolean }) {
    const { state, editor } = useEditor();
    const darkModeRef = useRef(false); // Theme of the editor
    const isDarkMode = useDarkMode();
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<Monaco | null>(null);
    const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);
    const [frontendScopeItems, setFrontendScopeItems] = useState<FrontendScopeItem[]>([]);
    const [addNodesDialogOpen, setAddNodesDialogOpen] = useState(false);

    // Stop other global key listeners (e.g., preview/tester listeners) from swallowing spaces
    useEffect(() => {
        const handleSpace = (event: KeyboardEvent) => {
            if (event.code !== "Space" && event.key !== " ") return;
            if (!editorRef.current) return;
            if (!editorRef.current.hasTextFocus?.()) return;
            event.stopPropagation();
        };

        // Capture phase so we block downstream listeners that might call preventDefault
        document.addEventListener("keydown", handleSpace, true);
        return () => document.removeEventListener("keydown", handleSpace, true);
    }, []);

    // Helper function to get the current code, handling both direct lookup and currentNode lookup
    const getCurrentCode = useCallback((): WorkspaceCode | null => {
        // If selectedCodeUuid is provided, try to get it directly from state.codes first
        if (selectedCodeUuid && state.codes[selectedCodeUuid]) {
            return state.codes[selectedCodeUuid];
        }
        
        // Otherwise, try to get codes from currentNode
        if (state.currentNode) {
            const codes = getAllCodes(state.currentNode);
            if (selectedCodeUuid) {
                const selectedCode = codes.find(c => c.uuid === selectedCodeUuid);
                if (selectedCode) return state.codes[selectedCode.uuid] ?? null;
            }
            if (codes[0]) {
                return state.codes[codes[0].uuid] ?? null;
            }
        }
        
        return null;
    }, [selectedCodeUuid, state.codes, state.currentNode]);

    // Update the theme when the user toggles dark mode
    useEffect(() => {
        const observer = new MutationObserver(() => {
            darkModeRef.current = document.documentElement.classList.contains("dark");
            editorRef.current?.updateOptions({
                theme: darkModeRef.current ? "nightowl" : "vs"
            });
        });
        observer.observe(document.documentElement, { attributes: true });
    }, []);

    // When file is changing, update the current code and scope items
    useEffect(() => {
        // If a specific code is selected, check if it needs to be loaded
        if (selectedCodeUuid && state.codes[selectedCodeUuid]?.code === null) {
            void editor.load(selectedCodeUuid);
            return;
        }

        // Otherwise, if currentNode is set, check codes from that node
        if(!state.currentNode) {
            setScopeItems([]);
            return;
        }

        // Get the codes from the current node
        const node = state.currentNode;
        const codes = getAllCodes(node);
        
        // If a specific code is selected, load it
        const selectedCode = codes.find(c => c.uuid === selectedCodeUuid);
        if (selectedCode && state.codes[selectedCode.uuid]?.code === null) {
            void editor.load(selectedCode.uuid);
        }
    }, [state.currentNode, editor, selectedCodeUuid, state.codes]);
    
    // When the code changes, update the scope items
    const params = (state.currentNode as WorkspaceNode<"function">)?.node?.parameters;
    useEffect(() => {
        const currentCode = getCurrentCode();
        
        if (!currentCode) {
            setScopeItems([]);
            setFrontendScopeItems([]);
            return;
        }

        if (frontend) {
            // Generate frontend scope items from code references
            setFrontendScopeItems(GenerateFrontendScopeItems(
                currentCode.uuid,
                state.nodes,
                state.codes
            ));
            setScopeItems([]);
        } else {
            // Generate backend scope items
            setScopeItems(GenerateScopeItems(
                currentCode.uuid,
                state.nodes
            ));
            setFrontendScopeItems([]);
        }

    }, [state.nodes, state.currentNode, params, selectedCodeUuid, state.codes, frontend, getCurrentCode]);

    // Create a dependency that captures schema content of all scoped nodes
    const scopedNodeSchemas = scopeItems
        .map(item => {
            if (!item.uuid) return "";
            const node = state.nodes[item.uuid];
            if (!node) return "";

            if (node.nodeType === "team" && "schema" in node.node) {
                return node.node.schema ?? "";
            }

            if (node.nodeType === "client" && "schema" in node.node) {
                return node.node.schema ?? "";
            }

            return "";
        })
        .join("|");

    // Rebuild the type definitions when the scope items or scoped node schemas change
    useEffect(() => {
        if(!monacoRef.current) return;

        if (frontend) {
            // For frontend code, inject Multyx client declaration and frontend scope items
            const frontendDeclarationString = BuildFrontendDeclarationString(frontendScopeItems);
            const multyxFilePath = `file:///multyx${Math.random().toString(36).substring(2, 15)}.d.ts`;
            const globalsFilePath = `file:///globals${Math.random().toString(36).substring(2, 15)}.d.ts`;
            
            const extraLibs = [
                { content: MultyxClientTypeDeclaration, filePath: multyxFilePath },
                { content: frontendDeclarationString, filePath: globalsFilePath }
            ];
            
            // Set for both JavaScript and TypeScript since frontend code can be either
            monacoRef.current.languages.typescript.javascriptDefaults.setExtraLibs(extraLibs);
            monacoRef.current.languages.typescript.typescriptDefaults.setExtraLibs(extraLibs);
        } else {
            // For backend code, inject both Multyx and scope declarations
            const declarationString = BuildDeclarationString(scopeItems, state.nodes);
            const multyxFilePath = `file:///multyx${Math.random().toString(36).substring(2, 15)}.d.ts`;
            const globalsFilePath = `file:///globals${Math.random().toString(36).substring(2, 15)}.d.ts`;
            
            // Remove previous library
            monacoRef.current.languages.typescript.typescriptDefaults.setExtraLibs([
                { content: MultyxTypeDeclaration, filePath: multyxFilePath },
                { content: declarationString, filePath: globalsFilePath }
            ]);
        }
    }, [scopeItems, scopedNodeSchemas, state.nodes, frontend, frontendScopeItems]);

    // Update TypeScript diagnostics when async setting changes
    useEffect(() => {
        if(!monacoRef.current) return;

        const currentCode = getCurrentCode();
        if (!currentCode || currentCode.language !== "ts") return;

        const ignoreCodes = [1108]; // "return outside function" error
        if(currentCode.async) {
            ignoreCodes.push(1375, 1378); // "await expressions are only allowed within async functions"
        }
        monacoRef.current.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: ignoreCodes });
    }, [state.currentNode, state.codes, selectedCodeUuid, getCurrentCode]);

    // When the editor is mounted, add multyx autofill and type definitions
    const monacoMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        const currentCode = getCurrentCode();

        // Ignore specific TypeScript errors based on code settings
        if(currentCode?.language == "ts") {
            const ignoreCodes = [1108]; // "return outside function" error
            if(currentCode?.async) {
                ignoreCodes.push(1375); // "await expressions are only allowed within async functions"
            }
            monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: ignoreCodes });
        }

        // Set the theme
        monaco.editor.defineTheme('nightowl', nightOwl as editor.IStandaloneThemeData);
        darkModeRef.current = document.documentElement.classList.contains("dark");
        monaco.editor.setTheme(darkModeRef.current ? "nightowl" : "vs");

        // Store monaco and editor references for useEffects above
        monacoRef.current = monaco;
        editorRef.current = editor;

        // Setup MultyX marker filter to suppress specific TypeScript errors
        if(currentCode?.language == "ts") {
            setupMultyxMarkerFilter(editor, monaco);
        }
        
        // Generate scope items on mount
        const codeForScope = getCurrentCode();
        if(codeForScope) {
            if (frontend) {
                setFrontendScopeItems(GenerateFrontendScopeItems(
                    codeForScope.uuid,
                    state.nodes,
                    state.codes
                ));
            } else {
            setScopeItems(GenerateScopeItems(
                codeForScope.uuid,
                state.nodes
            ));
            }
        }
    }

    // Add browser compatibility for JavaScript
    useEffect(() => {
        if(!monacoRef.current) return;

        monacoRef.current.languages.typescript.javascriptDefaults.setCompilerOptions({
            allowJs: true,
            checkJs: true,
            allowNonTsExtensions: true, 
            target: monacoRef.current.languages.typescript.ScriptTarget.ES2020,
            module: monacoRef.current.languages.typescript.ModuleKind.ESNext,
        });
    }, []);

    // Render the sidebar
    return (<div id="code-editor" className="h-full w-full flex flex-col gap-0">
        {/* Display the variables in scope */}
        <div className="w-full h-10 bg-m-primary-light/20 border-b border-m-primary-light/50 overflow-hidden">
            <div className="flex flex-row items-center h-full">
                {/* Settings Button - Fixed on the left (only for backend) */}
                {!frontend && (
                    <div className="flex-shrink-0 px-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="aspect-square hover:bg-m-primary-light/20"
                                >
                                    <SettingsIcon className="w-3 h-3" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                                <DropdownMenuItem 
                                    className="flex items-center justify-between cursor-pointer"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        const currentCode = getCurrentCode();
                                        if (currentCode) {
                                            // Update code directly in state (mutable reference)
                                            currentCode.async = !currentCode.async;
                                        }
                                    }}
                                >
                                    <span>Async</span>
                                    <Checkbox 
                                        checked={getCurrentCode()?.async ?? false}
                                    />
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                )}
                
                {/* Scrollable references area */}
                <ScrollArea id="code-editor-references" className="flex-1 min-w-0">
                    <div className="flex flex-row items-center gap-2 px-2">
                        {frontend ? (
                            // Frontend scope items
                            <>
                                {frontendScopeItems.map((scopeItem, index) => (
                                    <FrontendScopeItem 
                                        key={index} 
                                        item={scopeItem}
                                        onRemove={scopeItem.removable ? () => {
                                            // Remove from scope items
                                            setFrontendScopeItems(prev => prev.filter((_, i) => i !== index));
                                            
                                            // Remove from code references
                                            const currentCode = getCurrentCode();
                                            if (currentCode && scopeItem.uuid) {
                                                const newReferences = currentCode.references.filter(ref => ref !== scopeItem.uuid);
                                                editor.updateCodeReferences(currentCode.uuid, newReferences);
                                            }
                                        } : undefined}
                                    />
                                ))}
                                <Button 
                                    id="add-frontend-scope-item-button"
                                    variant="ghost" 
                                    size="sm" 
                                    className="hover:bg-m-primary-light/20"
                                    onClick={() => setAddNodesDialogOpen(true)}
                                >
                                    <PlusIcon className="w-3 h-3" />
                                </Button>
                            </>
                        ) : (
                            // Backend scope items
                            <>
                                {scopeItems.map((scopeItem, index) => {
                                    // Get current code to check references
                                    const currentCode = getCurrentCode();
                                    
                                    // Check if this item is removable (has uuid and is in references)
                                    const isRemovable = Boolean(scopeItem.uuid && currentCode?.references?.includes(scopeItem.uuid));
                                    
                                    return (
                                        <ScopeItem 
                                            key={index} 
                                            item={scopeItem} 
                                            isRemovable={isRemovable}
                                            onRemove={isRemovable ? () => {
                                                // Remove from scope items
                                                setScopeItems(prev => prev.filter((_, i) => i !== index));
                                                
                                                // Remove from code references
                                                if (currentCode && scopeItem.uuid) {
                                                    const newReferences = currentCode.references.filter(ref => ref !== scopeItem.uuid);
                                                    editor.updateCodeReferences(currentCode.uuid, newReferences);
                                                }
                                            } : undefined}
                                        />
                                    );
                                })}
                            </>
                        )}
                    </div>
                    <ScrollBar orientation="horizontal" className="h-1" />
                </ScrollArea>
            </div>
        </div>

        {/* Display the code editor */}
        {(() => {
            const currentCode = getCurrentCode();
            const isCodeLoading = currentCode && currentCode.code === null && selectedCodeUuid === state.activeComponentId;
            
            // Show loading spinner if code is loading and this is the active component
            if (isCodeLoading) {
                return (
                    <div className={`flex-1 w-full h-full flex items-center justify-center ${isDarkMode ? "bg-m-primary-blueshift" : "bg-white"}`}>
                        <Spinner size={48} className="text-m-primary" />
                    </div>
                );
            }
            
            return currentCode ? (
                <Editor
                    className="shadow-transparent !z-0 flex-1 w-full h-full"
                    theme={darkModeRef.current ? "nightowl" : "vs"}
                    options={{
                        minimap: {
                            enabled: false
                        }
                    }}
                    language={currentCode?.language == "ts" ? "typescript" : currentCode?.language == "js" ? "javascript" : currentCode?.language == "html" ? "html" : "css"}
                    value={currentCode?.code ?? ""}
                    onMount={monacoMount}
                    onChange={code => {
                        if (currentCode && code !== undefined) {
                            // Update code directly in state (mutable reference)
                            currentCode.code = code;
                        }
                    }}
                />
            ) : (
                <div className="flex flex-col items-center justify-center h-full w-full">
                    <h1 className="text-2xl font-bold">No code selected</h1>
                    <p className="text-sm text-gray-500">Select a code to edit</p>
                </div>
            );
        })()}

        {/* Add Nodes to Scope Dialog - only for frontend/display codes */}
        {frontend && (
            <AddFrontendScopeItemsDialog
                isOpen={addNodesDialogOpen}
                setIsOpen={setAddNodesDialogOpen}
                scopeItems={frontendScopeItems}
                onAddItem={(item) => {
                    // Add to scope items
                    setFrontendScopeItems(prev => [...prev, item]);
                    
                    // Add to code references if the item has a uuid
                    if (item.uuid) {
                    const currentCode = getCurrentCode();
                        if (currentCode) {
                            editor.updateCodeReferences(currentCode.uuid, [...currentCode.references, item.uuid]);
                        }
                    }
                }}
            />
        )}
    </div>);
}