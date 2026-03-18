import * as vscode from "vscode";
import { Scope } from "./FavoritesStore";
import { getFileName, getRelativePath } from "../utils/pathUtils";

export class FavoriteFolderItem extends vscode.TreeItem {
  public readonly uri: vscode.Uri;
  public readonly scope: Scope;
  public readonly kind: "folder" = "folder";

  constructor(uri: vscode.Uri, scope: Scope, missing: boolean) {
    const folderName = getFileName(uri);
    super(folderName, vscode.TreeItemCollapsibleState.None);

    this.uri = uri;
    this.scope = scope;
    this.id = `favFolder:${scope}:${uri.toString()}`;
    this.tooltip = uri.fsPath || uri.toString();

    const showRelative = vscode.workspace
      .getConfiguration("favoriteFiles")
      .get<boolean>("showRelativePath", true);

    if (missing) {
      this.description = "(missing)";
      this.iconPath = new vscode.ThemeIcon(
        "warning",
        new vscode.ThemeColor("list.warningForeground")
      );
      this.contextValue = "favoriteFolderMissing";
    } else {
      this.description = showRelative ? getRelativePath(uri) : undefined;
      this.resourceUri = uri;
      this.contextValue = "favoriteFolder";
      this.iconPath = new vscode.ThemeIcon("folder");
    }

    this.command = {
      command: "favoriteFiles.openFavorite",
      title: "Open Favorite Folder",
      arguments: [this],
    };
  }
}

