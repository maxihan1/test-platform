// Fail 이유 표 검사 — 앱과 게임에서 실제로 난 오류가 어느 이유로 가는지, Fail 줄 밑에 붙는 말, 실행 명령이 찍고 적는 것
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { UNREAD } from '@platform/kit/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type 확인글 } from './authoring-fail-step.js';
import { type Fail판, Fail이유, Fail찾기, 가이드접두사, 같이찾기, 다시볼이유, 연결이유들, 이유말, 준비명령형태, 지금까지Fail말 } from './authoring-fail-why.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 폰실행 } from './authoring-run3-game.js';

const f = (오류: string, 확인?: 확인글): Fail판 => ({ 오류, 재료: 확인 === undefined ? {} : { 확인: { status: 'FAIL', ...확인 } } });
const 검증 = (문장: string, expected: unknown, actual: unknown, 덧: 확인글 = {}): Fail판 => f(`검증 실패: ${문장}`, { statement: 문장, expected, actual, ...덧 });

describe('연결이유들 — 서로 다른 케이스 셋이 같은 이유면 중단하는 이유', () => {
  it('이유 표에 있는 이름이고 수정 없이 한 번 다시 보는 이유다', () => {
    expect(연결이유들.size).toBe(2);
    for (const 이유 of 연결이유들) expect(다시볼이유('앱', 이유) || 다시볼이유('게임', 이유)).toBe(true);
  });
});

describe('Fail이유 — 앱', () => {
  it.each<[string, Fail판]>([
    ['값을 못 읽음', f('못 읽음: 알림이 보인다 — 목록이 비었다')],
    ['값을 못 읽음', f(UNREAD)],
    ['제한 시간 초과', f('Test timeout of 120000ms exceeded.', { statement: '앞 확인', expected: true, actual: false })],
    ['시작 상태가 다름', 검증('"팔로우 중" 표시가 노출된다', true, false, { blocker: true })],
    ['값을 못 읽음', 검증('이름이 보인다', '고양이', null)],
    ['참/거짓만 남음', 검증('"저장됨" 문구가 노출된다', true, false)],
    ['값이 다름', 검증('범위가 보인다', '공개', '비공개')],
    ['값이 다름', f("element (\"~닫기\") still not displayed after 10000ms", { statement: '개수가 맞다', expected: 3, actual: 2 })],
    ['연결이 끊김', f('WebDriverError: A new session could not be created. Details: session not created')],
    ['연결이 끊김', f('WebDriverError: 비전에 없는 세션: f1d2 when running "element" with method "POST"')],
    ['연결이 끊김', f('invalid session id: A session is either terminated or not started')],
    ['연결이 끊김', f('socket hang up')],
    ['요소를 못 찾음', f('element ("~sessions-list") still not displayed after 10000ms')],
    ['준비 API Fail', f('글 만들기 실패: HTTP 422 {"error":"…"}')],
    ['계정 값이 없음', f('계정 칸이 비었다 — 등록된 계정 값이 안 들어왔다')],
    ['요소를 못 찾음', f('element ("~로그인") still not displayed after 10000ms')],
  ])('%s', (이유, 판) => {
    expect(Fail이유('앱', 판)).toBe(이유);
  });
});

describe('Fail이유 — 게임', () => {
  const 명령 = 준비명령형태('체력은 `/gm stat` 으로 본다. 주소는 http://1.2.3.4/test/lobby 다. `/gm killall` 은 다 쓰러뜨린다');

  it.each<[string, Fail판]>([
    ['값을 못 읽음', f('못 읽음: 골드가 보인다')],
    ['시작 상태가 다름', f('장면이 로비 · 던전 가 아니다 — 지금 로그인')],
    ['시작 상태가 다름', 검증('체력이 100 이다', 100, 40, { blocker: true })],
    ['값이 아직 안 뜸', 검증('경험치가 보인다', '12', '-')],
    ['값을 못 읽음', 검증('이름이 보인다', '고양이', '')],
    ['시간을 재는 확인', 검증('3초 안에 문이 열린다', true, false)],
    ['참/거짓만 남음', 검증('상점 창이 뜬다', true, false)],
    ['준비 명령 글을 읽음', 검증('채팅에 "안녕" 이 보인다', '안녕', '[GM] 골드 100 지급')],
    ['값이 다름', 검증('골드가 보인다', '100', '90')],
    ['게임이 꺼짐', f('디바이스 팜이 게임 명령을 HTTP 502 로 거절했습니다: 게임이 답 없이 연결을 닫았습니다')],
    ['준비 명령 답이 없음', f('GM /gm data bag — [GM] data bag 끝 가 20초 안에 안 떴다 · 본 글:')],
    ['조작이 안 먹음', f('상점 창 7번 줄을 12번 끌어도 영역 안으로 못 올렸다')],
    ['조작이 안 먹음', f('Error: /Imp(Clone) 을 누를 자리 (1272, 381) 를 /Pot (3) 가 덮고 있습니다 — 3초 기다려도 그대로입니다')],
    ['오브젝트 주소가 틀림', f('/Canvas/Label/Text 에 맞는 것이 2개라 하나를 고를 수 없습니다 — [순번] · 조건을 더하거나 find-all 로 경로를 봅니다')],
    ['오브젝트가 없음', f('켜진 오브젝트 중에 /Canvas/PlayerBar/Label[0]/Text 이 없습니다')],
    ['기다렸는데 안 뜸', f('/PopupPanel(Clone)/TitleText 이 30초 안에 뜨지 않았습니다 (마지막: 없음)')],
    ['미션이 안 나아감', f('Error: 미션이 120초 동안 나아가지 않았습니다 (진행 0 / 목표 1)')],
    ['제한 시간 초과', f('Test timeout of 600000ms exceeded.')],
    ['그 밖', f('캐릭터 읽기(qa_player6) — 결과 없음')],
  ])('%s', (이유, 판) => {
    expect(Fail이유('게임', 판, 명령)).toBe(이유);
  });

  it('준비 명령은 가이드에 적힌 앞말로 안다. 주소의 경로는 명령이 아니고, 적힌 명령이 없으면 그 이유를 안 쓴다', () => {
    expect(명령?.test('[GM] 골드 100 지급')).toBe(true);
    expect(명령?.test('/test/lobby 를 불렀다')).toBe(false);
    expect(준비명령형태('시험 주소 http://1.2.3.4/test/lobby')).toBeNull();
    expect(Fail이유('게임', 검증('채팅에 "안녕" 이 보인다', '안녕', '[GM] 골드 100 지급'))).toBe('값이 다름');
  });

  it('준비 명령을 읽을 가이드는 케이스 접두사(tcId 앞부분)로 연다. 테스트 폴더 이름은 판정 기록에 tcId 가 없을 때만 쓴다', () => {
    const 기록 = new Map<string, Pick<돌린판, '케이스들'>[]>([['bro/a.spec.ts', [{}, { 케이스들: [{ tcId: 'BRMO-FN-001', 상태: '빨강', 오류: 'x' }] }]]]);
    expect(가이드접두사(기록, 'bro')).toBe('BRMO');
    expect(가이드접두사(new Map([['bro/a.spec.ts', [{}]]]), 'bro')).toBe('BRO');
  });
});

describe('다시볼이유', () => {
  it('같은 이유라도 앱과 게임이 다르고, 표에 없는 이름은 다시 볼 이유가 아니다', () => {
    expect([다시볼이유('앱', '시작 상태가 다름'), 다시볼이유('게임', '시작 상태가 다름')]).toEqual([false, true]);
    expect([다시볼이유('앱', '제한 시간 초과'), 다시볼이유('앱', '값이 다름'), 다시볼이유('게임', '옛 이름')]).toEqual([true, false, false]);
  });
});

describe('Fail찾기', () => {
  const 판 = (시작: number, 케이스들: 돌린판['케이스들'], 덧: Partial<돌린판> = {}): 돌린판 => ({ 기록: 'gate3-app-1.json', 시작, 느림: false, 끝: false, 상태들: ['unexpected'], 시간들: [], 오류: '판 오류', ...(케이스들 === undefined ? {} : { 케이스들 }), ...덧 });
  const 빨 = (오류: string) => ({ tcId: 'A', 상태: '빨강' as const, 오류 });

  it('수정한 뒤의 실행에서 찍힌 오류와 같은 것을 먼저, 없으면 가장 늦은 Fail 을 고른다', () => {
    const 판들 = [판(50, [빨('옛')]), 판(100, [빨('가')]), 판(200, [빨('나')]), 판(300, [{ tcId: 'A', 상태: '초록', 오류: null }], { 상태들: ['expected'] })];
    expect(Fail찾기(판들, 60, 'A', '가')?.오류).toBe('가');
    expect(Fail찾기(판들, 60, 'A', '옛')?.오류).toBe('나');
    expect(Fail찾기(판들, 250, 'A', '나')).toBeUndefined();
    expect(Fail찾기(undefined, 0, 'A', '나')).toBeUndefined();
  });

  it('그 케이스의 판정 없이 죽은 실행은 실행 한 번의 오류를 쓴다', () => {
    expect(Fail찾기([판(100, [{ tcId: 'B', 상태: '초록', 오류: null }])], 0, 'A', '판 오류')?.오류).toBe('판 오류');
  });
});

describe('이유말', () => {
  it('이유 · 작업 폴더부터의 사진 경로를 들여쓴 한 줄로 적는다. 재료가 없으면 이유만이다', () => {
    const 판: Fail판 = { 오류: '검증 실패: 범위가 보인다', 재료: { 확인: { statement: '범위가 보인다', expected: '공개', actual: '비공개' }, 사진: '/w/tree/artifacts/a/3.png' } };
    expect(이유말('앱', 판, 'A', '/w/tree')).toBe('  값이 다름 · 사진 artifacts/a/3.png');
    expect(이유말('앱', { 오류: '계정 칸이 비었다' }, null, '/w/tree')).toBe('  계정 값이 없음');
  });

  it('오류 줄이 뒤에 난 예외면 먼저 Fail 한 확인 문장과 두 값을 같이 적는다', () => {
    expect(이유말('앱', f('Test timeout of 120000ms exceeded.', { statement: '개수가 맞다', expected: 3, actual: 2 }), 'A', '/w')).toBe('  제한 시간 초과 · 먼저 Fail 한 확인 문장 "개수가 맞다" (기대 3 · 화면 2)');
  });
});

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

describe('폰실행 — Fail 줄 밑에 이유를 찍고 판정 줄에 남긴다', () => {
  it('참 · 거짓만 남은 확인이 Fail 이면 그 순간 화면에 글이 있었는지 찍는다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'fail-why-'));
    자리들.push(트리);
    mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'g', 'A-FN-001.spec.ts'), "export const 선언 = { platforms: ['android'] };\n");
    const 결과폴더 = join(트리, 'gate3');
    const 회차 = join(트리, 'artifacts', 'one');
    mkdirSync(결과폴더);
    mkdirSync(회차, { recursive: true });
    writeFileSync(join(회차, 'app-screen.xml'), '<a text="새 게시물"/><a text="홈"/>');
    writeFileSync(join(트리, 'base.z'), '');
    const 단계 = { status: 'FAIL', screenshotPath: join(회차, '2.png'), assertions: [{ statement: '"새 게시물" 문구가 노출된다', status: 'FAIL', expected: true, actual: false }] };
    const 첨부 = { name: 'platform-step', body: Buffer.from(JSON.stringify(단계)).toString('base64') };
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { writeFileSync } from 'node:fs';
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: [{ file: 'g/A-FN-001.spec.ts', specs: [{ tests: [{ projectName: 'android', status: 'unexpected', results: [{ duration: 1500, error: { message: '검증 실패: "새 게시물" 문구가 노출된다' }, attachments: [${JSON.stringify(첨부)}] }] }] }] }] }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 팜 = vi.fn(async (주소: string) => new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }] } }), { status: 200 }));
    const env = { PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: join(트리, 'base.z'), PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test' };
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toContain(
      ['- g/A-FN-001.spec.ts: 검증 실패: "새 게시물" 문구가 노출된다 (기대 true · 화면 false)', '  참/거짓만 남음 · 사진 artifacts/one/2.png · 화면 글 2건에 "새 게시물" 있음'].join('\n'),
    );
    const 줄 = JSON.parse(readFileSync(join(결과폴더, 'gate3-app-빨강.jsonl'), 'utf8').trim()) as Record<string, unknown>;
    expect(줄).toMatchObject({ 파일: 'g/A-FN-001.spec.ts', 이유: '참/거짓만 남음', ms: 1500 });
    expect(줄.기록).toMatch(/^gate3-app-/);
  });
});

describe('Fail 줄 밑에 붙는 다른 디바이스 파일 (작성 §3.6 "검증" 2)', () => {
  it('이유를 가져온 실행의 Fail 줄 것만 붙이고, Fail 줄을 남기지 않은 고장 내 보기 실행이면 앞 실행 것을 붙이지 않는다', () => {
    const 앞: 돌린판 = { 기록: 'a.json', 시작: 100, 느림: false, 끝: false, 상태들: ['unexpected'], 시간들: [10], 오류: 'x' };
    const 고장: 돌린판 = { ...앞, 기록: 'b.json', 시작: 200 };
    const 케이스: 돌린판 = { ...앞, 기록: 'c.json', 시작: 300, 오류: 'y', 케이스들: [{ tcId: 'A-1', 상태: '빨강', 오류: 'y' }] };
    const 같이 = 같이찾기([
      { 파일: 'g/A.spec.ts', tcId: null, 수정: 0, 오류: 'x', 기록: 'a.json', 같이: ['g/B.spec.ts'] },
      { 파일: 'g/C.spec.ts', tcId: 'A-1', 수정: 0, 오류: 'y', 기록: 'c.json', 같이: ['g/D.spec.ts'] },
    ]);
    expect(같이('g/A.spec.ts', [앞, 고장], Fail찾기([앞, 고장], 0, null, 'x')!, null)).toBeUndefined();
    expect(같이('g/A.spec.ts', [앞], Fail찾기([앞], 0, null, 'x')!, null)).toEqual(['g/B.spec.ts']);
    expect(같이('g/C.spec.ts', [케이스], Fail찾기([케이스], 0, 'A-1', 'y')!, 'A-1')).toEqual(['g/D.spec.ts']);
  });

  it('한 실행이 파일 여럿을 같이 실행해 기록 이름이 같아도 그 파일의 Fail 줄 것만 붙인다', () => {
    const 판: 돌린판 = { 기록: 'a.json', 시작: 100, 느림: false, 끝: false, 상태들: ['unexpected'], 시간들: [10], 오류: 'x' };
    const 같이 = 같이찾기([
      { 파일: 'g/A.spec.ts', tcId: null, 수정: 0, 오류: 'x', 기록: 'a.json', 같이: ['g/X.spec.ts'] },
      { 파일: 'g/B.spec.ts', tcId: null, 수정: 0, 오류: 'x', 기록: 'a.json', 같이: ['g/Y.spec.ts'] },
    ]);
    expect(같이('g/A.spec.ts', [판], Fail찾기([판], 0, null, 'x')!, null)).toEqual(['g/X.spec.ts']);
    expect(같이('g/B.spec.ts', [판], Fail찾기([판], 0, null, 'x')!, null)).toEqual(['g/Y.spec.ts']);
  });
});

describe('지금까지Fail말 — 뒤에서 실행하는 동안 지금까지 난 Fail', () => {
  const 줄 = (파일: string, tcId: string | null, 오류: string | null, 실행: number, 기록: string, 이유?: string) => ({ 파일, tcId, 수정: 0, 오류, 실행, 기록, ...(이유 === undefined ? {} : { 이유 }) });

  it('띄운 뒤 시작한 실행만 보고 케이스마다 마지막 줄로 정하며, 이유별 건수와 기록 자리를 적는다', () => {
    const 줄들 = [
      줄('g/A.spec.ts', null, '검증 실패: 맞다', 50, 'gate3-app-2~A1~1.json', '값이 다름'),
      줄('g/B.spec.ts', 'B-1', '검증 실패: 맞다\n자세히', 100, 'gate3-app-3~A1~1.json', '값이 다름'),
      줄('g/B.spec.ts', 'B-2', 'element ("~로그인") still not displayed', 100, 'gate3-app-3~A1~1.json', '요소를 못 찾음'),
      줄('g/C.spec.ts', null, '검증 실패: 다르다', 100, 'gate3-app-3.1~A1~1.json', '값이 다름'),
      줄('g/C.spec.ts', null, null, 120, 'gate3-app-3.2~A1~1.json'),
    ];
    expect(지금까지Fail말(줄들, 100, '/w/artifacts/playwright')).toBe([
      '지금까지 Fail 2건(값이 다름 1건 · 요소를 못 찾음 1건). 기다리는 동안 그 기록을 먼저 본다. 수정은 차수가 완료된 뒤 모아서 한다',
      '- g/B.spec.ts B-1: 값이 다름 · 검증 실패: 맞다 · /w/artifacts/playwright/gate3-app-3~A1~1',
      '- g/B.spec.ts B-2: 요소를 못 찾음 · element ("~로그인") still not displayed · /w/artifacts/playwright/gate3-app-3~A1~1',
    ].join('\n'));
    expect(지금까지Fail말(줄들.slice(0, 1), 100, '/w')).toBeNull();
  });

  it('그 Fail 시각에 다른 디바이스에서 실행하던 파일이 있으면 줄 끝에 다섯까지 적는다 (AHI-F1-07)', () => {
    const 같이 = ['g/B.spec.ts', 'g/C.spec.ts', 'g/D.spec.ts', 'g/E.spec.ts', 'g/F.spec.ts', 'g/G.spec.ts'];
    expect(지금까지Fail말([{ ...줄('g/A.spec.ts', 'A-1', '검증 실패: 맞다', 100, 'gate3-app-3~A1~1.json', '값이 다름'), 같이 }], 100, '/w')!.split('\n')[1]).toBe(
      '- g/A.spec.ts A-1: 값이 다름 · 검증 실패: 맞다 · /w/gate3-app-3~A1~1 · 그때 다른 디바이스에서 실행 중 g/B.spec.ts, g/C.spec.ts, g/D.spec.ts, g/E.spec.ts, g/F.spec.ts, 외 1건',
    );
  });

  it('10건이 넘으면 10건까지 적고 남은 수를 적는다', () => {
    const 줄들 = Array.from({ length: 12 }, (_, i) => 줄(`g/T${String(i).padStart(2, '0')}.spec.ts`, null, '검증 실패: 맞다', 100, `gate3-app-3.${i}~A1~1.json`, '값이 다름'));
    const 말 = 지금까지Fail말(줄들, 100, '/w')!.split('\n');
    expect(말[0]).toMatch(/^지금까지 Fail 12건\(값이 다름 12건\)/);
    expect(말).toHaveLength(12);
    expect(말.at(-1)).toBe('- 외 2건');
  });
});
