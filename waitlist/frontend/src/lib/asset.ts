// Assets live locally in this app's public/ folder (copied from the main AIQuest
// root so they always render, independent of the main app running).
export function asset(path: string): string {
  return '/' + path.split('/').map(encodeURIComponent).join('/');
}
