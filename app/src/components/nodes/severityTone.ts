import type { Severity } from '../../contracts/severity';
import type { StatusTagProps } from '../../contracts/props/status-tag';

// Reuses StatusTag's fixed ok/warn/alert tones (no new tokens) so a severity
// reads identically wherever a table column carries one.
export const SEVERITY_TAG: Record<Severity, StatusTagProps> = {
  high: { label: 'High', tone: 'alert' },
  medium: { label: 'Medium', tone: 'warn' },
  low: { label: 'Low', tone: 'neutral' },
};
