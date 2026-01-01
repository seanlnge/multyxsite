"use client";

/**
 * Code functionality has been intentionally removed from the reducer layer for now.
 * This module remains (and can be rebuilt later) but currently renders a placeholder
 * so the app compiles without `state.codes` / code upload support.
 */

import type { ReactNode } from "react";
import type { Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import type { WorkspaceNode } from "../reducer/types";

type Language = "ts" | "js" | "html" | "css";

/**
 * Minimal stub used by `SingleLineCodeEditor`.
 * The real Monaco type/declaration wiring will be reintroduced later.
 */
export function setupMultyxMonaco(
  _instance: editor.IStandaloneCodeEditor,
  _monaco: Monaco,
  _opts: {
    language: Language;
    isAsync?: boolean;
    allowedNodeIds?: string[];
    nodesMap?: Record<string, WorkspaceNode>;
    contextBlocks?: Array<{ name: string; type: string }>;
    expressionType?: string;
  },
) {
  return {
    update: (_next?: {
      allowedNodeIds?: string[];
      nodesMap?: Record<string, WorkspaceNode>;
      isAsync?: boolean;
      contextBlocks?: Array<{ name: string; type: string }>;
      expressionType?: string;
    }) => {
      // no-op (disabled)
    },
  };
}

export function InlineCodeEditor(_: { codeUuid: string }) {
  return (
    <div className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/30">
      Code editor is currently disabled.
    </div>
  );
}

export function CodePanel(_: { children?: ReactNode }) {
  return (
    <div className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/30">
      Code panel is currently disabled.
    </div>
  );
}


