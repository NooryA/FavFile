import * as vscode from "vscode";
import { Scope } from "./FavoritesStore";
import { getFileName, getRelativePath } from "../utils/pathUtils";

export class FavoriteFileItem extends vscode.TreeItem {
  public readonly uri: vscode.Uri;
  public readonly scope: Scope;
  public readonly kind: "file" = "file";

  constructor(uri: vscode.Uri, scope: Scope, missing: boolean) {
    const fileName = getFileName(uri);
    super(fileName, vscode.TreeItemCollapsibleState.None);

    this.uri = uri;
    this.scope = scope;
    this.id = `favFile:${scope}:${uri.toString()}`;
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
      this.contextValue = "favoriteFileMissing";
    } else {
      this.description = showRelative ? getRelativePath(uri) : undefined;
      this.resourceUri = uri;
      this.contextValue = "favoriteFile";
    }

    this.command = {
      command: "favoriteFiles.openFavorite",
      title: "Open Favorite File",
      arguments: [this],
    };
  }
}
