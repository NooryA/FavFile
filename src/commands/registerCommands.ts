import * as vscode from "vscode";
import { FavoritesStore, Scope } from "../favorites/FavoritesStore";
import { FavoritesProvider, FavTreeItem } from "../favorites/FavoritesProvider";
import { FavoriteFileItem } from "../favorites/FavoriteFileItem";
import { isSupportedUri } from "../utils/pathUtils";

export function registerCommands(
  context: vscode.ExtensionContext,
  store: FavoritesStore,
  provider: FavoritesProvider,
  treeView: vscode.TreeView<FavTreeItem>
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "favoriteFiles.addToWorkspace",
      (uri?: vscode.Uri) => addFavorite(store, "workspace", uri)
    ),

    vscode.commands.registerCommand(
      "favoriteFiles.addToGlobal",
      (uri?: vscode.Uri) => addFavorite(store, "global", uri)
    ),

    vscode.commands.registerCommand(
      "favoriteFiles.removeFavorite",
      (item?: FavoriteFileItem) => removeFavorite(store, item)
    ),

    vscode.commands.registerCommand(
      "favoriteFiles.openFavorite",
      (item: FavoriteFileItem) => openFavorite(item)
    ),

    vscode.commands.registerCommand(
      "favoriteFiles.revealInExplorer",
      (item: FavoriteFileItem) => revealInExplorer(item)
    ),

    vscode.commands.registerCommand(
      "favoriteFiles.revealActiveInFavorites",
      () => revealActiveInFavorites(store, provider, treeView)
    ),

    vscode.commands.registerCommand("favoriteFiles.refresh", () =>
      provider.refresh()
    )
  );
}

async function addFavorite(
  store: FavoritesStore,
  scope: Scope,
  uri?: vscode.Uri
): Promise<void> {
  const target = uri ?? vscode.window.activeTextEditor?.document.uri;

  if (!target) {
    vscode.window.showWarningMessage(
      "Favorite Files: No file to add."
    );
    return;
  }

  if (!isSupportedUri(target)) {
    vscode.window.showWarningMessage(
      "Favorite Files: This resource type cannot be favorited."
    );
    return;
  }

  const added = await store.add(scope, target);
  if (!added) {
    vscode.window.showInformationMessage(
      `Favorite Files: Already in ${scope} favorites.`
    );
  }
}

async function removeFavorite(
  store: FavoritesStore,
  item?: FavoriteFileItem
): Promise<void> {
  if (item) {
    await store.remove(item.scope, item.uri);
    return;
  }

  const uri = vscode.window.activeTextEditor?.document.uri;
  if (!uri) {
    vscode.window.showWarningMessage(
      "Favorite Files: No active file to remove."
    );
    return;
  }

  const scope = store.containsInAny(uri);
  if (scope) {
    await store.remove(scope, uri);
    // Also remove from the other scope if present
    const other: Scope = scope === "workspace" ? "global" : "workspace";
    if (store.contains(other, uri)) {
      await store.remove(other, uri);
    }
  } else {
    vscode.window.showWarningMessage(
      "Favorite Files: Current file is not in favorites."
    );
  }
}

async function openFavorite(item: FavoriteFileItem): Promise<void> {
  try {
    await vscode.window.showTextDocument(item.uri, { preview: false });
  } catch {
    vscode.window.showWarningMessage(
      `Favorite Files: Could not open "${item.label}". The file may have been moved or deleted.`
    );
  }
}

async function revealInExplorer(item: FavoriteFileItem): Promise<void> {
  try {
    await vscode.commands.executeCommand("revealInExplorer", item.uri);
  } catch {
    vscode.window.showWarningMessage(
      "Favorite Files: Could not reveal file in Explorer."
    );
  }
}

async function revealActiveInFavorites(
  store: FavoritesStore,
  provider: FavoritesProvider,
  treeView: vscode.TreeView<FavTreeItem>
): Promise<void> {
  const uri = vscode.window.activeTextEditor?.document.uri;

  if (!uri) {
    vscode.window.showWarningMessage(
      "Favorite Files: No active file to reveal."
    );
    return;
  }

  if (!store.containsInAny(uri)) {
    vscode.window.showInformationMessage(
      "Favorite Files: Active file is not in favorites."
    );
    return;
  }

  await provider.getChildren();
  const item = provider.findItemByUri(uri);
  if (item) {
    await treeView.reveal(item, {
      select: true,
      focus: true,
      expand: true,
    });
  }
}
