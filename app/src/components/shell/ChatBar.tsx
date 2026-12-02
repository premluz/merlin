import { useMemo, useState } from 'react';
import { ChatComposer, ChatComposerInput } from '@astryxdesign/core/Chat';
import { createActiveResolver } from '../../engine/resolver/activeResolver';
import { submitQuery } from '../../engine/submitQuery';
import { ApprovalModeMenu } from './ApprovalModeMenu';
import { useComposerBeam } from './useComposerBeam';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { COMPOSER_PLACEHOLDER } from './composerCopy';
import { ComposerDisclaimer } from './ComposerDisclaimer';

// The composer only — docked at the bottom of Frame's flex column (Frame.tsx).
// The running query log lives in Frame's scrollable content area, not here.
//
// Structure adopted verbatim from Astryx's ai-chat template
// (.astryx-scratch/ai-chat/page.tsx lines 311-357): value/onChange
// controlled at the ChatComposer level, input={<ChatComposerInput />} in
// place of the bare default textarea (multi-row growth, arrow-key history
// recall). Copy adapted only, per the work order. The template's
// headerActions (Mention/Attach) stay omitted — no Merlin behavior behind
// them. footerActions now carries the approval-mode menu (2026-10-04,
// direct order; see ApprovalModeMenu.tsx).
export function ChatBar() {
  const [value, setValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const beam = useComposerBeam(isSubmitting);
  const resolver = useMemo(() => createActiveResolver(), []);
  const dataMode = useDataModeStore((state) => state.dataMode);

  const handleSubmit = async (submittedValue: string) => {
    if (!submittedValue.trim() || isSubmitting) return;
    setIsSubmitting(true);
    await submitQuery(submittedValue, resolver);
    setValue('');
    setIsSubmitting(false);
  };

  return (
    <>
      <ChatComposer
        {...beam}
        value={value}
        onChange={setValue}
        onSubmit={handleSubmit}
        isDisabled={isSubmitting}
        placeholder={COMPOSER_PLACEHOLDER[dataMode]}
        input={<ChatComposerInput />}
        footerActions={<ApprovalModeMenu />}
      />
      <ComposerDisclaimer />
    </>
  );
}
