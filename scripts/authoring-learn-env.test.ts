// 지도 줄 본 환경 — 다듬기 · 자료 폴더에 적고 읽기 · 올릴 줄에 채우기
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 환경다듬기, 환경읽기, 환경적기, 환경채우기, 환경파일 } from './authoring-learn-env.js';

const 폴더들: string[] = [];
const 새폴더 = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'learn-env-'));
  폴더들.push(d);
  return d;
};
afterEach(() => {
  for (const d of 폴더들.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('본 환경 다듬기 · 읽고 쓰기', () => {
  it('빈 칸은 빼고 서버 한도로 자르며, 남는 칸이 없으면 null', () => {
    expect(환경다듬기({ device: ' Galaxy S23 ', server: '', os: undefined })).toEqual({ device: 'Galaxy S23' });
    expect(환경다듬기({ server: 'q'.repeat(60) })).toEqual({ server: 'q'.repeat(50) });
    expect(환경다듬기({ device: ' ', server: '' })).toBeNull();
  });

  it('적은 환경을 다시 읽고, 깨졌거나 없으면 null', () => {
    const d = 새폴더();
    expect(환경읽기(d)).toBeNull();
    환경적기(d, { device: 'Galaxy S23', server: 'qa' });
    expect(환경읽기(d)).toEqual({ device: 'Galaxy S23', server: 'qa' });
    writeFileSync(join(d, 환경파일), '{깨짐');
    expect(환경읽기(d)).toBeNull();
    writeFileSync(join(d, 환경파일), JSON.stringify({ device: 3, login: 'qa_user1', server: 'qa' }));
    expect(환경읽기(d)).toEqual({ server: 'qa' });
  });
});

describe('환경 채우기', () => {
  const 환경 = { device: 'Galaxy S23', server: 'qa' };

  it('본 줄에는 이번 환경을 덮어 달고, 지울 줄 · 종류 정의 · 쪽지는 그대로 둔다', () => {
    const 줄들 = [
      { kind: 'RULE', key: 'rule:a', learned: { text: '규칙', belief: 'SEEN' as const } },
      { kind: 'RULE', key: 'rule:b', learned: { text: 'AI 가 적은 환경', belief: 'SEEN' as const, env: { device: '짐작' } } },
      { kind: 'RULE', key: 'rule:c', learned: null },
      { kind: 'KIND', key: 'kind:WEATHER', learned: { text: '날씨' } },
      { kind: 'NOTE', key: 'note:쪽지', learned: { text: '다음 세션에게', belief: 'SEEN' as const } },
    ];
    expect(환경채우기(줄들, 환경).map((x) => x.learned?.env ?? null)).toEqual([환경, 환경, null, null, null]);
  });

  it('서버 줄과 글 · 빌드가 같은 다시 적기(요구 번호 덧달기)는 그때의 환경을 둔다', () => {
    const 앞 = new Map([['rule:a', { text: '규칙', belief: 'CONFIRMED' as const, build: '58', env: { device: '폰 A' } }]]);
    const 덧단 = { kind: 'RULE', key: 'rule:a', learned: { text: '규칙', belief: 'CONFIRMED' as const, build: '58', data: { 요구: ['FN-3'] } } };
    const 다시본 = { ...덧단, learned: { ...덧단.learned, build: '59' } };
    expect(환경채우기([덧단, 다시본], 환경, 앞).map((x) => (x.learned as { env?: unknown }).env)).toEqual([{ device: '폰 A' }, 환경]);
  });

  it('환경을 모르면 줄을 그대로 둔다', () => {
    const 줄 = { kind: 'RULE', key: 'rule:a', learned: { text: '규칙', belief: 'SEEN' as const, env: { server: '옛 서버' } } };
    expect(환경채우기([줄], null)).toEqual([줄]);
  });
});
