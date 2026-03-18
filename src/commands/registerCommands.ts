import * as vscode from "vscode";
import { FavoriteKind, FavoritesStore, Scope } from "../favorites/FavoritesStore";
import { FavoritesProvider, FavTreeItem } from "../favorites/FavoritesProvider";
import { FavoriteFileItem } from "../favorites/FavoriteFileItem";
import { FavoriteFolderItem } from "../favorites/FavoriteFolderItem";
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
      (item?: FavoriteFileItem | FavoriteFolderItem) =>
        removeFavorite(store, item)
    ),

    vscode.commands.registerCommand(
      "favoriteFiles.openFavorite",
      (item: FavoriteFileItem | FavoriteFolderItem) => openFavorite(item)
    ),

    vscode.commands.registerCommand(
      "favoriteFiles.revealInExplorer",
      (item: FavoriteFileItem | FavoriteFolderItem) =>
        revealInExplorer(item)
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
      "FavFile: No resource to add."
    );
    return;
  }

  if (!isSupportedUri(target)) {
    vscode.window.showWarningMessage(
      "FavFile: This resource type cannot be favorited."
    );
    return;
  }

  const kind = await resolveKind(target);
  const added = await store.add(scope, target, kind);
  if (!added) {
    vscode.window.showInformationMessage(
      `FavFile: Already in ${scope} favorites.`
    );
  }
}

async function removeFavorite(
  store: FavoritesStore,
  item?: FavoriteFileItem | FavoriteFolderItem
): Promise<void> {
  if (item) {
    await store.remove(item.scope, item.uri, item.kind);
    return;
  }

  const uri = vscode.window.activeTextEditor?.document.uri;
  if (!uri) {
    vscode.window.showWarningMessage(
      "FavFile: No active resource to remove."
    );
    return;
  }

  const scope = store.containsInAny(uri);
  if (scope) {
    await store.remove(scope, uri);
    // Also remove from the other scope if present
    const other: Scope = scope === "workspace" ? "global" : "workspace";
    if (
      store.contains(other, uri, "file") ||
      store.contains(other, uri, "folder")
    ) {
      await store.remove(other, uri);
    }
  } else {
    vscode.window.showWarningMessage(
      "FavFile: Current file is not in favorites."
    );
  }
}

async function openFavorite(
  item: FavoriteFileItem | FavoriteFolderItem
): Promise<void> {
  try {
    if (item instanceof FavoriteFolderItem) {
      await vscode.commands.executeCommand(
        "revealInExplorer",
        item.uri
      );
      return;
    }

    await vscode.window.showTextDocument(item.uri, { preview: false });
  } catch {
    vscode.window.showWarningMessage(
      `FavFile: Could not open "${item.label}". The file may have been moved or deleted.`
    );
  }
}

async function revealInExplorer(
  item: FavoriteFileItem | FavoriteFolderItem
): Promise<void> {
  try {
    await vscode.commands.executeCommand("revealInExplorer", item.uri);
  } catch {
    vscode.window.showWarningMessage(
      "FavFile: Could not reveal resource in Explorer."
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
      "FavFile: No active file to reveal."
    );
    return;
  }

  if (!store.containsInAny(uri)) {
    vscode.window.showInformationMessage(
      "FavFile: Active file is not in favorites."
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

async function resolveKind(uri: vscode.Uri): Promise<FavoriteKind> {
  try {
    const stat = await vscode.workspace.fs.stat(uri);
    return stat.type === vscode.FileType.Directory ? "folder" : "file";
  } catch {
    // If it doesn't exist, fall back to file so behavior stays compatible.
    return "file";
  }
}
