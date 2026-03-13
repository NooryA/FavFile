import * as assert from "assert";
import * as vscode from "vscode";

function asPromise<T>(thenable: Thenable<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    thenable.then(resolve, reject);
  });
}

suite("Extension Commands", () => {
  test("extension activates and registers commands", async () => {
    // Trigger extension activation (it uses onView by default; run a command to activate)
    await asPromise(
      vscode.commands.executeCommand("favoriteFiles.refresh")
    );
    const commands = await asPromise(vscode.commands.getCommands(true));
    const expected = [
      "favoriteFiles.addToWorkspace",
      "favoriteFiles.addToGlobal",
      "favoriteFiles.removeFavorite",
      "favoriteFiles.openFavorite",
      "favoriteFiles.revealInExplorer",
      "favoriteFiles.revealActiveInFavorites",
      "favoriteFiles.refresh",
    ];

    for (const cmd of expected) {
      assert.ok(
        commands.includes(cmd),
        `Command ${cmd} should be registered`
      );
    }
  });

  test("refresh command runs without error", async () => {
    await asPromise(
      vscode.commands.executeCommand("favoriteFiles.refresh")
    );
  });

  test("addToWorkspace with no editor shows warning gracefully", async () => {
    await asPromise(
      vscode.commands.executeCommand("workbench.action.closeAllEditors")
    );
    await asPromise(
      vscode.commands.executeCommand("favoriteFiles.addToWorkspace")
    );
  });

  test("addToGlobal with no editor shows warning gracefully", async () => {
    await asPromise(
      vscode.commands.executeCommand("workbench.action.closeAllEditors")
    );
    await asPromise(
      vscode.commands.executeCommand("favoriteFiles.addToGlobal")
    );
  });

  test("removeFavorite with no editor shows warning gracefully", async () => {
    await asPromise(
      vscode.commands.executeCommand("workbench.action.closeAllEditors")
    );
    await asPromise(
      vscode.commands.executeCommand("favoriteFiles.removeFavorite")
    );
  });

  test("revealActiveInFavorites with no editor shows warning gracefully", async () => {
    await asPromise(
      vscode.commands.executeCommand("workbench.action.closeAllEditors")
    );
    await asPromise(
      vscode.commands.executeCommand("favoriteFiles.revealActiveInFavorites")
    );
  });
});
