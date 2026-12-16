// 작성 모니터링 모니터 검사 — 세션 · 중단 · 말없음 · 마지막 말 · 가림 · 기록 꺼내기 · 자리 대기 · 알림 (도메인/작성 §7 「작성 모니터링」)
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 모니터, 자리대기 } from './authoring-monitor.js';

const 시작줄 = (보조 = false) => JSON.stringify({ type: 'system', subtype: 'init', ...(보조 ? { parent_tool_use_id: 'toolu_1' } : {}) });
const 말 = (text: string, 컨텍스트 = 0, 보조 = false) =>
  JSON.stringify({
    type: 'assistant',
    message: { content: [{ type: 'text', text }], usage: { input_tokens: 컨텍스트, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
    parent_tool_use_id: 보조 ? 'toolu_1' : null,
  });
const 도구 = () => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'npm run authoring:run -- 마지막' } }] }, parent_tool_use_id: null });
const 도구결과 = () => JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'x' }] }, parent_tool_use_id: null });
const 결과줄 = () => JSON.stringify({ type: 'result' });

function 시계(처음 = Date.parse('2026-12-01T00:00:00Z')) {
  let t = 처음;
  return { 지금: () => t, 흐름: (초: number) => void (t += 초 * 1000) };
}
const 그대로 = (글: string) => 글;

describe('모니터 — 자식 흐름 줄로 진척 칸과 기록 줄을 모은다', () => {
  it('세션마다 걸린 초는 다음 세션이 뜰 때까지(세션 사이 포함) · 스스로 안 끝난 앞 세션은 STOP 에 컨텍스트 사용량을 남긴다', () => {
    const c = 시계();
    const m = 모니터({ 가리기: 그대로, 지금: c.지금 });
    m.먹기(시작줄());
    c.흐름(100);
    m.먹기(말('표를 쓴다', 540_000));
    c.흐름(20);
    m.먹기(시작줄());
    c.흐름(30);
    m.먹기(결과줄());
    c.흐름(10);
    expect(m.진척()).toMatchObject({ sessions: [120, 40], contextPct: 0 });
    const 줄들 = m.꺼내기();
    expect(줄들.map((x) => [x.kind, x.text])).toEqual([
      ['SESSION', '세션 1 시작'],
      ['SAID', '표를 쓴다'],
      ['STOP', '세션 1 중단 · 컨텍스트 사용량 54%'],
      ['SESSION', '세션 2 시작'],
    ]);
    // 스스로 끝난 세션 뒤에 새 세션이 떠도 STOP 은 없다
    m.먹기(시작줄());
    expect(m.꺼내기().map((x) => x.kind)).toEqual(['SESSION']);
  });

  it('오류 result(크레딧 바닥)로 끝난 세션도 STOP · 마감은 스스로 안 끝난 마지막 세션에 STOP 을 한 번만 남긴다', () => {
    const m = 모니터({ 가리기: 그대로 });
    m.먹기(시작줄());
    m.먹기(JSON.stringify({ type: 'result', is_error: true }));
    m.먹기(시작줄());
    m.마감();
    m.마감();
    expect(m.꺼내기().map((x) => x.text)).toEqual(['세션 1 시작', '세션 1 중단 · 컨텍스트 사용량 0%', '세션 2 시작', '세션 2 중단 · 컨텍스트 사용량 0%']);
    const 끝남 = 모니터({ 가리기: 그대로 });
    끝남.먹기(시작줄());
    끝남.먹기(결과줄());
    끝남.마감();
    expect(끝남.꺼내기().map((x) => x.kind)).toEqual(['SESSION']);
  });

  it('보조 AI 의 시작 · 말은 세션 · 기록 · 마지막 말에 안 든다', () => {
    const m = 모니터({ 가리기: 그대로 });
    m.먹기(시작줄());
    m.먹기(시작줄(true));
    m.먹기(말('보조가 읽는다', 900_000, true));
    expect(m.진척()).toMatchObject({ contextPct: 0 });
    expect(m.진척().lastSaid).toBeUndefined();
    expect(m.꺼내기().map((x) => x.kind)).toEqual(['SESSION']);
  });

  it('마지막 말은 단계 표지만인 줄을 빼고 첫 줄 · 기록은 비지 않은 줄을 이어 한 줄 · 같은 말은 한 번만', () => {
    const c = 시계();
    const m = 모니터({ 가리기: 그대로, 지금: c.지금 });
    m.먹기(시작줄());
    m.먹기(말('`[단계] 빠른 검사`'));
    m.먹기(말('[단계] 케이스 작성\n\n실패 11건을 고친다\n로그인부터'));
    m.먹기(말('[단계] 케이스 작성\n\n실패 11건을 고친다\n로그인부터'));
    expect(m.진척()).toMatchObject({ lastSaid: '실패 11건을 고친다', lastSaidAt: '2026-12-01T00:00:00.000Z' });
    expect(m.꺼내기().filter((x) => x.kind === 'SAID').map((x) => x.text)).toEqual(['실패 11건을 고친다 로그인부터']);
  });

  it('메인 AI 출력이 5분 넘게 없다가 나오면 SILENT 한 줄 — 도구가 열려 있었으면 실행 명령 진행 중 · until 은 다시 나온 때', () => {
    const c = 시계();
    const m = 모니터({ 가리기: 그대로, 지금: c.지금 });
    m.먹기(시작줄());
    m.먹기(도구());
    expect(m.한가함()).toBe(false);
    c.흐름(24 * 60);
    m.먹기(도구결과());
    expect(m.한가함()).toBe(true);
    m.먹기(말('돌려 보기가 끝났다'));
    const 말없음 = m.꺼내기().find((x) => x.kind === 'SILENT');
    expect(말없음).toEqual({ at: '2026-12-01T00:00:00.000Z', kind: 'SILENT', text: '24분간 AI 출력 없음 · 실행 명령 진행 중', until: '2026-12-01T00:24:00.000Z' });
  });

  it('기록 글과 마지막 말은 가린 뒤 자른다(기록 300자 · 마지막 말 160자)', () => {
    const m = 모니터({ 가리기: (글) => 글.split('pw-secret').join('***') });
    m.먹기(시작줄());
    m.먹기(말(`pw-secret 로 로그인 ${'가'.repeat(400)}`));
    const 줄 = m.꺼내기().find((x) => x.kind === 'SAID')!;
    expect(줄.text.startsWith('*** 로 로그인')).toBe(true);
    expect(줄.text).toHaveLength(300);
    expect(m.진척().lastSaid).toHaveLength(160);
  });

  it('이모지를 반으로 자르지 않고 NUL 을 뺀다 · 가린 뒤 빈 글이면 기록 · 마지막 말에 안 싣는다 — jsonb 가 거절하면 신호가 500 으로 끊긴다', () => {
    const m = 모니터({ 가리기: (글) => 글.split('지움').join('') });
    m.먹기(시작줄());
    m.먹기(말(`${'가'.repeat(298)}🔍뒤\u0000`));
    m.먹기(말('지움'));
    const 말들 = m.꺼내기().filter((x) => x.kind === 'SAID');
    expect(말들).toHaveLength(1);
    expect(말들[0]!.text).toBe(`${'가'.repeat(298)}…`);
    expect(m.진척().lastSaid).toBe(`${'가'.repeat(159)}…`);
    m.먹기(말('a\u0000b'));
    expect(m.꺼내기()[0]?.text).toBe('ab');
  });

  it('꺼내기는 50줄씩 · 못 보낸 줄은 되돌리면 다음 꺼내기 앞에 온다', () => {
    const m = 모니터({ 가리기: 그대로 });
    m.먹기(시작줄());
    for (let i = 0; i < 59; i++) m.먹기(말(`말 ${String(i)}`));
    const 첫 = m.꺼내기();
    expect(첫).toHaveLength(50);
    m.되돌리기(첫);
    expect(m.꺼내기()[0]?.text).toBe('세션 1 시작');
    expect(m.꺼내기()).toHaveLength(10);
    expect(m.꺼내기()).toHaveLength(0);
  });

  it('알림 — 크레딧 바닥은 WAIT 줄만 · PC 비켜 주기는 대기 칸까지, 새 세션이 뜨면 대기가 풀린다', () => {
    const c = 시계();
    const m = 모니터({ 가리기: 그대로, 지금: c.지금 });
    m.알림('API 크레딧이 도중에 떨어졌다(x) — 같은 작업 폴더에서 구독으로 이어 띄운다');
    expect(m.진척().waiting).toBeUndefined();
    m.알림('PC 를 기다리는 정식 실행이 있어 비켜 준다 — 다시 비면 잇는다');
    m.알림('조작 도우미를 이었다');
    expect(m.진척().waiting).toEqual({ what: '정식 실행이 PC 를 쓰는 동안 대기', since: '2026-12-01T00:00:00.000Z' });
    expect(m.꺼내기().map((x) => [x.kind, x.text])).toEqual([
      ['WAIT', 'API 크레딧 부족으로 구독 계정으로 다시 시작'],
      ['WAIT', '정식 실행이 PC 를 쓰는 동안 대기'],
    ]);
    m.먹기(시작줄());
    expect(m.진척().waiting).toBeUndefined();
  });

  it('새 세션 줄에 이유를 붙인다 — 첫 세션은 처음이유 · 그다음은 직전 알림(크레딧 · 컨텍스트 교대 · 체크포인트) · 이유 없는 세션은 그대로', () => {
    const m = 모니터({ 가리기: 그대로, 처음이유: '이어서 작성' });
    m.먹기(시작줄());
    m.알림('메인 AI 컨텍스트가 60% 를 넘어 신규 세션으로 변경한다(2번째 세션)');
    m.먹기(시작줄());
    m.알림('API 크레딧이 도중에 떨어졌다(x) — 같은 작업 폴더에서 구독으로 이어 띄운다');
    m.먹기(시작줄());
    m.알림('탐색 플레이 체크포인트를 지났다(3/3) — 케이스 작성은 새 세션으로 띄운다');
    m.먹기(시작줄());
    m.먹기(시작줄());
    expect(m.꺼내기().filter((x) => x.kind === 'SESSION').map((x) => x.text)).toEqual([
      '세션 1 시작 · 이어서 작성',
      '세션 2 시작 · 컨텍스트 교대',
      '세션 3 시작 · API 크레딧 부족으로 구독 계정',
      '세션 4 시작 · 케이스 작성',
      '세션 5 시작',
    ]);
  });

  it('대기 칸이 없으면 브라우저 자리 대기열을 본다', () => {
    const m = 모니터({ 가리기: 그대로, 자리대기: () => ({ since: '2026-12-01T01:00:00.000Z' }) });
    expect(m.진척().waiting).toEqual({ what: '브라우저 실행 자리 대기', since: '2026-12-01T01:00:00.000Z' });
  });
});

describe('자리대기 — 브라우저 자리 대기열에 이 작업 트리 줄 표가 섰나', () => {
  const 폴더들: string[] = [];
  afterEach(() => {
    for (const f of 폴더들.splice(0)) rmSync(f, { recursive: true, force: true });
  });

  it('같은 트리 지문의 가장 이른 표 시각 · 다른 트리 표는 안 센다 · 폴더가 없으면 null', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'slot-'));
    폴더들.push(폴더);
    const 트리 = '/work/author-16131/tree';
    const 지문 = createHash('sha1').update(resolve(트리)).digest('hex').slice(0, 8);
    const 표 = (ms: number, 열쇠: string) => writeFileSync(join(폴더, `.줄-${String(ms).padStart(15, '0')}-${열쇠}`), '1');
    expect(자리대기(트리, 폴더)).toBeNull();
    표(Date.parse('2026-12-01T00:05:00Z'), `${지문}-마지막--pc`);
    표(Date.parse('2026-12-01T00:03:00Z'), `${지문}-마지막--mobile`);
    표(Date.parse('2026-12-01T00:01:00Z'), 'abcdef01-마지막--pc');
    expect(자리대기(트리, 폴더)).toEqual({ since: '2026-12-01T00:03:00.000Z' });
    expect(자리대기(트리, join(폴더, '없음'))).toBeNull();
  });

  it('주인이 없는 표(마감으로 돌아와 다시 부르기 전)는 기다리는 것으로 안 센다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'slot-'));
    폴더들.push(폴더);
    const 트리 = '/work/author-16131/tree';
    const 지문 = createHash('sha1').update(resolve(트리)).digest('hex').slice(0, 8);
    writeFileSync(join(폴더, `.줄-${String(Date.parse('2026-12-01T00:03:00Z')).padStart(15, '0')}-${지문}-한번-a-pc`), '0');
    expect(자리대기(트리, 폴더)).toBeNull();
  });
});
