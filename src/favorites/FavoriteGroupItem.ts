import * as vscode from "vscode";
import { Scope } from "./FavoritesStore";

const GROUP_META: Record<Scope, { label: string; icon: string }> = {
  workspace: { label: "Workspace", icon: "folder-opened" },
  global: { label: "Global", icon: "globe" },
};

export class FavoriteGroupItem extends vscode.TreeItem {
  public readonly scope: Scope;

  constructor(scope: Scope) {
    const meta = GROUP_META[scope];
    super(meta.label, vscode.TreeItemCollapsibleState.Expanded);

    this.scope = scope;
    this.id = `favGroup:${scope}`;
    this.iconPath = new vscode.ThemeIcon(meta.icon);
    this.contextValue = "favoriteGroup";
  }
}
