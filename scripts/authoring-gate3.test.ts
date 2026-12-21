// 돌려 본 결과 기록 판정 검사 — Playwright json 리포터 모양(최상위 suites[].file · specs[].tests[].projectName)
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { 다름읽기, 다름파일, 맞대기다름이름 } from './authoring-app-differs.js';
import { 차수읽기, 차수적기 } from './authoring-rounds.js';
import { type 돌린기록, 기록남기며비우기, 끝검사줄들, 끝돌려보기경고, 앱케이스나누기, 남은임시도우미, 살필케이스, 파일상태보기, 판들읽기 } from './authoring-gate3.js';
import { 사건읽기, 사건적기 } from './authoring-phone-plan.js';
import { 빨강줄읽기, 빨강줄적기 } from './authoring-proc-rerun.js';

describe('남은 임시 도우미 (작성 §3.6 팬아웃 · 2026-10-04)', () => {
  it('공용으로 옮기지 않은 draft 파일이 남으면 경고한다', () => {
    expect(남은임시도우미(['mkt/components/header.component.ts', 'mkt/components/draft-cart.component.ts', 'mkt/MKT-FN-001.spec.ts'])).toBe(
      '⚠️ 공용으로 옮기지 않은 임시 도우미 1개 — mkt/components/draft-cart.component.ts',
    );
  });

  it('helpers 아래 draft 파일도 잡는다 — 옛 components 자리와 둘 다', () => {
    expect(남은임시도우미(['mkt/helpers/login.helper.ts', 'mkt/helpers/draft-cart.helper.ts', 'mkt/components/draft-pay.component.ts'])).toBe(
      '⚠️ 공용으로 옮기지 않은 임시 도우미 2개 — mkt/helpers/draft-cart.helper.ts · mkt/components/draft-pay.component.ts',
    );
  });

  it('없으면 null', () => {
    expect(남은임시도우미(['mkt/components/header.component.ts', 'mkt/helpers/login.helper.ts', 'mkt/pages/draft-list.page.ts'])).toBeNull();
  });
});

const 시작 = '2026-10-03T10:00:00.000Z';
const 뒤 = '2026-10-03T10:30:00.000Z';
const 앞수정 = Date.parse(시작) - 60_000;

/** 파일마다 데스크톱 결과를 상태 수만큼 담은 결과 글 하나 */
const 결과 = (파일들: Record<string, string[]>, 덧: { workers?: number; startTime?: string; slowApi?: boolean } = {}) =>
  JSON.stringify({
    config: { workers: 덧.workers ?? 1, metadata: { slowApi: 덧.slowApi ?? true } },
    stats: { startTime: 덧.startTime ?? 시작 },
    suites: Object.entries(파일들).map(([file, 상태들]) => ({
      file,
      specs: 상태들.map((status) => ({ file: '../packages/kit/src/runtime/test.ts', tests: [시험(status)] })),
    })),
  });

/** 끝까지 돈 회차 — 보류의 skipped 는 kit 의 test.skip 이 skip 표시를 단다 */
const 시험 = (status: string, projectName = 'desktop') => ({
  projectName,
  status,
  results: [{ duration: 1000 }],
  ...(status === 'skipped' ? { annotations: [{ type: 'skip' }] } : {}),
});

let 번호 = 0;
const 끝 = (글: string): 돌린기록 => ({ 이름: `gate3-final-${++번호}.json`, 글 });
const 보조 = (글: string): 돌린기록 => ({ 이름: `gate3-part-shop-${++번호}.json`, 글 });

const 셋 = ['expected', 'expected', 'expected'];
const 하나 = ['expected'];
const 수정 = (...파일들: string[]) => Object.fromEntries(파일들.map((f) => [f, 앞수정]));

describe('마지막 전체 돌려 보기 경고 (작성 §3.6 · 2026-10-26 사용자 — 보조 AI 한 판 + 마지막 3번)', () => {
  it('보조 AI 한 판 뒤 마지막 3번이 다 초록이면 된다', () => {
    expect(
      끝돌려보기경고([보조(결과({ 'mkt/A.spec.ts': 하나 }, { workers: 2 })), 끝(결과({ 'mkt/A.spec.ts': 셋 }, { startTime: 뒤 }))], 수정('mkt/A.spec.ts')),
    ).toBeNull();
  });

  it('보조 AI 3번 + 마지막 1번이면 경고 — 이어받은 옛 보조 3번 기록은 근거가 아니다 (PRD-F15-01)', () => {
    expect(
      끝돌려보기경고([보조(결과({ 'mkt/A.spec.ts': 셋 }, { workers: 2 })), 끝(결과({ 'mkt/A.spec.ts': 하나 }, { startTime: 뒤 }))], 수정('mkt/A.spec.ts')),
    ).toMatch(/마지막 수정 뒤 합쳐 3번 Pass 하지 못한 파일 1개/);
  });

  it('마지막 기록이 3번 다 초록이면 그것 하나로 된다 — 합친 뒤 고친 케이스', () => {
    expect(끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': 셋, 'mkt/B.spec.ts': 셋 }))], 수정('mkt/A.spec.ts', 'mkt/B.spec.ts'))).toBeNull();
  });

  it('보조 AI 기록만 있고 마지막 전체 돌려 보기에 없으면 경고', () => {
    expect(끝돌려보기경고([보조(결과({ 'mkt/A.spec.ts': 셋 }))], 수정('mkt/A.spec.ts'))).toMatch(/마지막 전체 돌려 보기에서 빠진 파일 1개/);
  });

  it('같은 확인 문장으로 두 번 Fail 해 2회로 끝낸 파일은 따로 세고, 일부러 안 늦춘 마지막 1번을 「늦추지 않고 돈 파일」로 세지 않는다', () => {
    const 빨강 = (덧: { startTime?: string; slowApi?: boolean }) =>
      JSON.stringify({
        config: { workers: 1, metadata: { slowApi: 덧.slowApi ?? true } },
        stats: { startTime: 덧.startTime ?? 시작 },
        suites: [{ file: 'mkt/A.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'unexpected', results: [{ duration: 1000, error: { message: 'Error: 검증 실패: 금액이 49,999원이다\n    at x' } }] }] }] }],
      });
    const 경고 = 끝돌려보기경고([보조(빨강({})), 끝(빨강({ startTime: 뒤, slowApi: false }))], 수정('mkt/A.spec.ts'));
    expect(경고).toMatch(/같은 확인 문장으로 두 번 Fail 해 3번을 안 채운 파일 1개/);
    expect(경고).toMatch(/실패 1회/);
    expect(경고).not.toMatch(/늦추지 않고 돈 파일/);
  });

  it('마지막 1번만 있고 마지막 수정 뒤 합쳐 3번 Pass 한 기록이 없으면 경고', () => {
    expect(끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': 하나 }))], 수정('mkt/A.spec.ts'))).toMatch(/마지막 수정 뒤 합쳐 3번 Pass 하지 못한 파일 1개/);
  });

  it('보조 AI 한 판이 빨강이어도 고친 뒤 마지막 3번이 다 초록이면 된다', () => {
    const 사이 = Date.parse(시작) + 60_000;
    expect(
      끝돌려보기경고([보조(결과({ 'mkt/A.spec.ts': ['unexpected'] })), 끝(결과({ 'mkt/A.spec.ts': 셋 }, { startTime: 뒤 }))], { 'mkt/A.spec.ts': 사이 }),
    ).toBeNull();
  });

  it('차례로 나눠 돈 덩어리 여럿을 합쳐 본다', () => {
    expect(
      끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': 셋 })), 끝(결과({ 'mkt/B.spec.ts': 셋 }))], 수정('mkt/A.spec.ts', 'mkt/B.spec.ts')),
    ).toBeNull();
  });

  it('실패는 마지막 기록 가운데 가장 늦은 것으로 센다 — 고친 파일만 뒤에 다시 돌렸으면 경고가 없다', () => {
    const 고친때 = Date.parse(시작) + 60_000;
    expect(
      끝돌려보기경고(
        [끝(결과({ 'mkt/A.spec.ts': 셋, 'mkt/B.spec.ts': ['expected', 'unexpected', 'expected'] })), 끝(결과({ 'mkt/B.spec.ts': 셋 }, { startTime: 뒤 }))],
        { 'mkt/A.spec.ts': 앞수정, 'mkt/B.spec.ts': 고친때 },
      ),
    ).toBeNull();
    expect(끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': ['unexpected', 'unexpected', 'unexpected'] }))], 수정('mkt/A.spec.ts'))).toMatch(/실패 3회/);
  });

  it('보류 케이스의 skipped 3회도 3번으로 센다', () => {
    expect(끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': ['skipped', 'skipped', 'skipped'] }))], 수정('mkt/A.spec.ts'))).toBeNull();
  });

  it('값을 못 읽어 건너뛴(UNREAD) 단일 케이스는 보류의 skipped 와 달리 빨강으로 센다', () => {
    const 못읽음 = JSON.stringify({
      config: { workers: 1, metadata: { slowApi: true } },
      stats: { startTime: 시작 },
      suites: [{ file: 'mkt/A.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'skipped', annotations: [{ type: 'skip', description: 'UNREAD' }], results: [{ duration: 1000 }] }] }] }],
    });
    const 읽음 = 판들읽기([끝(못읽음)])!;
    expect(읽음.판들.get('mkt/A.spec.ts\0desktop')).toMatchObject([{ 상태들: ['unexpected'], 오류: expect.stringMatching(/^못 읽음/) }]);
    expect(파일상태보기(읽음.판들.get('mkt/A.spec.ts\0desktop'), 앞수정).셋).toBe(false);
  });

  it('사라지는 문구 확인만 못 읽고 서버 확인은 Pass 인 단일 케이스는 빨강으로 안 세고 그 문장을 남긴다 (5-stable-app.md "기다림" 3)', () => {
    const 절차 = { assertions: [{ statement: '고정 글이 1건 늘어난다', status: 'PASS' }, { statement: '"고정됨" 스낵바가 노출된다', status: 'NA' }] };
    const 기록 = JSON.stringify({
      config: { workers: 1, metadata: { slowApi: true } },
      stats: { startTime: 시작 },
      suites: [{ file: 'mkt/A.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'skipped', annotations: [{ type: 'skip', description: 'UNREAD' }], results: [{ duration: 1000, attachments: [{ name: 'platform-step', body: Buffer.from(JSON.stringify(절차)).toString('base64') }] }] }] }] }],
    });
    expect(판들읽기([끝(기록)])!.판들.get('mkt/A.spec.ts\0desktop')).toMatchObject([{ 상태들: ['skipped'], 오류: null, 사라진문구: '"고정됨" 스낵바가 노출된다' }]);
  });

  it('기록이 없거나 깨졌으면 경고', () => {
    expect(끝돌려보기경고([], 수정('mkt/A.spec.ts'))).toMatch(/^⚠️ 마지막 전체 돌려 보기가 규칙대로 돌지 않았다 — 돌려 본 기록이 없다/);
    expect(끝돌려보기경고([끝('{깨짐')], 수정('mkt/A.spec.ts'))).toMatch(/기록을 못 읽었다/);
  });

  it('마지막 기록을 동시에 돌렸으면 경고 — 보조 AI 기록은 PC · 휴대폰을 한 번에 돌려 동시 둘이어도 된다', () => {
    expect(끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': 셋 }, { workers: 3 }))], 수정('mkt/A.spec.ts'))).toMatch(/동시 3개/);
    expect(
      끝돌려보기경고([보조(결과({ 'mkt/A.spec.ts': 하나 }, { workers: 2 })), 끝(결과({ 'mkt/A.spec.ts': 셋 }, { startTime: 뒤 }))], 수정('mkt/A.spec.ts')),
    ).toBeNull();
  });

  it('응답을 늦추지 않고 돈 마지막 기록은 3번 근거가 아니고 따로 센다 (PRD-F9-35)', () => {
    expect(끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': 셋 }, { slowApi: false }))], 수정('mkt/A.spec.ts'))).toMatch(
      /마지막 수정 뒤 합쳐 3번 Pass 하지 못한 파일 1개 · 서버 응답을 늦추지 않고 돈 파일 1개/,
    );
  });

  it('돌려 보지 않은 파일을 센다 · 휴대폰 결과는 세지 않는다 — PC 만', () => {
    const 휴대폰만 = JSON.stringify({
      config: { workers: 1 },
      stats: { startTime: 시작 },
      suites: [{ file: 'mkt/A.spec.ts', specs: [0, 1, 2].map(() => ({ tests: [시험('expected', 'mobile')] })) }],
    });
    expect(끝돌려보기경고([끝(휴대폰만)], 수정('mkt/A.spec.ts', 'mkt/B.spec.ts'))).toMatch(/돌려 보지 않은 파일 2개/);
  });

  it('하위 묶음(describe) 안의 결과도 위 파일 이름으로 센다', () => {
    const 글 = JSON.stringify({
      config: { workers: 1, metadata: { slowApi: true } },
      stats: { startTime: 시작 },
      suites: [{ file: 'mkt/A.spec.ts', suites: [{ specs: [0, 1, 2].map(() => ({ tests: [시험('expected')] })) }] }],
    });
    expect(끝돌려보기경고([끝(글)], 수정('mkt/A.spec.ts'))).toBeNull();
  });

  it('그 파일이나 그것이 쓰는 Page Object 를 모든 기록 뒤에 고쳤으면 경고', () => {
    expect(끝돌려보기경고([끝(결과({ 'mkt/A.spec.ts': 셋 }))], { 'mkt/A.spec.ts': Date.parse(시작) + 60_000 })).toMatch(
      /마지막으로 돌린 뒤에 고친 파일 1개/,
    );
  });

  it('전체 시간 상한에 잘려 못 돈 회차(표시 없는 skipped)는 세지 않는다 — 보류의 skipped 와 가른다 (2026-10-19 실측)', () => {
    const 글 = JSON.stringify({
      config: { workers: 1, metadata: { slowApi: true } },
      stats: { startTime: 시작 },
      suites: [
        {
          file: 'mkt/A.spec.ts',
          specs: [
            { tests: [시험('expected')] },
            { tests: [{ projectName: 'desktop', status: 'skipped', results: [] }] },
            { tests: [{ projectName: 'desktop', status: 'skipped', results: [{ duration: 0 }] }] },
          ],
        },
      ],
    });
    expect(판들읽기([끝(글)])?.판들.get('mkt/A.spec.ts\0desktop')?.[0]?.상태들).toEqual(['expected']);
    expect(끝돌려보기경고([끝(글)], 수정('mkt/A.spec.ts'))).toMatch(/마지막 수정 뒤 합쳐 3번 Pass 하지 못한 파일 1개/);
  });

  it('볼 케이스가 없으면(표만 고친 작성) 기록이 없어도 경고하지 않는다', () => {
    expect(끝돌려보기경고([], {})).toBeNull();
  });
});

describe('끝검사줄들 — 앱 케이스는 웹 돌려 보기로 세지 않는다 (작성 §3.6 「앱 화면」 · APP-F1-09 · 폰 줄은 폰끝검사 — PRD-F16-02)', () => {
  const 앱케이스 = "export const spec = defineCase({ tcId: 'MDA-FN-002', platforms: ['android'] });\n";
  const 웹케이스 = "export const spec = defineCase({ tcId: 'MDA-FN-003' });\n";

  it('PC 프로젝트에서 건너뛴 앱 케이스를 3번 다 초록으로 세지 않는다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'gate3-트리-'));
    const 기록 = mkdtempSync(join(tmpdir(), 'gate3-기록-'));
    mkdirSync(join(트리, 'tests', 'mda'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mda', 'MDA-FN-002.spec.ts'), 앱케이스);
    writeFileSync(join(트리, 'tests', 'mda', 'MDA-FN-003.spec.ts'), 웹케이스);
    const 나중 = new Date(Date.now() + 60_000).toISOString();
    const 파일들 = { 'mda/MDA-FN-002.spec.ts': ['skipped', 'skipped', 'skipped'], 'mda/MDA-FN-003.spec.ts': 셋 };
    writeFileSync(join(기록, 'gate3-final-1.json'), 결과(파일들, { startTime: 나중 }));

    const 줄들 = 끝검사줄들(기록, 트리, 'mda', ['tests/mda/MDA-FN-002.spec.ts', 'tests/mda/MDA-FN-003.spec.ts']);

    expect(줄들.some((줄) => 줄.includes('앱 케이스'))).toBe(false);
    expect(줄들.some((줄) => 줄.includes('규칙대로 돌지 않았다'))).toBe(false);
  });

  it('앱케이스나누기 — 여러 줄 · 끝 쉼표 형태도 앱 케이스로 빼고, 볼 케이스가 아닌 앱 케이스는 건드리지 않는다', () => {
    const 파일들 = [
      { 경로: 'mda/A.spec.ts', 글: "defineCase({ tcId: 'MDA-FN-004', platforms: [\n    'android',\n  ] })" },
      { 경로: 'mda/B.spec.ts', 글: 웹케이스 },
      { 경로: 'mda/C.spec.ts', 글: 앱케이스 },
    ];
    expect(앱케이스나누기(파일들, { 'mda/A.spec.ts': 1, 'mda/B.spec.ts': 2 })).toEqual({ 앱: ['mda/A.spec.ts'], 나머지: { 'mda/B.spec.ts': 2 } });
  });

  it('앱케이스나누기 — PC 게임 케이스(윈도우 값 · 패드 값 여럿)도 웹 돌려 보기에서 뺀다', () => {
    const 파일들 = [
      { 경로: 'ash/A.spec.ts', 글: "defineCase({ tcId: 'ASH-FN-001', platforms: ['windows'] })" },
      { 경로: 'ash/B.spec.ts', 글: "defineCase({ tcId: 'ASH-FN-002', platforms: ['windows-ps5', 'windows-xbox'] })" },
      { 경로: 'ash/C.spec.ts', 글: 웹케이스 },
    ];
    expect(앱케이스나누기(파일들, { 'ash/A.spec.ts': 1, 'ash/B.spec.ts': 2, 'ash/C.spec.ts': 3 })).toEqual({ 앱: ['ash/A.spec.ts', 'ash/B.spec.ts'], 나머지: { 'ash/C.spec.ts': 3 } });
  });

  it('held 줄만 단 웹 케이스는 앞 기록의 Fail 을 세지 않는다 — held 줄만 단 것은 다시 실행하지 않는다 (2026-12-06)', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'gate3-트리-'));
    const 기록 = mkdtempSync(join(tmpdir(), 'gate3-기록-'));
    mkdirSync(join(트리, 'tests', 'mda'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mda', 'MDA-FN-003.spec.ts'), "export const spec = defineCase({\n  tcId: 'MDA-FN-003',\n  held: '보류 — 서버 오류(5xx): GET /x',\n});\n");
    const 나중 = new Date(Date.now() + 60_000).toISOString();
    writeFileSync(join(기록, 'gate3-final-1.json'), 결과({ 'mda/MDA-FN-003.spec.ts': ['unexpected', 'unexpected', 'unexpected'] }, { startTime: 나중 }));

    const 줄들 = 끝검사줄들(기록, 트리, 'mda', ['tests/mda/MDA-FN-003.spec.ts']);

    expect(줄들.filter((줄) => 줄.startsWith('⚠️'))).toEqual([]);
  });

  it('Fail 누적 3번으로 제외한 웹 케이스는 마지막 전체 돌려 보기 경고에서 빼고 따로 한 줄로 싣는다 (ARL-F3-01)', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'gate3-트리-'));
    const 기록 = mkdtempSync(join(tmpdir(), 'gate3-기록-'));
    mkdirSync(join(트리, 'tests', 'mda'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mda', 'MDA-FN-003.spec.ts'), 웹케이스);
    빨강줄적기(기록, 'gate3-web', [1, 2, 3].map((실행) => ({ 파일: 'mda/MDA-FN-003.spec.ts', tcId: null, 수정: 0, 오류: '요소 없음', 실행 })));

    const 줄들 = 끝검사줄들(기록, 트리, 'mda', ['tests/mda/MDA-FN-003.spec.ts']);

    expect(줄들.filter((줄) => 줄.startsWith('⚠️'))).toEqual(['⚠️ 3번 Fail 로 제외해 더 수정하지 않은 웹 · API 케이스 1건 — mda/MDA-FN-003.spec.ts']);
  });

  it('앱 케이스만 바꿨으면 돌려 본 기록이 없어도 웹 경고를 내지 않는다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'gate3-트리-'));
    const 기록 = mkdtempSync(join(tmpdir(), 'gate3-기록-'));
    mkdirSync(join(트리, 'tests', 'mda'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mda', 'MDA-FN-002.spec.ts'), 앱케이스);

    const 줄들 = 끝검사줄들(기록, 트리, 'mda', ['tests/mda/MDA-FN-002.spec.ts']);

    expect(줄들.filter((줄) => 줄.startsWith('⚠️'))).toEqual([]);
  });
});

describe('기록남기며비우기 — 끊긴 자리부터 다시 시작할 때 (§7 「이어하기」 · 2026-10-19)', () => {
  it('돌려 본 기록 · 서브에이전트 보고 · 용어 조각만 남기고 나머지는 지운다 — 링크는 따라가지 않는다', () => {
    const 바깥 = mkdtempSync(join(tmpdir(), 'gate3-바깥-'));
    const 임시 = mkdtempSync(join(tmpdir(), 'gate3-임시-'));
    writeFileSync(join(바깥, '남의것.json'), '{"비밀":1}');
    writeFileSync(join(임시, 'gate3-final-1.json'), '{"끝":1}');
    writeFileSync(join(임시, 'gate3-part-shop-2.json'), '{"보조":1}');
    writeFileSync(join(임시, 'once-shop-1.json'), '{"한번":1}');
    writeFileSync(join(임시, 'summary-shop.md'), '보고');
    writeFileSync(join(임시, 'secret-scan.mjs'), '앞 자식 캐시');
    writeFileSync(join(임시, 'gate3-final-1.log'), '긴 로그');
    mkdirSync(join(임시, 'glossary'));
    writeFileSync(join(임시, 'glossary', 'shop.md'), '용어');
    symlinkSync(join(바깥, '남의것.json'), join(임시, 'gate3-final-9.json'));

    const 수 = 기록남기며비우기(임시, () => {
      rmSync(임시, { recursive: true, force: true });
      mkdirSync(임시);
    });

    expect(수).toBe(5);
    expect(readdirSync(임시).sort()).toEqual(['gate3-final-1.json', 'gate3-part-shop-2.json', 'glossary', 'once-shop-1.json', 'summary-shop.md']);
    expect(readFileSync(join(임시, 'glossary', 'shop.md'), 'utf8')).toBe('용어');
    expect(readFileSync(join(임시, 'gate3-part-shop-2.json'), 'utf8')).toBe('{"보조":1}');
  });

  it('기획서와 다름 표시와 Fail 을 누적으로 세는 줄을 남긴다. 없으면 이어하기 뒤 같은 케이스를 다시 실행하고 0 부터 센다(MDA #16183 → #16190 · ARL D5)', () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'gate3-임시-'));
    writeFileSync(다름파일(임시), 'MDA-001 금액 다름\n');
    writeFileSync(join(임시, 맞대기다름이름), 'MDA-002 기획서 비교 표에서 다름: MDA-REQ-002\n');
    빨강줄적기(임시, 'gate3-app', [{ 파일: 'mda/TP-001.spec.ts', tcId: 'MDA-001', 수정: 1, 오류: '값 다름' }]);
    빨강줄적기(임시, 'gate3-game', [{ 파일: 'mdo/TP-001.spec.ts', tcId: 'MDO-001', 수정: 1, 오류: '값 다름' }]);
    빨강줄적기(임시, 'gate3-web', [{ 파일: 'mdw/MDW-001.spec.ts', tcId: null, 수정: 1, 오류: '요소 없음', 실행: 2 }]);

    기록남기며비우기(임시, () => {
      rmSync(임시, { recursive: true, force: true });
      mkdirSync(임시);
    });

    expect([...다름읽기(임시)]).toEqual(['MDA-001', 'MDA-002']);
    expect(빨강줄읽기(임시, 'gate3-app')).toEqual([{ 파일: 'mda/TP-001.spec.ts', tcId: 'MDA-001', 수정: 1, 오류: '값 다름' }]);
    expect(빨강줄읽기(임시, 'gate3-game')).toEqual([{ 파일: 'mdo/TP-001.spec.ts', tcId: 'MDO-001', 수정: 1, 오류: '값 다름' }]);
    expect(빨강줄읽기(임시, 'gate3-web')).toEqual([{ 파일: 'mdw/MDW-001.spec.ts', tcId: null, 수정: 1, 오류: '요소 없음', 실행: 2 }]);
  });

  it('나누기 사건도 남긴다. 없으면 이어하기 전 부름의 한 대 이유 · 계획 틀림이 결과 요약에서 누락된다 (AHI-F1-07)', () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'gate3-임시-'));
    사건적기(임시, '한대', ['계정 모자람']);
    사건적기(임시, '계획틀림', ['mda/TP-001.spec.ts']);
    기록남기며비우기(임시, () => {
      rmSync(임시, { recursive: true, force: true });
      mkdirSync(임시);
    });
    expect([...사건읽기(임시)].map(([k, v]) => [k, [...v]])).toEqual([['한대', ['계정 모자람']], ['계획틀림', ['mda/TP-001.spec.ts']]]);
  });

  it('차수 기록도 남긴다. 없으면 이어하기마다 1차부터 다시 세어 3차 상한이 없는 것과 같다 (2026-12-09 사용자 E1)', () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'gate3-임시-'));
    for (const k of ['gate3-app', 'gate3-game', 'gate3-web']) 차수적기(임시, k, { 번: 1, 시작: 5, 대상: { 'a.spec.ts': 1 } });
    기록남기며비우기(임시, () => {
      rmSync(임시, { recursive: true, force: true });
      mkdirSync(임시);
    });
    for (const k of ['gate3-app', 'gate3-game', 'gate3-web']) expect(차수읽기(임시, k)).toEqual([{ 번: 1, 시작: 5, 대상: { 'a.spec.ts': 1 } }]);
  });
});

describe('판들읽기 — 돌려 보기 명령이 다음 차례 길이와 빨간 이유를 읽는다', () => {
  it('회차 시간과 빨간 회차의 첫 오류 줄(색 글자 뺌)을 담는다', () => {
    const 글 = JSON.stringify({
      config: { workers: 1, metadata: { slowApi: true } },
      stats: { startTime: 시작 },
      suites: [
        {
          file: 'mkt/A.spec.ts',
          specs: [
            { tests: [{ projectName: 'desktop', status: 'expected', results: [{ duration: 2000 }] }] },
            { tests: [{ projectName: 'desktop', status: 'unexpected', results: [{ duration: 4000, error: { message: '\u001b[31m\n기대: 15,000원\u001b[39m\n받음: 0원' } }] }] },
          ],
        },
      ],
    });
    const 판 = 판들읽기([끝(글)])?.판들.get('mkt/A.spec.ts\0desktop')?.[0];
    expect(판?.시간들).toEqual([2000, 4000]);
    expect(판?.오류).toBe('기대: 15,000원');
    expect(파일상태보기(판 === undefined ? [] : [판], 앞수정)).toMatchObject({ 있음: true, 새것: true, 셋: false });
  });
});

describe('판들읽기 — 옛 형태 케이스의 확인 문장 Fail 줄에 두 값', () => {
  const 절차첨부 = (절차: object) => ({ name: 'platform-step', body: Buffer.from(JSON.stringify(절차)).toString('base64') });
  const 글 = (첨부들: object[], 말 = 'Error: 검증 실패: "이미지 1개에 대체 텍스트를 추가하세요" 문구가 노출된다') =>
    JSON.stringify({
      config: { workers: 1, metadata: { slowApi: true } },
      stats: { startTime: 시작 },
      suites: [{ file: 'mda/A.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'unexpected', results: [{ duration: 1, error: { message: 말 }, attachments: 첨부들 }] }] }] }],
    });

  it('절차 첨부의 첫 Fail 확인에서 기대 · 화면 값을 붙인다. trace 경계 첨부와 Pass 확인은 건너뛴다', () => {
    const 첨부들 = [
      절차첨부({ seq: 1 }),
      절차첨부({ seq: 1, assertions: [{ statement: '[글쓰기] 화면이 노출된다', status: 'PASS', actual: true, expected: true }] }),
      절차첨부({ seq: 2, assertions: [{ statement: '"이미지 1개에 대체 텍스트를 추가하세요" 문구가 노출된다', status: 'FAIL', actual: '이미지 1개개에 대체 텍스트를 추가하세요', expected: '이미지 1개에 대체 텍스트를 추가하세요' }] }),
    ];
    expect(판들읽기([끝(글(첨부들))])?.판들.get('mda/A.spec.ts\0desktop')?.[0]?.오류).toBe(
      'Error: 검증 실패: "이미지 1개에 대체 텍스트를 추가하세요" 문구가 노출된다 (기대 "이미지 1개에 대체 텍스트를 추가하세요" · 화면 "이미지 1개개에 대체 텍스트를 추가하세요")',
    );
  });

  it('첨부가 없거나 확인 문장 Fail 이 아니면 오류 줄 그대로다', () => {
    expect(판들읽기([끝(글([]))])?.판들.get('mda/A.spec.ts\0desktop')?.[0]?.오류).toBe('Error: 검증 실패: "이미지 1개에 대체 텍스트를 추가하세요" 문구가 노출된다');
    const 첨부 = [절차첨부({ seq: 1, assertions: [{ statement: '시간 초과', status: 'FAIL', actual: 1, expected: 2 }] })];
    expect(판들읽기([끝(글(첨부, 'TimeoutError: locator.click: Timeout 5000ms exceeded.'))])?.판들.get('mda/A.spec.ts\0desktop')?.[0]?.오류).toBe('TimeoutError: locator.click: Timeout 5000ms exceeded.');
  });

  it('첫 Fail 확인과 그 단계 사진을 남긴다. 오류가 확인 문장이 아니면 확인은 빼고 사진만 남긴다 — 중단된 게임 미션이 끝에 적는 "확인 못 함" 을 이유로 잡지 않게', () => {
    const 확인 = { statement: '버튼이 보인다', status: 'FAIL', actual: false, expected: true };
    const 첨부들 = [절차첨부({ seq: 1, screenshotPath: '/a/1.png', assertions: [] }), 절차첨부({ seq: 2, status: 'FAIL', screenshotPath: '/a/2.png', assertions: [확인] })];
    const 재료 = (말: string) => 판들읽기([끝(글(첨부들, 말))])?.판들.get('mda/A.spec.ts\0desktop')?.[0]?.재료;
    expect(재료('Error: 검증 실패: 버튼이 보인다')).toEqual({ 확인, 사진: '/a/2.png' });
    expect(재료('Error: 미션이 120초 동안 나아가지 않았습니다')).toEqual({ 사진: '/a/2.png' });
  });
});

describe('살필케이스 — 이번 작성이 바꾼 케이스 · 부품에 닿는 케이스만 (PRD-F9-13)', () => {
  const 파일 = (경로: string, 때: number, ...가져옴: string[]) => ({ 경로, 때, 글: 가져옴.map((p) => `import { x } from '${p}';`).join('\n') });
  const 폴더 = [
    파일('mkt/MKT-FN-001.spec.ts', 1, './pages/signup.page.js'),
    파일('mkt/MKT-FN-002.spec.ts', 2, './pages/cart.page.js'),
    파일('mkt/MKT-UI-003.spec.ts', 3, './pages/home.page.js'),
    파일('mkt/pages/signup.page.ts', 10, '../components/header.component.js'),
    파일('mkt/pages/cart.page.ts', 4),
    파일('mkt/pages/home.page.ts', 5, '../components/header.component.js'),
    파일('mkt/components/header.component.ts', 6),
  ];

  it('바꾼 케이스 파일과 바꾼 Page Object 를 쓰는 케이스만 — 시각은 닿는 파일 가운데 가장 늦은 것', () => {
    expect(살필케이스(폴더, new Set(['mkt/MKT-FN-002.spec.ts', 'mkt/pages/signup.page.ts']))).toEqual({
      'mkt/MKT-FN-001.spec.ts': 10,
      'mkt/MKT-FN-002.spec.ts': 4,
    });
  });

  it('Page Object 를 거쳐 쓰는 Component 를 고쳤으면 그 Page Object 를 쓰는 케이스 전부', () => {
    expect(Object.keys(살필케이스(폴더, new Set(['mkt/components/header.component.ts'])))).toEqual(['mkt/MKT-FN-001.spec.ts', 'mkt/MKT-UI-003.spec.ts']);
  });

  it('Page Object 끼리 서로 가져다 써도(돌아도) 케이스마다 끝까지 따라간다 · 폴더 밖 바뀐 도우미도 잡는다', () => {
    const 돌기 = [
      파일('mkt/MKT-FN-001.spec.ts', 1, './pages/b.page.js'),
      파일('mkt/MKT-FN-002.spec.ts', 1, './pages/a.page.js'),
      파일('mkt/pages/a.page.ts', 1, './b.page.js'),
      파일('mkt/pages/b.page.ts', 1, './a.page.js', '../components/header.component.js'),
      파일('mkt/components/header.component.ts', 7),
      파일('mkt/MKT-FN-003.spec.ts', 1, '../shared/login.helper.js'),
    ];
    expect(살필케이스(돌기, new Set(['mkt/components/header.component.ts', 'shared/login.helper.ts']))).toEqual({
      'mkt/MKT-FN-001.spec.ts': 7,
      'mkt/MKT-FN-002.spec.ts': 7,
      'mkt/MKT-FN-003.spec.ts': 1,
    });
  });

  it('첫 작성은 다 바뀐 것이라 폴더 전체 · 아무것도 안 바꿨으면 빈 목록', () => {
    expect(Object.keys(살필케이스(폴더, new Set(폴더.map((f) => f.경로))))).toHaveLength(3);
    expect(살필케이스(폴더, new Set(['MKT.md']))).toEqual({});
  });
});
