import * as vscode from "vscode";
import { FavoritesStore } from "./favorites/FavoritesStore";
import { FavoritesProvider } from "./favorites/FavoritesProvider";
import { registerCommands } from "./commands/registerCommands";

export function activate(context: vscode.ExtensionContext): void {
  const store = new FavoritesStore(context);
  const provider = new FavoritesProvider(store);

  const treeView = vscode.window.createTreeView("favoriteFiles", {
    treeDataProvider: provider,
    showCollapseAll: true,
  });

  registerCommands(context, store, provider, treeView);

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("favoriteFiles")) {
        provider.refresh();
      }
    })
  );

  context.subscriptions.push(treeView, store, provider);
}

export function deactivate(): void {
  // Cleanup handled by disposables registered in activate
}
