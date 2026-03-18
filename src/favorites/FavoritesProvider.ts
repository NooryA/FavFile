import * as vscode from "vscode";
import { FavoritesStore, Scope } from "./FavoritesStore";
import { FavoriteGroupItem } from "./FavoriteGroupItem";
import { FavoriteFileItem } from "./FavoriteFileItem";
import { FavoriteFolderItem } from "./FavoriteFolderItem";
import { fileExists, getFileName } from "../utils/pathUtils";

export type FavTreeItem =
  | FavoriteGroupItem
  | FavoriteFileItem
  | FavoriteFolderItem;
type FavLeafItem = FavoriteFileItem | FavoriteFolderItem;

type SortOrder = "manual" | "name";

export class FavoritesProvider
  implements vscode.TreeDataProvider<FavTreeItem>
{
  private readonly _onDidChangeTreeData =
    new vscode.EventEmitter<FavTreeItem | undefined | void>();
  public readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private readonly workspaceGroup = new FavoriteGroupItem("workspace");
  private readonly globalGroup = new FavoriteGroupItem("global");

  private favoriteItems: FavLeafItem[] = [];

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
    if (
      element instanceof FavoriteFileItem ||
      element instanceof FavoriteFolderItem
    ) {
      return element.scope === "workspace"
        ? this.workspaceGroup
        : this.globalGroup;
    }
    return undefined;
  }

  async getChildren(element?: FavTreeItem): Promise<FavTreeItem[]> {
    if (!element) {
      this.favoriteItems = [];
      return [this.workspaceGroup, this.globalGroup];
    }

    if (element instanceof FavoriteGroupItem) {
      return this.buildFavoriteItems(element.scope);
    }

    return [];
  }

  findItemByUri(uri: vscode.Uri): FavLeafItem | undefined {
    const uriStr = uri.toString();
    return this.favoriteItems.find((item) => item.uri.toString() === uriStr);
  }

  private async buildFavoriteItems(scope: Scope): Promise<FavLeafItem[]> {
    const [fileUris, folderUris] = await Promise.all([
      this.store.getAll(scope, "file"),
      this.store.getAll(scope, "folder"),
    ]);

    const [fileExistence, folderExistence] = await Promise.all([
      Promise.all(fileUris.map((uri) => fileExists(uri))),
      Promise.all(folderUris.map((uri) => fileExists(uri))),
    ]);

    const fileItems = fileUris.map(
      (uri, i) => new FavoriteFileItem(uri, scope, !fileExistence[i])
    );
    const folderItems = folderUris.map(
      (uri, i) =>
        new FavoriteFolderItem(uri, scope, !folderExistence[i])
    );

    const items: FavLeafItem[] = [...folderItems, ...fileItems];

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

    this.favoriteItems.push(...items);
    return items;
  }

  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}
