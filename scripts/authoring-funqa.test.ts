// fun QA — 시작 검사 · 지표 줄 · 게임플레이 끝 조건 · 지표 세션 글 · 리포트 읽기 · 틀리면 한 번 되묻기 · 계정 원문이 섞이면 안 올림 · 리포트 세션 글
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 리포트자리, 리포트읽기, 리포트프롬프트, 이번판수, 정당한못잼, 지표걸림, 지표프롬프트, 측정플레이목록, 펀QA곳, 펀QA끝몸, 펀QA남은것, 펀QA시작막힘 } from './authoring-funqa.js';
import { 지금지도 } from './authoring-game-find.js';
import { 저장쓰기, 저장읽기 } from './authoring-funqa-learn.js';
import { 판기록들 } from './authoring-learn-check.js';
import { 상태읽기, 상태쓰기 } from './authoring-learn-io.js';

let 자료 = '';
const 맞는리포트 = { summary: '첫 맵을 플레이 3회 만에 클리어했어요', stages: [{ key: 's1', name: '첫 맵', plays: 3, cleared: 1 }], items: [{ id: 'CGP-FQ-001', stage: 's1', name: '클리어 비율', value: '33%', plays: 3, ai: '플레이 3회 중 1회 클리어', where: '결과 화면', unit: '%', span: '플레이 1회', agg: '클리어 횟수 ÷ 플레이 횟수' }] };
const 쓰기 = (값: unknown) => writeFileSync(join(자료, 리포트자리), typeof 값 === 'string' ? 값 : JSON.stringify(값));

beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'funqa-'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(자료, { recursive: true, force: true });
});

type 지도줄 = { kind: string; key: string; name: string; learned: object };
const 지도글 = (줄들: 지도줄[]) =>
  ['# 게임 지도', '', ...[...new Set(줄들.map((x) => x.kind))].flatMap((k) => [`## ${k} (${k}) — ${줄들.filter((x) => x.kind === k).length}개`, ...줄들.filter((x) => x.kind === k).map((x) => `- ${x.key} · ${x.name} · 배움 ${JSON.stringify(x.learned)}`)])].join('\n');
const 곳 = { kind: 'STAGE', key: 'stage:첫 맵', name: '첫 맵', learned: { text: 'ㄱ', belief: 'SEEN', data: { 상태: '가봄', 결과: { 주소: 'ResultText', 깸: '승 리', 짐: '패 배' } } } };
const 계획 = { kind: 'TRIAL', key: 'trial:첫 맵', name: '모서리', learned: { text: 'ㄱ', belief: 'GUESS', data: { 곳: 'stage:첫 맵' } } };
const 지표 = (번호: string, data: object = {}) => ({ kind: 'PROBE', key: `probe:${번호}`, name: '클리어까지 플레이 횟수', learned: { text: 'ㄱ', belief: 'GUESS', data: { 영역: 'funqa', 번호, 스테이지: 'stage:첫 맵', ...data } } });
const 판 = (n: number, 글: string, 덧: object = {}) => {
  mkdirSync(join(자료, 'game-play'), { recursive: true });
  writeFileSync(join(자료, 'game-play', `202612050000000${String(n).padStart(2, '0')}-판.json`), JSON.stringify({ 값기록: { 계획: 'trial:첫 맵', 볼값: [], 간격ms: 2000, 때: [{ 초: 10, 값: { 점수: 100 } }], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: 'ResultText', 경로: '/C/ResultText', 글 }], ...덧 }));
};
const 지도쓰기 = (줄들: 지도줄[]) => writeFileSync(join(자료, 'game-map.txt'), 지도글(줄들));

describe('펀QA시작막힘', () => {
  const 통로 = { 주소기지: 'http://admin:3000', 토큰: 't', 번호: 16164 };
  const 서버 = (status: number, 몸: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(몸), { status })));

  it('서버 학습 지도에 클리어할 스테이지(data.결과 가 있는 STAGE)가 있으면 막지 않는다', async () => {
    서버(200, { text: 지도글([곳]) });
    expect(await 펀QA시작막힘(통로)).toBeNull();
  });

  it('클리어할 스테이지가 없거나 지도를 못 받으면 claude 를 부르기 전에 막는다', async () => {
    서버(200, { text: 지도글([{ ...곳, learned: { text: 'ㄱ', belief: 'SEEN', data: { 상태: '가봄' } } }]) });
    expect(await 펀QA시작막힘(통로)).toContain('클리어할 스테이지');
    서버(404, {});
    expect(await 펀QA시작막힘(통로)).toContain('학습 지도를 못 받았다(서버 404)');
  });
});

describe('지표걸림', () => {
  it('번호 형태 · 겹침 · 스테이지가 STAGE 열쇠가 아닌 것을 짚고, 맞으면 빈 목록이다', () => {
    const 줄들 = (들: 지도줄[]) => 지금지도((지도쓰기(들), 자료))!.줄들;
    expect(지표걸림(줄들([곳, 지표('CAT-FQ-001')]), 'CAT')).toEqual([]);
    expect(지표걸림(줄들([곳]), 'CAT')).toEqual([expect.stringContaining('지표 줄이 없다')]);
    const 걸림 = 지표걸림(줄들([곳, 지표('CAT-FQ-1'), 지표('CAT-FQ-002'), { ...지표('CAT-FQ-002'), key: 'probe:겹침' }, 지표('CAT-FQ-003', { 스테이지: 'stage:없는 맵' })]), 'CAT');
    expect(걸림.join('\n')).toContain('CAT-FQ-1 는 CAT-FQ-<3자리> 형태가 아니다');
    expect(걸림.join('\n')).toContain('번호 CAT-FQ-002 가');
    expect(걸림.join('\n')).toContain('stage:없는 맵 가 클리어할 스테이지');
  });

  it('data.결과 가 없는 STAGE 에 단 지표 · 뒤집힌 지표와 같은 번호를 짚는다', () => {
    const 튜토리얼 = { kind: 'STAGE', key: 'stage:튜토리얼', name: '튜토리얼', learned: { text: 'ㄱ', belief: 'SEEN', data: { 상태: '가봄' } } };
    const 뒤집힌 = { ...지표('CAT-FQ-002'), key: 'probe:옛 지표', learned: { ...지표('CAT-FQ-002').learned, belief: 'OVERTURNED' } };
    지도쓰기([곳, 튜토리얼, 지표('CAT-FQ-001', { 스테이지: 'stage:튜토리얼' }), 지표('CAT-FQ-002'), 뒤집힌]);
    const 걸림 = 지표걸림(지금지도(자료)!.줄들, 'CAT').join('\n');
    expect(걸림).toContain('stage:튜토리얼 가 클리어할 스테이지');
    expect(걸림).toContain('번호 CAT-FQ-002 가');
  });
});

describe('펀QA남은것', () => {
  it('클리어하면 그 스테이지 학습이 닫히고, 그 뒤 세 번 플레이해야 끝난다 — 못잼에 이유를 적은 지표는 안 센다', () => {
    지도쓰기([곳, 계획, 지표('CAT-FQ-001'), 지표('CAT-FQ-002', { 못잼: '보스가 안 나온다' })]);
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([expect.stringContaining('학습이 안 닫힌 스테이지 1(stage:첫 맵)')]);
    판(1, '승 리');
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([expect.stringContaining('측정 3회가 안 된 지표 1(CAT-FQ-001 0회)')]);
    판(2, '패 배');
    판(3, '승 리');
    판(4, '패 배');
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([]);
  });

  it('학습 플레이는 측정에 안 센다 — 점수 최고 기록이 5번 이어 안 오르면 닫히고, 그 뒤 결과 창까지 간 치트 없는 판은 맞추기 판에서 져도 센다', () => {
    지도쓰기([곳, 계획, 지표('CAT-FQ-001')]);
    const 맞추기 = { 따라감: { 행동기록: [], 다시계산: [], 맞추기판: '이기는 안 없음' } };
    // 첫 플레이가 최고 기록(점수 100)이고 그 뒤 다섯 번 안 오르면 닫힌다
    for (const n of [1, 2, 3, 4, 5]) 판(n, '패 배', 맞추기);
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들).join('\n')).toContain('학습이 안 닫힌 스테이지 1');
    판(6, '패 배', 맞추기);
    판(7, '패 배', { 치트: true });
    판(8, '패 배', 맞추기);
    판(9, '패 배', 맞추기);
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들).join('\n')).toContain('측정 3회가 안 된 지표 1(CAT-FQ-001 2회)');
    판(10, '패 배', 맞추기);
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([]);
  });

  it('클리어할 스테이지가 아닌 곳에 단 지표는 판을 셀 수 없어 끝 조건에서 빠진다(지표 검사가 짚는다)', () => {
    지도쓰기([곳, 계획, 지표('CAT-FQ-001', { 스테이지: 'stage:없는 맵' })]);
    판(1, '승 리');
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([]);
  });
});

describe('지표 측정 중에는 상한이 없다 (2026-12-05 사용자)', () => {
  it('시뮬불가 · 미클리어 · 횟수를 이유로 단 못잼은 안 받는다 — 지표 검사가 짚고 끝 조건은 그 지표를 측정이 남은 것으로 센다', () => {
    const 게이트 = '게이트가 맞추기 판을 2판까지만 열어 측정 3회를 못 채운다';
    지도쓰기([곳, 계획, 지표('CAT-FQ-001', { 못잼: 게이트 }), 지표('CAT-FQ-002', { 못잼: '이 빌드에는 점수판이 없어 읽을 자리가 없다' })]);
    expect(지표걸림(지금지도(자료)!.줄들, 'CAT').join('\n')).toContain('probe:CAT-FQ-001 의 data.못잼 "게이트가 맞추기 판을');
    expect(지표걸림(지금지도(자료)!.줄들, 'CAT').join('\n')).not.toContain('probe:CAT-FQ-002');
    expect(정당한못잼('시뮬레이션상 불가로 닫혔다')).toBe(false);
    expect(정당한못잼('10회 미클리어')).toBe(false);
    expect(정당한못잼('이 빌드에는 사망 횟수를 보여 주는 UI 가 없다')).toBe(true);
    // 측정할 지표가 하나도 없으면(모두 정당한 못잼) 플레이 0회로 끝나지 않게 깰 곳으로 끝낸다
    지도쓰기([곳, 계획, 지표('CAT-FQ-003', { 못잼: '점수판이 없다' })]);
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([expect.stringContaining('아직 못 깬 곳 1')]);
    지도쓰기([곳, 계획, 지표('CAT-FQ-001', { 못잼: 게이트 }), 지표('CAT-FQ-002', { 못잼: '이 빌드에는 점수판이 없어 읽을 자리가 없다' })]);
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([expect.stringContaining('학습이 안 닫힌 스테이지 1(stage:첫 맵)')]);
    // 학습 중인 곳은 상한을 건다 — 상한이 없는 것은 학습이 닫힌 뒤 측정이 남은 곳이다
    expect(펀QA곳(지금지도(자료)!.줄들, [], 'stage:첫 맵')?.단계).toBe('학습');
  });

  it('지표가 있으면 클리어 못 한 스테이지도 학습이 닫힌 뒤 측정 3회로 끝나고, 지표 줄이 없는 옛 실행만 깰 곳으로 끝낸다', () => {
    지도쓰기([곳, 계획, 지표('CAT-FQ-001')]);
    const 단계 = () => 펀QA곳(지금지도(자료)!.줄들, 판기록들(자료), 'stage:첫 맵')?.단계;
    for (const n of [1, 2, 3]) 판(n, '패 배');
    expect(단계()).toBe('학습');
    for (const n of [4, 5]) 판(n, '패 배');
    expect(단계()).toBe('학습');
    판(6, '패 배');
    expect(단계()).toBe('측정');
    for (const n of [7, 8, 9]) 판(n, '패 배');
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([]);
    expect(단계()).toBe('끝');
    expect(측정플레이목록(자료, 지금지도(자료)!.줄들)).toEqual([{ 스테이지: 'stage:첫 맵', 닫힘: { 까닭: '점수 무향상', 마지막판: '20261205000000006-판' }, 이름들: ['20261205000000007-판', '20261205000000008-판', '20261205000000009-판'] }]);
    expect(리포트프롬프트('CAT', 자료)).toContain('stage:첫 맵 학습 닫힘(점수 무향상) · 측정 3회(20261205000000007-판');
    지도쓰기([곳, 계획]);
    expect(펀QA남은것(자료, 지금지도(자료)!.줄들)).toEqual([expect.stringContaining('아직 못 깬 곳 1(stage:첫 맵 9판)')]);
  });
});

describe('시간 한도로 끊겨 이어 부른 측정 플레이', () => {
  it('한 플레이로 세고, 리포트 세션에 앞 조각 이름을 같이 넘긴다 — 앞 웨이브 기록이 앞 조각에 있다', () => {
    지도쓰기([곳, 계획, 지표('CAT-FQ-001')]);
    for (const n of [1, 2, 3, 4, 5, 6]) 판(n, '패 배');
    판(7, '', { 끝글: [], 따라감: { 행동기록: [] } });
    판(8, '패 배', { 따라감: { 행동기록: [], 이어: '20261205000000007-판', 끝: '짐' } });
    expect(측정플레이목록(자료, 지금지도(자료)!.줄들)).toEqual([{ 스테이지: 'stage:첫 맵', 닫힘: { 까닭: '점수 무향상', 마지막판: '20261205000000006-판' }, 이름들: ['20261205000000008-판'], 조각: { '20261205000000008-판': ['20261205000000007-판'] } }]);
    expect(리포트프롬프트('CAT', 자료)).toContain('측정 1회(20261205000000008-판 + 시간 한도로 끊긴 앞 조각 20261205000000007-판)');
  });
});

describe('지표프롬프트', () => {
  it('지표가 없으면 001 부터, 앞 fun QA 의 지표가 있으면 번호를 두고 다음 번호부터 더하라고 한다', () => {
    지도쓰기([곳]);
    expect(지표프롬프트('CAT', 자료)).toContain('`CAT-FQ-001` 부터 단다');
    지도쓰기([곳, 지표('CAT-FQ-001'), 지표('CAT-FQ-004')]);
    const 글 = 지표프롬프트('CAT', 자료);
    expect(글).toContain('앞 fun QA 가 정한 지표 2건(CAT-FQ-001 · CAT-FQ-004)');
    expect(글).toContain('`CAT-FQ-005` 부터 더한다');
    expect(글).toContain(`npx tsx scripts/authoring-funqa.ts ${자료} CAT 지표`);
  });

  it('뒤집힌 지표의 번호는 다시 주지 않고, 앞 fun QA 가 못 잰 지표는 이번 빌드에서 다시 보라고 한다', () => {
    const 뒤집힌 = { ...지표('CAT-FQ-005'), key: 'probe:옛 지표', learned: { ...지표('CAT-FQ-005').learned, belief: 'OVERTURNED' } };
    지도쓰기([곳, 지표('CAT-FQ-001', { 못잼: '보스가 안 나온다' }), 뒤집힌]);
    const 글 = 지표프롬프트('CAT', 자료);
    expect(글).toContain('`CAT-FQ-006` 부터 더한다');
    expect(글).toContain('앞 fun QA 가 못 잰 지표 1건(CAT-FQ-001: 보스가 안 나온다)');
  });
});

describe('리포트읽기', () => {
  it('없거나 JSON 이 아니거나 모양이 틀리면 까닭을 준다', () => {
    expect(리포트읽기(자료, 'CGP')).toEqual({ 까닭: `${리포트자리} 가 없다` });
    쓰기('{ 깨짐');
    expect(리포트읽기(자료, 'CGP')).toMatchObject({ 까닭: expect.stringContaining('JSON 이 아니다') });
    쓰기(맞는리포트);
    expect(리포트읽기(자료, 'ARG')).toMatchObject({ 까닭: expect.stringContaining('FQ') });
  });

  it('맞으면 리포트를 준다', () => {
    쓰기(맞는리포트);
    expect(리포트읽기(자료, 'CGP')).toEqual({ 리포트: 맞는리포트 });
  });

  it('글 필드에 쓰지 않는 말이 있으면 까닭으로 내고, 단어를 끄면 모양만 본다. 이름 · 따옴표 안 원문은 안 본다', () => {
    const 걸린 = { ...맞는리포트, summary: '첫 맵을 3판 만에 깼어요', stages: [{ ...맞는리포트.stages[0], name: '판 고르기' }] };
    쓰기(걸린);
    expect(리포트읽기(자료, 'CGP')).toMatchObject({ 까닭: expect.stringMatching(/WORDS[\s\S]*summary[\s\S]*"판" → 버전/) });
    expect(리포트읽기(자료, 'CGP')).not.toMatchObject({ 까닭: expect.stringContaining('stages[0].name') });
    expect(리포트읽기(자료, 'CGP', false)).toEqual({ 리포트: 걸린 });
    쓰기({ ...맞는리포트, summary: '게임 안 "새로 시작" 버튼으로 다시 했어요' });
    expect(리포트읽기(자료, 'CGP')).toHaveProperty('리포트');
  });
});

describe('펀QA끝몸', () => {
  it('맞는 리포트는 되묻지 않고 DONE 으로 싣는다', async () => {
    쓰기(맞는리포트);
    const 되묻기 = vi.fn(async () => null);
    expect(await 펀QA끝몸(자료, 'CGP', [], 되묻기)).toEqual({ status: 'DONE', result: { funQa: 맞는리포트 } });
    expect(되묻기).not.toHaveBeenCalled();
  });

  it('틀리면 까닭을 실어 한 번 되묻고, 고쳐졌으면 DONE · 또 틀리면 FAILED 다', async () => {
    쓰기({ ...맞는리포트, summary: '' });
    const 고침 = vi.fn(async () => (쓰기(맞는리포트), null));
    expect(await 펀QA끝몸(자료, 'CGP', [], 고침)).toMatchObject({ status: 'DONE' });
    expect(고침).toHaveBeenCalledWith(expect.stringContaining('summary'));
    쓰기({ ...맞는리포트, summary: '' });
    expect(await 펀QA끝몸(자료, 'CGP', [], async () => null)).toMatchObject({ status: 'FAILED', error: expect.stringContaining('fun QA 리포트가 틀렸다') });
  });

  it('쓰지 않는 말은 한 번 되묻고, 다시 받아도 남으면 Fail 로 닫지 않고 올린다', async () => {
    const 걸린 = { ...맞는리포트, summary: '첫 맵을 3판 만에 깼어요' };
    쓰기(걸린);
    const 되묻기 = vi.fn(async () => null);
    expect(await 펀QA끝몸(자료, 'CGP', [], 되묻기)).toEqual({ status: 'DONE', result: { funQa: 걸린 } });
    expect(되묻기).toHaveBeenCalledWith(expect.stringContaining('"판" → 버전'));
  });

  it('되묻다 멈춤 · 한도로 끝나면 그 몸으로 끝낸다', async () => {
    const 멈춤 = { status: 'STOPPED', stopReason: 'LIMIT' };
    expect(await 펀QA끝몸(자료, 'CGP', [], async () => 멈춤)).toBe(멈춤);
  });

  it('리포트에 계정 원문이 섞였으면 올리지 않는다', async () => {
    쓰기({ ...맞는리포트, summary: '비밀번호 hunter2-secret 로 들어가 깼어요' });
    expect(await 펀QA끝몸(자료, 'CGP', ['hunter2-secret'], async () => null)).toMatchObject({ status: 'FAILED', error: expect.stringContaining('계정 원문') });
  });
});

describe('리포트프롬프트', () => {
  it('이번 판만 재라고 놀이시작을 싣고 접두사 번호 · 검사 명령을 준다', () => {
    writeFileSync(join(자료, 'game-learn.json'), JSON.stringify({ 쓴ms: 0, 세션: 1, 끝: true, 열쇠: [], 놀이시작: '20261130010000000' }));
    const 글 = 리포트프롬프트('CGP', 자료);
    expect(글).toContain('20261130010000000 이후');
    expect(글).toContain('CGP-FQ-001');
    expect(글).toContain(`npx tsx scripts/authoring-funqa.ts ${자료} CGP`);
    expect(글).toContain('지표를 스스로 정하고 항목 번호는 `CGP-FQ-001` 부터');
  });

  it('지도에 지표가 있으면 리포트 항목 id 가 그 번호가 아닐 때 까닭을 준다', () => {
    지도쓰기([곳, 지표('CGP-FQ-002')]);
    쓰기(맞는리포트);
    expect(리포트읽기(자료, 'CGP')).toEqual({ 까닭: expect.stringContaining('CGP-FQ-001 가 지도의 지표 번호가 아니다') });
    지도쓰기([곳, 지표('CGP-FQ-001')]);
    expect(리포트읽기(자료, 'CGP')).toEqual({ 리포트: 맞는리포트 });
  });

  it('지도에 지표가 있으면 항목 id 를 그 번호 그대로 쓰라고 한다', () => {
    지도쓰기([곳, 지표('CGP-FQ-001')]);
    expect(리포트프롬프트('CGP', 자료)).toContain('항목 id 는 그 지표 번호를 그대로 쓰고');
  });
});

describe('이번판수', () => {
  it('놀이시작 뒤 계획으로 해 본 판만 센다 — 웨이브 넘기기(치트) · 계획 없는 기록 · 앞 작성의 판은 안 센다', () => {
    mkdirSync(join(자료, 'game-play'));
    const 판 = (이름: string, 덮을: object = {}) => writeFileSync(join(자료, 'game-play', `${이름}.json`), JSON.stringify({ 값기록: { 계획: 'trial:a', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, ...덮을 }));
    writeFileSync(join(자료, 'game-learn.json'), JSON.stringify({ 쓴ms: 0, 세션: 0, 끝: false, 열쇠: [], 놀이시작: '20261130010000000' }));
    판('20261129000000000-판');
    판('20261130020000000-판');
    판('20261130030000000-정보모으기', { 치트: true });
    writeFileSync(join(자료, 'game-play', '20261130040000000-보기.json'), JSON.stringify({ 끝글: [] }));
    expect(이번판수(자료)).toBe(1);
  });
});

describe('학습 닫힘 저장', () => {
  it('놀이시작을 다시 적으면 앞 닫힘은 안 쓴다 — 다시 시작한 게임플레이가 학습을 건너뛰지 않게', () => {
    저장쓰기(자료, 'stage:첫 맵', { 까닭: '점수 무향상', 마지막판: '20261205000000001-판' });
    expect(Object.keys(저장읽기(자료))).toEqual(['stage:첫 맵']);
    상태쓰기(자료, { ...상태읽기(자료), 놀이시작: '20261205000000002' });
    expect(저장읽기(자료)).toEqual({});
  });
});
