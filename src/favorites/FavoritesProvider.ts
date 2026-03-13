import * as vscode from "vscode";
import { FavoritesStore, Scope } from "./FavoritesStore";
import { FavoriteGroupItem } from "./FavoriteGroupItem";
import { FavoriteFileItem } from "./FavoriteFileItem";
import { fileExists, getFileName } from "../utils/pathUtils";

export type FavTreeItem = FavoriteGroupItem | FavoriteFileItem;

type SortOrder = "manual" | "name";

export class FavoritesProvider
  implements vscode.TreeDataProvider<FavTreeItem>
{
  private readonly _onDidChangeTreeData =
    new vscode.EventEmitter<FavTreeItem | undefined | void>();
  public readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private readonly workspaceGroup = new FavoriteGroupItem("workspace");
  private readonly globalGroup = new FavoriteGroupItem("global");

  private fileItems: FavoriteFileItem[] = [];

  constructor(private readonly store: FavoritesStore) {
    store.onDidChange(() => this.refresh());
  }

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: FavTreeItem): vscode.TreeItem {
    return element;
  }

  getParent(element: FavTreeItem): FavTreeItem | undefined {
    if (element instanceof FavoriteFileItem) {
      return element.scope === "workspace"
        ? this.workspaceGroup
        : this.globalGroup;
    }
    return undefined;
  }

  async getChildren(element?: FavTreeItem): Promise<FavTreeItem[]> {
    if (!element) {
      this.fileItems = [];
      return [this.workspaceGroup, this.globalGroup];
    }

    if (element instanceof FavoriteGroupItem) {
      return this.buildFileItems(element.scope);
    }

    return [];
  }

  findItemByUri(uri: vscode.Uri): FavoriteFileItem | undefined {
    const uriStr = uri.toString();
    return this.fileItems.find((item) => item.uri.toString() === uriStr);
  }

  private async buildFileItems(scope: Scope): Promise<FavoriteFileItem[]> {
    const uris = this.store.getAll(scope);
    const existenceChecks = await Promise.all(
      uris.map((uri) => fileExists(uri))
    );

    const items = uris.map(
      (uri, i) => new FavoriteFileItem(uri, scope, !existenceChecks[i])
    );

    const sortOrder = vscode.workspace
      .getConfiguration("favoriteFiles")
      .get<SortOrder>("sortOrder", "manual");

    if (sortOrder === "name") {
      items.sort((a, b) => {
        const nameA = getFileName(a.uri).toLowerCase();
        const nameB = getFileName(b.uri).toLowerCase();
        return nameA.localeCompare(nameB);
      });
    }

    this.fileItems.push(...items);
    return items;
  }

  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}
