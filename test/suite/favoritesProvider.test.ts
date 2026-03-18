import * as assert from "assert";
import * as vscode from "vscode";
import type { FavoriteFileItem as FavoriteFileItemType } from "../../src/favorites/FavoriteFileItem";

class StubMemento implements vscode.Memento {
  private data = new Map<string, unknown>();

  keys(): readonly string[] {
    return [...this.data.keys()];
  }

  get<T>(key: string, defaultValue?: T): T {
    return (this.data.get(key) as T) ?? (defaultValue as T);
  }

  async update(key: string, value: unknown): Promise<void> {
    this.data.set(key, value);
  }
}

function makeStubContext(): vscode.ExtensionContext {
  return {
    globalState: new StubMemento(),
    workspaceState: new StubMemento(),
    subscriptions: [],
  } as unknown as vscode.ExtensionContext;
}

suite("FavoritesProvider", () => {
  let FavoritesStore: typeof import("../../src/favorites/FavoritesStore").FavoritesStore;
  let FavoritesProvider: typeof import("../../src/favorites/FavoritesProvider").FavoritesProvider;
  let FavoriteGroupItem: typeof import("../../src/favorites/FavoriteGroupItem").FavoriteGroupItem;
  let FavoriteFileItem: typeof import("../../src/favorites/FavoriteFileItem").FavoriteFileItem;
  let FavoriteFolderItem: typeof import("../../src/favorites/FavoriteFolderItem").FavoriteFolderItem;

  suiteSetup(async () => {
    FavoritesStore = (await import("../../src/favorites/FavoritesStore")).FavoritesStore;
    FavoritesProvider = (await import("../../src/favorites/FavoritesProvider")).FavoritesProvider;
    FavoriteGroupItem = (await import("../../src/favorites/FavoriteGroupItem")).FavoriteGroupItem;
    FavoriteFileItem = (await import("../../src/favorites/FavoriteFileItem")).FavoriteFileItem;
    FavoriteFolderItem = (await import("../../src/favorites/FavoriteFolderItem")).FavoriteFolderItem;
  });

  test("root returns two group items", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    const roots = await provider.getChildren();
    assert.strictEqual(roots.length, 2);
    assert.ok(roots[0] instanceof FavoriteGroupItem);
    assert.ok(roots[1] instanceof FavoriteGroupItem);
  });

  test("workspace group returns workspace favorites", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/foo/bar.ts"));
    const roots = await provider.getChildren();
    const wsChildren = await provider.getChildren(roots[0]);
    assert.strictEqual(wsChildren.length, 1);
  });

  test("global group returns global favorites", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("global", vscode.Uri.file("/foo/baz.ts"));
    const roots = await provider.getChildren();
    const globalChildren = await provider.getChildren(roots[1]);
    assert.strictEqual(globalChildren.length, 1);
  });

  test("scopes are independent in tree", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/ws.ts"));
    await store.add("global", vscode.Uri.file("/gl.ts"));

    const roots = await provider.getChildren();
    const ws = await provider.getChildren(roots[0]);
    const gl = await provider.getChildren(roots[1]);
    assert.strictEqual(ws.length, 1);
    assert.strictEqual(gl.length, 1);
  });

  test("getTreeItem returns the same item", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    const roots = await provider.getChildren();
    const treeItem = provider.getTreeItem(roots[0]);
    assert.strictEqual(treeItem, roots[0]);
  });

  test("file items have correct label from filename", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/project/src/myFile.ts"));
    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);
    assert.strictEqual(children[0].label, "myFile.ts");
  });

  test("file items have a tooltip", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/project/src/myFile.ts"));
    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);
    assert.ok(
      typeof children[0].tooltip === "string" &&
        children[0].tooltip.length > 0
    );
  });

  test("file items have a click command", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/foo/click.ts"));
    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);
    assert.ok(children[0].command);
    assert.strictEqual(children[0].command?.command, "favoriteFiles.openFavorite");
  });

  test("folder items have correct label from folder name", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/project/src"), "folder");
    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);

    assert.ok(children[0] instanceof FavoriteFolderItem);
    assert.strictEqual(children[0].label, "src");
  });

  test("getParent returns group for folder items", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/fooFolder"), "folder");
    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);
    const parent = provider.getParent(children[0]);

    assert.strictEqual(parent, roots[0]);
  });

  test("getParent returns group for file items", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/foo.ts"));
    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);
    const parent = provider.getParent(children[0]);
    assert.strictEqual(parent, roots[0]);
  });

  test("getParent returns undefined for group items", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    const roots = await provider.getChildren();
    assert.strictEqual(provider.getParent(roots[0]), undefined);
  });

  test("findItemByUri returns matching item", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    const uri = vscode.Uri.file("/project/find.ts");
    await store.add("workspace", uri);
    const roots = await provider.getChildren();
    await provider.getChildren(roots[0]);

    const found = provider.findItemByUri(uri);
    assert.ok(found);
    assert.strictEqual(found!.uri.toString(), uri.toString());
  });

  test("handles duplicate basenames in different folders", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    const uri1 = vscode.Uri.file("/project/src/index.ts");
    const uri2 = vscode.Uri.file("/project/lib/index.ts");
    await store.add("workspace", uri1);
    await store.add("workspace", uri2);

    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);
    assert.strictEqual(children.length, 2);
    assert.strictEqual(children[0].label, "index.ts");
    assert.strictEqual(children[1].label, "index.ts");
    const a = children[0] as FavoriteFileItemType;
    const b = children[1] as FavoriteFileItemType;
    assert.notStrictEqual(a.uri.toString(), b.uri.toString());
  });

  test("file items under leaf return empty", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const provider = new FavoritesProvider(store);

    await store.add("workspace", vscode.Uri.file("/foo.ts"));
    const roots = await provider.getChildren();
    const children = await provider.getChildren(roots[0]);
    const grandchildren = await provider.getChildren(children[0]);
    assert.strictEqual(grandchildren.length, 0);
  });
});
