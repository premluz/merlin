import { describe, expect, it } from 'vitest';
import { CommentaryPropsSchema } from './props/commentary';

const base = { agent: 'Market briefer' };

describe('commentary props', () => {
  it('accepts an inline note and a summary with their words', () => {
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'inline', text: 'Breadth is neutral.' }).success).toBe(true);
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'summary', points: [{ headline: 'h', body: 'b' }] }).success).toBe(true);
  });

  it('needs no words while generating or without a source', () => {
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'inline', status: 'generating' }).success).toBe(true);
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'summary', status: 'no-source' }).success).toBe(true);
  });

  it('rejects a ready note without text and a summary without points', () => {
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'finding' }).success).toBe(false);
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'summary', text: 'x' }).success).toBe(false);
  });

  it('rejects stale commentary with no time, and a link outside a finding', () => {
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'inline', status: 'stale', text: 'x' }).success).toBe(false);
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'inline', text: 'x', link: { label: 'l', target: 'risk' } }).success).toBe(false);
  });

  it('rejects text longer than two sentences can reasonably be', () => {
    expect(CommentaryPropsSchema.safeParse({ ...base, variant: 'inline', text: 'x'.repeat(321) }).success).toBe(false);
  });
});
