import { describe, it, expect } from 'vitest';
import { calculateLevel, shuffleQuestionOptions, scrubSecrets, genInviteCode } from './storage';
import { TestQuestion } from '../types';

describe('calculateLevel', () => {
  it('starts at level 1', () => expect(calculateLevel(0)).toBe(1));
  it('matches thresholds', () => {
    expect(calculateLevel(199)).toBe(1); expect(calculateLevel(200)).toBe(2);
    expect(calculateLevel(900)).toBe(4); expect(calculateLevel(1400)).toBe(5);
    expect(calculateLevel(99999)).toBe(Math.floor(99999 / 500) + 1);
  });
});

describe('shuffleQuestionOptions', () => {
  const q: TestQuestion = { id: 'q', subject: 'X', question: 't', options: ['a', 'b', 'c', 'd'], correctIndex: 2, explanation: '', points: 1 };
  it('keeps all options', () => {
    const s = shuffleQuestionOptions(q);
    expect([...s.options].sort()).toEqual(['a', 'b', 'c', 'd']);
  });
  it('correct answer follows shuffle (not indexOf text)', () => {
    for (let i = 0; i < 50; i++) {
      const s = shuffleQuestionOptions(q);
      expect(s.options[s.correctIndex]).toBe('c');
    }
  });
  it('handles duplicate option texts correctly', () => {
    const dup: TestQuestion = { ...q, options: ['x', 'x', 'y', 'z'], correctIndex: 1 };
    for (let i = 0; i < 50; i++) {
      const s = shuffleQuestionOptions(dup);
      expect(s.options[s.correctIndex]).toBe('x');
    }
  });
});

describe('scrubSecrets', () => {
  it('removes secret fields recursively', () => {
    const out = scrubSecrets({ a: 1, password: 'x', nested: { password: 'y', ok: 2 }, list: [{ password: 'z', k: 3 }] });
    expect(out).toEqual({ a: 1, nested: { ok: 2 }, list: [{ k: 3 }] });
  });
  it('blocks prototype pollution keys', () => {
    const out = scrubSecrets(JSON.parse('{"__proto__":{"polluted":true},"a":1}'));
    expect(out).toEqual({ a: 1 });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('genInviteCode', () => {
  it('generates 6-char codes', () => { expect(genInviteCode()).toMatch(/^[A-Z2-9]{6}$/); });
});
