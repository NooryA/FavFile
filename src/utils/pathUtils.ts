import * as vscode from "vscode";

const SUPPORTED_SCHEMES = new Set(["file", "vscode-remote", "vscode-userdata"]);

export function normalizeUri(uri: vscode.Uri): string {
  return uri.toString();
}

export function getRelativePath(uri: vscode.Uri): string {
  return vscode.workspace.asRelativePath(uri, true);
}

export function getFileName(uri: vscode.Uri): string {
  const parts = uri.path.split("/");
  return parts[parts.length - 1] || uri.path;
}

export function isSupportedUri(uri: vscode.Uri): boolean {
  return SUPPORTED_SCHEMES.has(uri.scheme);
}

export async function fileExists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}
