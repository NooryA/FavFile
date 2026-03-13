# Favorite Files

A Visual Studio Code extension that lets you favorite files and access them instantly from a dedicated sidebar.

## Features

- **Dedicated sidebar** with a star icon in the Activity Bar
- **Add favorites** from the Command Palette, Explorer context menu, or editor title bar
- **Remove favorites** from the tree context menu or Command Palette
- **Click to open** any favorited file instantly
- **Reveal in Explorer** to jump to a favorite in the file tree
- **Missing file handling** — files that no longer exist are marked with a warning icon and can still be removed
- **Configurable scope** — persist favorites globally or per-workspace
- **Sort order** — manual (insertion order) or alphabetical
- **Multi-root workspace** support using stable URI identity
- **No duplicates** — adding the same file twice is a no-op

## Commands

| Command | Description |
|---|---|
| `Favorite Files: Add Current File` | Add the active editor's file to favorites |
| `Add to Favorite Files` | Add a file from the Explorer context menu |
| `Remove from Favorite Files` | Remove a file from favorites |
| `Favorite Files: Reveal Active File in Favorites` | Select the active file in the Favorites tree |
| `Favorite Files: Refresh` | Manually refresh the favorites list |

## Configuration

| Setting | Type | Default | Description |
|---|---|---|---|
| `favoriteFiles.scope` | `"global"` \| `"workspace"` | `"workspace"` | Where to persist favorites. `workspace` keeps them per-workspace; `global` shares across all workspaces. |
| `favoriteFiles.showRelativePath` | `boolean` | `true` | Show workspace-relative path as a description next to each favorite. |
| `favoriteFiles.sortOrder` | `"manual"` \| `"name"` | `"manual"` | Sort order. `manual` preserves insertion order; `name` sorts alphabetically. |

## Development

### Prerequisites

- Node.js 18+
- VS Code 1.74+

### Setup

```bash
git clone <repo-url>
cd FavFile
npm install
```

### Compile

```bash
npm run compile
```

### Watch (auto-rebuild on change)

```bash
npm run watch
```

### Run in Extension Development Host

1. Open the `FavFile` folder in VS Code
2. Press `F5` (or go to Run > Start Debugging)
3. A new VS Code window opens with the extension loaded
4. Look for the star icon in the Activity Bar

### Run Tests

```bash
npm test
```

This compiles the test TypeScript and runs integration tests inside a VS Code instance via `@vscode/test-electron`.

### Lint

```bash
npm run lint
```

## Packaging & Publishing

### Package as VSIX

```bash
npm run package
```

This produces a `.vsix` file you can install locally or share.

### Install locally

```bash
code --install-extension favorite-files-0.1.0.vsix
```

### Publish to VS Code Marketplace

1. Create a publisher at https://marketplace.visualstudio.com/manage
2. Set the `publisher` field in `package.json`
3. Get a Personal Access Token from Azure DevOps
4. Login: `npx vsce login <publisher>`
5. Publish: `npx vsce publish`

## License

MIT
