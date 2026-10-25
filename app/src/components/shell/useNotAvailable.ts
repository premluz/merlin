import { useToast } from '@astryxdesign/core/Toast';

const NOT_AVAILABLE_MESSAGE = 'Not available in this prototype.';

// Shared response for controls that are visible but deliberately not wired
// in the deployed prototype (2026-10-14, direct order): an honest toast
// instead of a silent dead click. uniqueID keeps repeat clicks to one toast.
export function useNotAvailable(): () => void {
  const toast = useToast();
  return () => {
    toast({ body: NOT_AVAILABLE_MESSAGE, uniqueID: 'not-available' });
  };
}
