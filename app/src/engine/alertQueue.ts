import type { HydratedScene } from "../contracts/scene";
import { useSessionStore } from "./stores/sessionStore";
import { useTrailStore } from "./stores/trailStore";

// A pushed alert waits while the visitor's own question is in flight (pending,
// or its trail still playing): presenting it then would take the one trail
// slot and leave the visitor's answer interrupted, the focus-stealing the
// "alerts don't steal focus" law forbids. Held alerts present in arrival
// order once the engine is idle; each one's own trail keeps the next waiting.
export function isAnswerInFlight(): boolean {
  return useTrailStore.getState().skip !== null || useSessionStore.getState().turns.some((turn) => turn.status === "pending");
}

export function createAlertQueue(present: (scene: HydratedScene) => void, isBusy: () => boolean = isAnswerInFlight) {
  const held: HydratedScene[] = [];

  function flush(): void {
    while (!isBusy()) {
      const next = held.shift();
      if (next === undefined) return;
      present(next);
    }
  }

  return {
    push(scene: HydratedScene): void {
      held.push(scene);
      flush();
    },
    flush,
  };
}

/** Flushes the queue whenever the engine may have gone idle; returns the unsubscribe. */
export function flushWhenIdle(queue: { flush: () => void }): () => void {
  const offTrail = useTrailStore.subscribe(queue.flush);
  const offSession = useSessionStore.subscribe(queue.flush);
  return () => {
    offTrail();
    offSession();
  };
}
