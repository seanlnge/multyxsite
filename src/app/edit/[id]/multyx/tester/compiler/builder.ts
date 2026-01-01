import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";

/**
 * Stubbed tester compiler.
 *
 * The workflow AST migration changed the workflow model; the tester/compiler
 * hasn’t been migrated yet. This placeholder keeps the app building.
 */
export class BuilderSuite {
  constructor(nodes: WorkspaceNode[], codes: Map<string, string>, gameId: number) {
    void nodes;
    void codes;
    void gameId;
  }

  Parse() {}
  GenerateBasisNodes() {}
  GenerateWorkflowNodes() {}
  GenerateDisplayNodes() {}

  GenerateBackendCodeForBrowser() {
    return `<html><body><pre>Tester compiler disabled.</pre></body></html>`;
  }

  GenerateFrontendCodeForBrowser() {
    return `<!doctype html><html><body><pre>Tester compiler disabled.</pre></body></html>`;
  }
}


