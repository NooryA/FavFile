import * as vscode from "vscode";
import { normalizeUri } from "../utils/pathUtils";

export type Scope = "workspace" | "global";
export type FavoriteKind = "file" | "folder";

const STORAGE_KEY_FILES = "favoriteFiles.uris";
const STORAGE_KEY_FOLDERS = "favoriteFolders.uris";

export class FavoritesStore {
  private readonly _onDidChange = new vscode.EventEmitter<void>();
  public readonly onDidChange = this._onDidChange.event;

  constructor(private readonly context: vscode.ExtensionContext) {}

  private storageKey(kind: FavoriteKind): string {
    return kind === "folder" ? STORAGE_KEY_FOLDERS : STORAGE_KEY_FILES;
  }

  private memento(scope: Scope): vscode.Memento {
    return scope === "global"
      ? this.context.globalState
      : this.context.workspaceState;
  }

  getAll(scope: Scope, kind: FavoriteKind = "file"): vscode.Uri[] {
    const raw = this.memento(scope).get<string[]>(
      this.storageKey(kind),
      []
    );
    return raw.map((s) => vscode.Uri.parse(s));
  }

  contains(
    scope: Scope,
    uri: vscode.Uri,
    kind: FavoriteKind = "file"
  ): boolean {
    const key = normalizeUri(uri);
    const raw = this.memento(scope).get<string[]>(
      this.storageKey(kind),
      []
    );
    return raw.includes(key);
  }

  containsInAny(uri: vscode.Uri): Scope | null {
    if (
      this.contains("workspace", uri, "file") ||
      this.contains("workspace", uri, "folder")
    ) {
      return "workspace";
    }
    if (
      this.contains("global", uri, "file") ||
      this.contains("global", uri, "folder")
    ) {
      return "global";
    }
    return null;
  }

  async add(
    scope: Scope,
    uri: vscode.Uri,
    kind: FavoriteKind = "file"
  ): Promise<boolean> {
    const key = normalizeUri(uri);
    const raw = this.memento(scope).get<string[]>(
      this.storageKey(kind),
      []
    );

    if (raw.includes(key)) {
      return false;
    }

    raw.push(key);
    await this.memento(scope).update(this.storageKey(kind), raw);
    this._onDidChange.fire();
    return true;
  }

  async remove(
    scope: Scope,
    uri: vscode.Uri,
    kind?: FavoriteKind
  ): Promise<boolean> {
    const key = normalizeUri(uri);
    const removeFrom = async (k: FavoriteKind): Promise<boolean> => {
      const raw = this.memento(scope).get<string[]>(
        this.storageKey(k),
        []
      );
      const index = raw.indexOf(key);
      if (index === -1) {
        return false;
      }
      raw.splice(index, 1);
      await this.memento(scope).update(this.storageKey(k), raw);
      return true;
    };

    if (kind) {
      const removed = await removeFrom(kind);
      if (removed) {
        this._onDidChange.fire();
      }
      return removed;
    }

    const removedFile = await removeFrom("file");
    const removedFolder = await removeFrom("folder");
    if (removedFile || removedFolder) {
      this._onDidChange.fire();
    }
    return removedFile || removedFolder;
  }

  async clear(scope: Scope): Promise<void> {
    await this.memento(scope).update(this.storageKey("file"), []);
    await this.memento(scope).update(this.storageKey("folder"), []);
    this._onDidChange.fire();
  }

  dispose(): void {
    this._onDidChange.dispose();
  }
}
