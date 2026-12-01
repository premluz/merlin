import { useArtifactStore } from "./stores/artifactStore";
import { useImportedHoldingsStore } from "./stores/importedHoldingsStore";
import { useSceneStore } from "./stores/sceneStore";
import { useSessionStore } from "./stores/sessionStore";

// Settings → "Clear stored data": forgets the personal data this browser
// keeps (conversations, their artifacts, imported holdings). Each store's
// persist layer writes the emptied state over the stored one, so nothing is
// left behind. Holdings are emptied rather than removed from storage, so a
// reload does not bring the sample portfolio back uninvited. Preferences
// (data mode, theme, AI settings) and the watchlist of public tickers stay.
export function clearStoredData(): void {
  useSessionStore.getState().reset();
  useArtifactStore.getState().reset();
  useSceneStore.getState().setActiveScene(null);
  useImportedHoldingsStore.setState({ accounts: [] });
}
