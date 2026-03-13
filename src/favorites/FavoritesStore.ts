import * as vscode from "vscode";
import { normalizeUri } from "../utils/pathUtils";

const STORAGE_KEY = "favoriteFiles.uris";

export type Scope = "workspace" | "global";

export class FavoritesStore {
  private readonly _onDidChange = new vscode.EventEmitter<void>();
  public readonly onDidChange = this._onDidChange.event;

  constructor(private readonly context: vscode.ExtensionContext) {}

  private memento(scope: Scope): vscode.Memento {
    return scope === "global"
      ? this.context.globalState
      : this.context.workspaceState;
  }

  getAll(scope: Scope): vscode.Uri[] {
    const raw = this.memento(scope).get<string[]>(STORAGE_KEY, []);
    return raw.map((s) => vscode.Uri.parse(s));
  }

  contains(scope: Scope, uri: vscode.Uri): boolean {
    const key = normalizeUri(uri);
    const raw = this.memento(scope).get<string[]>(STORAGE_KEY, []);
    return raw.includes(key);
  }

  containsInAny(uri: vscode.Uri): Scope | null {
    if (this.contains("workspace", uri)) { return "workspace"; }
    if (this.contains("global", uri)) { return "global"; }
    return null;
  }

  async add(scope: Scope, uri: vscode.Uri): Promise<boolean> {
    const key = normalizeUri(uri);
    const raw = this.memento(scope).get<string[]>(STORAGE_KEY, []);

    if (raw.includes(key)) {
      return false;
    }

    raw.push(key);
    await this.memento(scope).update(STORAGE_KEY, raw);
    this._onDidChange.fire();
    return true;
  }

  async remove(scope: Scope, uri: vscode.Uri): Promise<boolean> {
    const key = normalizeUri(uri);
    const raw = this.memento(scope).get<string[]>(STORAGE_KEY, []);
    const index = raw.indexOf(key);

    if (index === -1) {
      return false;
    }

    raw.splice(index, 1);
    await this.memento(scope).update(STORAGE_KEY, raw);
    this._onDidChange.fire();
    return true;
  }

  async clear(scope: Scope): Promise<void> {
    await this.memento(scope).update(STORAGE_KEY, []);
    this._onDidChange.fire();
  }

  dispose(): void {
    this._onDidChange.dispose();
  }
}
