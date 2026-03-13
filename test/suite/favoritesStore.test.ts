import * as assert from "assert";
import * as vscode from "vscode";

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

suite("FavoritesStore", () => {
  let FavoritesStore: typeof import("../../src/favorites/FavoritesStore").FavoritesStore;

  suiteSetup(async () => {
    const mod = await import("../../src/favorites/FavoritesStore");
    FavoritesStore = mod.FavoritesStore;
  });

  test("add a file to workspace and retrieve it", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/hello.ts");

    const added = await store.add("workspace", uri);
    assert.strictEqual(added, true);

    const all = store.getAll("workspace");
    assert.strictEqual(all.length, 1);
    assert.strictEqual(all[0].toString(), uri.toString());
  });

  test("add a file to global and retrieve it", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/hello.ts");

    const added = await store.add("global", uri);
    assert.strictEqual(added, true);

    const all = store.getAll("global");
    assert.strictEqual(all.length, 1);
    assert.strictEqual(all[0].toString(), uri.toString());
    assert.strictEqual(store.getAll("workspace").length, 0);
  });

  test("workspace and global are independent", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/hello.ts");

    await store.add("workspace", uri);
    await store.add("global", uri);

    assert.strictEqual(store.getAll("workspace").length, 1);
    assert.strictEqual(store.getAll("global").length, 1);

    await store.remove("workspace", uri);
    assert.strictEqual(store.getAll("workspace").length, 0);
    assert.strictEqual(store.getAll("global").length, 1);
  });

  test("prevents duplicates within same scope", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/hello.ts");

    await store.add("workspace", uri);
    const second = await store.add("workspace", uri);
    assert.strictEqual(second, false);
    assert.strictEqual(store.getAll("workspace").length, 1);
  });

  test("remove a file", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/hello.ts");

    await store.add("workspace", uri);
    const removed = await store.remove("workspace", uri);
    assert.strictEqual(removed, true);
    assert.strictEqual(store.getAll("workspace").length, 0);
  });

  test("remove returns false for non-existent", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);

    const removed = await store.remove("workspace", vscode.Uri.file("/nope.ts"));
    assert.strictEqual(removed, false);
  });

  test("contains check per scope", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/hello.ts");

    assert.strictEqual(store.contains("workspace", uri), false);
    await store.add("workspace", uri);
    assert.strictEqual(store.contains("workspace", uri), true);
    assert.strictEqual(store.contains("global", uri), false);
  });

  test("containsInAny finds across scopes", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/hello.ts");

    assert.strictEqual(store.containsInAny(uri), null);
    await store.add("global", uri);
    assert.strictEqual(store.containsInAny(uri), "global");
  });

  test("persistence round-trip via memento", async () => {
    const ctx = makeStubContext();
    const store1 = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/persist.ts");

    await store1.add("workspace", uri);

    const store2 = new FavoritesStore(ctx);
    const all = store2.getAll("workspace");
    assert.strictEqual(all.length, 1);
    assert.strictEqual(all[0].toString(), uri.toString());
  });

  test("clear removes all entries in a scope", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);

    await store.add("workspace", vscode.Uri.file("/a.ts"));
    await store.add("workspace", vscode.Uri.file("/b.ts"));
    await store.add("global", vscode.Uri.file("/c.ts"));

    await store.clear("workspace");
    assert.strictEqual(store.getAll("workspace").length, 0);
    assert.strictEqual(store.getAll("global").length, 1);
  });

  test("fires onDidChange on add", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    let fired = false;
    store.onDidChange(() => { fired = true; });

    await store.add("workspace", vscode.Uri.file("/test/event.ts"));
    assert.strictEqual(fired, true);
  });

  test("fires onDidChange on remove", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const uri = vscode.Uri.file("/test/event.ts");
    await store.add("workspace", uri);

    let fired = false;
    store.onDidChange(() => { fired = true; });
    await store.remove("workspace", uri);
    assert.strictEqual(fired, true);
  });

  test("handles multiple files with same basename in different folders", async () => {
    const ctx = makeStubContext();
    const store = new FavoritesStore(ctx);
    const a = vscode.Uri.file("/project/src/index.ts");
    const b = vscode.Uri.file("/project/lib/index.ts");

    await store.add("workspace", a);
    await store.add("workspace", b);

    const all = store.getAll("workspace");
    assert.strictEqual(all.length, 2);
    assert.notStrictEqual(all[0].toString(), all[1].toString());
  });
});
