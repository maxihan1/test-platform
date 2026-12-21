// 게임 시나리오 미션 — 미션 절 읽기 · 빠진 규칙 셈 · PR 머리 줄
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { 원장 } from './authoring-ledger.js';
import { 이긴판적기 } from './authoring-game-wins-log.js';
import { 미션절읽기, 미션줄, 빠진규칙 } from './authoring-missions.js';

const 표 = `# ARG 케이스

## 요구사항

| # | 축 | 단계 | 확인 | 내용 | 출처 | tcId | 날짜 |
|---|----|------|------|------|------|------|------|
| 1 | 정상 | a | b | c | ARG-REQ-001 | ARG-FN-001 | 2026-11-18 |

## 제외

| 요구 | 종류 | 사유 |
|------|------|------|

## 게임 시나리오 미션

### M01 레벨 1 탱커가 임프 3마리를 잡는다
\`\`\`
미션: 레벨 1 탱커가 임프 3마리를 잡는다
시작 조건: 탱커 · 레벨 1 · 혼자
할 일: 전투 망치로 임프 3마리 처치
성공 조건: 처치 줄 3줄
확인할 로그
 - 받은 피해 줄: 전부 6 (최소 1줄) — ARG-REQ-041
 - 처치 줄 경험치: 전부 12 (최소 3줄) — ARG-REQ-052
\`\`\`

### M02 머리 제목만 있는 미션
\`\`\`
시작 조건: 법사 · 레벨 5
할 일: 임프 1마리 처치
성공 조건: 처치 줄 1줄
확인할 로그
 - 골드 줄: 전부 5 — 공식 — 값 — ARG-REQ-060
\`\`\`

### 공식 빈칸
\`\`\`
 - ARG-REQ-070 — 공식에 보정 값이 비어 있다 — 기획서 확인 필요
\`\`\`
`;

const 원장값 = (): 원장 =>
  ({ 항목: ['ARG-REQ-001', 'ARG-REQ-041', 'ARG-REQ-052', 'ARG-REQ-080'].map((번호) => ({ 번호, 자료: 'x', 문장: `${번호} 문장` })), 가족: {}, 빠진자료: [], 모드: '번호', 경고: [] }) as unknown as 원장;

describe('미션절읽기', () => {
  it('절이 없으면 null', () => {
    expect(미션절읽기('## 요구사항\n\n| a |\n')).toBeNull();
  });

  it('미션 양식 · 공식 빈칸 줄을 읽는다 — title 은 미션 줄이 먼저고 없으면 머리 제목', () => {
    const r = 미션절읽기(표);
    expect(r?.못읽음).toEqual([]);
    expect(r?.items.map((m) => m.id)).toEqual(['M01', 'M02']);
    expect(r?.items[0]).toEqual({
      id: 'M01',
      title: '레벨 1 탱커가 임프 3마리를 잡는다',
      start: '탱커 · 레벨 1 · 혼자',
      todo: '전투 망치로 임프 3마리 처치',
      success: '처치 줄 3줄',
      logs: [
        { text: '받은 피해 줄: 전부 6 (최소 1줄)', reqId: 'ARG-REQ-041' },
        { text: '처치 줄 경험치: 전부 12 (최소 3줄)', reqId: 'ARG-REQ-052' },
      ],
    });
    expect(r?.items[1]?.title).toBe('머리 제목만 있는 미션');
    expect(r?.items[1]?.logs).toEqual([{ text: '골드 줄: 전부 5 — 공식 — 값', reqId: 'ARG-REQ-060' }]);
    expect(r?.gaps).toEqual([{ reqId: 'ARG-REQ-070', note: '공식에 보정 값이 비어 있다 — 기획서 확인 필요' }]);
  });

  it('다음 ## 절에서 멈춘다', () => {
    const r = 미션절읽기(`${표}\n## 다른 절\n\n### M03 안 읽는다\n\`\`\`\n미션: x\n\`\`\`\n`);
    expect(r?.items.map((m) => m.id)).toEqual(['M01', 'M02']);
  });

  it('코드 덩이 안의 # 줄에서는 멈추지 않는다 — 뒤 미션이 말없이 빠지지 않게', () => {
    const 앞 = '## 게임 시나리오 미션\n\n### M01 메모가 든 미션\n```\n# 참고 임프는 셋이다\n미션: 임프를 잡는다\n시작 조건: 혼자\n할 일: 임프 처치\n성공 조건: 처치 줄 1줄\n확인할 로그\n - 받은 피해 줄: 전부 6 — ARG-REQ-041\n```\n\n';
    const 뒤 = '### M02 뒤 미션\n```\n미션: 궁수가 잡는다\n시작 조건: 혼자\n할 일: 임프 처치\n성공 조건: 처치 줄 1줄\n확인할 로그\n - 준 피해 줄: 10 ~ 14 — ARG-REQ-043\n```\n';
    expect(미션절읽기(앞 + 뒤)?.items.map((m) => m.id)).toEqual(['M01', 'M02']);
  });

  it('틀린 미션은 빼고 이유를 남긴다 — 번호 겹침 · 칸이 빔 · 로그 줄 형태 · 로그 없음', () => {
    const 미션 = (제목: string, 줄들: string[]) => `### ${제목}\n\`\`\`\n${줄들.join('\n')}\n\`\`\`\n`;
    const 칸들 = ['시작 조건: a', '할 일: b', '성공 조건: c'];
    const r = 미션절읽기(
      [
        '## 게임 시나리오 미션',
        미션('M01 좋은 미션', [...칸들, '확인할 로그', ' - 글 — ARG-REQ-001']),
        미션('M01 겹침', [...칸들, '확인할 로그', ' - 글 — ARG-REQ-002']),
        미션('M02 성공 조건이 빔', ['시작 조건: a', '할 일: b', '확인할 로그', ' - 글 — ARG-REQ-003']),
        미션('M03 줄 형태가 틀림', [...칸들, '확인할 로그', ' - 번호가 없는 줄']),
        미션('M04 로그가 없음', [...칸들, '확인할 로그']),
      ].join('\n'),
    );
    expect(r?.items.map((m) => m.id)).toEqual(['M01']);
    expect(r?.못읽음.map((x) => x.slice(0, 3))).toEqual(['M01', 'M02', 'M03', 'M04']);
  });
});

describe('빠진규칙', () => {
  const 미션 = 미션절읽기(표)?.items ?? [];
  const 있는 = new Set(['ARG-FN-001']);

  it('표가 안 덮고 미션 로그에도 없는 규칙만 — 문장은 원장 문장', () => {
    expect(빠진규칙(원장값(), 표, undefined, 미션, 있는)).toEqual([{ reqId: 'ARG-REQ-080', text: 'ARG-REQ-080 문장' }]);
  });

  it('미션이 없으면 표가 안 덮은 규칙 전부가 빠진 규칙이다', () => {
    expect(빠진규칙(원장값(), 표, undefined, [], 있는).map((x) => x.reqId)).toEqual(['ARG-REQ-041', 'ARG-REQ-052', 'ARG-REQ-080']);
  });

  it('원장이 없으면 빈 목록', () => {
    expect(빠진규칙({ 없음: '판 없음' }, 표, undefined, 미션)).toEqual([]);
  });
});

describe('미션줄', () => {
  let 트리 = '';
  const 부르기 = (비밀: string[] = []) => 미션줄({ 트리, 서비스: 'ARG', 케이스폴더: join(트리, 'tests', 'arg'), 원장값: 원장값(), 비밀 });
  const 표쓰기 = (글: string) => {
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'ARG.md'), 글);
    mkdirSync(join(트리, 'tests', 'arg'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'arg', 'fn-001.spec.ts'), "export const spec = defineCase({ tcId: 'ARG-FN-001' });\n");
  };
  beforeEach(() => {
    트리 = mkdtempSync(join(tmpdir(), 'mission-line-'));
  });
  afterEach(() => {
    rmSync(트리, { recursive: true, force: true });
  });

  it('절이 없거나 표 파일이 없으면 줄이 없다', () => {
    expect(부르기()).toEqual([]);
    표쓰기('## 요구사항\n');
    expect(부르기()).toEqual([]);
  });

  it('미션 수와 공식 빈칸 · 미션도 테스트도 없는 규칙을 번호까지 한 줄로 — 서버에는 올리지 않는다', () => {
    표쓰기(표);
    expect(부르기()).toEqual(['게임 시나리오 미션: 2개 · 공식 빈칸 1개(ARG-REQ-070) · 미션도 테스트도 없는 규칙 1개(ARG-REQ-080)']);
  });

  it('공식 빈칸 줄의 앞 칸이 요구 번호 형태가 아니면 싣지 않고, 못 읽은 줄을 옮겨 적다 비밀번호가 들면 줄을 뺀다', () => {
    표쓰기(표.replace(' - ARG-REQ-070 — 공식에 보정 값이 비어 있다', ' - 계정 qa1 / Pw1234! 로 로그인 — 보정 칸이 비었다'));
    expect(부르기()[0]).toContain('공식 빈칸 1개 · ');
    expect(부르기()[0]).not.toContain('qa1');
    표쓰기(표.replace(' - ARG-REQ-070 — 공식에 보정 값이 비어 있다 — 기획서 확인 필요', ' - 계정 qa1 Pw1234! 로 로그인'));
    expect(부르기(['Pw1234!'])).toEqual(['게임 시나리오 미션: 줄에 테스트 계정 비밀번호가 들어 있어 뺌']);
  });

  it('작전이 적힌 이기는 미션은 10판을 못 채우면 수와 번호를 싣는다 — 앞 작성이 확인한 작전은 안 센다', () => {
    const 작전표 = 표.replace('할 일: 전투 망치로', '작전: play 한판 ["쉬움"]\n할 일: 전투 망치로').replace('할 일: 임프 1마리', '작전: play 한판 ["보통"]\n할 일: 임프 1마리');
    표쓰기(작전표);
    expect(미션절읽기(작전표)?.items.map((m) => m.plan)).toEqual([{ 파일: 'play', 함수: '한판', 인자: ['쉬움'] }, { 파일: 'play', 함수: '한판', 인자: ['보통'] }]);
    const 자료 = join(트리, 'data');
    mkdirSync(자료);
    const 줄 = (기준표글?: string, 바뀐: string[] = []) => 미션줄({ 트리, 서비스: 'ARG', 케이스폴더: join(트리, 'tests', 'arg'), 원장값: 원장값(), 비밀: [], 자료, 기준표글, 바뀐 })[0]!;
    mkdirSync(join(트리, 'tests', 'arg', 'helpers'));
    writeFileSync(join(트리, 'tests', 'arg', 'helpers', 'play.helper.ts'), 'export const a = 1;\n');
    expect(줄()).toContain(' · 이기는 미션 2개 가운데 10판을 못 채워 작전 미확인인 것 2개(M01 0/10 · M02 0/10)');
    이긴판적기(자료, 트리, 'arg', { 파일: 'play', 함수: '한판', 인자: ['쉬움'] }, { 이김: 10, 짐: 0 });
    이긴판적기(자료, 트리, 'arg', { 파일: 'play', 함수: '한판', 인자: ['보통'] }, { 이김: 4, 짐: 1 });
    expect(줄()).toContain(' · 이기는 미션 2개 가운데 10판을 못 채워 작전 미확인인 것 1개(M02 짐)');
    writeFileSync(join(트리, 'tests', 'arg', 'helpers', 'play.helper.ts'), 'export const a = 2;\n');
    expect(줄(작전표)).toContain('못 채워 작전 미확인인 것 2개(M01 0/10 · M02 0/10)');
    rmSync(join(자료, 'game-wins.json'));
    expect(줄(작전표, ['tests/arg/helpers/play.helper.ts'])).toContain('못 채워 작전 미확인인 것 2개');
    expect(줄(작전표)).not.toContain('이기는 미션');
    expect(부르기()[0]).not.toContain('이기는 미션');
    expect(미션절읽기(작전표.replace('play 한판 ["쉬움"]', '한판만'))?.못읽음[0]).toContain('M01 — 작전 줄이');
  });

  it('번호가 열을 넘으면 「외 N건」', () => {
    const 빈칸들 = Array.from({ length: 12 }, (_, i) => ` - ARG-REQ-${String(100 + i)} — 보정 값이 비었다`).join('\n');
    표쓰기(표.replace(/### 공식 빈칸\n```\n[^`]*```/, `### 공식 빈칸\n\`\`\`\n${빈칸들}\n\`\`\``));
    expect(부르기()[0]).toContain('공식 빈칸 12개(ARG-REQ-100 · ARG-REQ-101 · ARG-REQ-102 · ARG-REQ-103 · ARG-REQ-104 · ARG-REQ-105 · ARG-REQ-106 · ARG-REQ-107 · ARG-REQ-108 · ARG-REQ-109 외 2건)');
  });
});
