// 작성 디바이스 넘기기 · AI 가 만든 계정 검사 — 디바이스 글 · 계정 읽기 · 붙이기 · 등록할 줄 · 비밀번호 가리기 · role-accounts 부르기 (도메인/작성 §3.6 "★ 멀티 디바이스" · §7 role-accounts)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 비밀번호들 } from './authoring-accounts.js';
import { 주디바이스 } from './authoring-phone-farm.js';
import { 등록할줄, 만든계정가리기, 만든계정등록, 만든계정붙이기, 만든계정읽기, 일반회원있나, 작성디바이스글 } from './authoring-role-accounts.js';

let 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들) rmSync(d, { recursive: true, force: true });
  폴더들 = [];
});
const 자료만들기 = (계정들?: unknown) => {
  const 자료 = mkdtempSync(join(tmpdir(), 'role-accounts-'));
  폴더들.push(자료);
  if (계정들 !== undefined) {
    mkdirSync(join(자료, 'out'));
    writeFileSync(join(자료, 'out', 'accounts-made.json'), JSON.stringify(계정들));
  }
  return 자료;
};
const 서버 = { 주소기지: 'http://admin.test', 토큰: 't' };
const 주소 = 'http://qa.app.test';
const 계정 = (role: string, loginId: string, baseUrl = 주소, loginPassword = 'pw-123456') => ({ baseUrl, role, loginId, loginPassword });
const 만든 = [{ loginId: 'ai1', password: 'pw-ai-111111' }, { loginId: 'ai2', password: 'pw-ai-222222' }];

describe('작성디바이스글 · 등록할줄 · 만든계정가리기', () => {
  it('params.devices 를 디바이스 번호만 쉼표 글로, 없으면 빈 글', () => {
    expect(작성디바이스글({ devices: ['R3CR10TCVCD', 3, 'bad/x', 'RF9R408GKRR'] })).toBe('R3CR10TCVCD,RF9R408GKRR');
    expect(작성디바이스글({ prdApply: true })).toBe('');
    expect(작성디바이스글(undefined)).toBe('');
  });

  it('앱은 계정 맨 앞 줄, 게임은 어드민 키 줄이 먼저다', () => {
    const 것 = { accounts: [{ env: 'qa' }, { env: 'stage' }], adminKey: { env: 'gm' } };
    expect(등록할줄(것, false)).toBe('qa');
    expect(등록할줄(것, true)).toBe('gm');
    expect(등록할줄({}, false)).toBeUndefined();
    expect(등록할줄({ ...것, target: { env: 'qa2' } }, true)).toBe('qa2');
    expect(등록할줄({ target: { env: 'qa2' } }, false)).toBe('qa2');
  });

  it('만든 계정 비밀번호도 가릴 목록에 든다', () => {
    expect(비밀번호들(만든계정가리기({ accounts: [] }, 만든))).toEqual(['pw-ai-111111', 'pw-ai-222222']);
    const 것 = { accounts: [] };
    expect(만든계정가리기(것, [])).toBe(것);
  });
});

describe('만든계정등록 — 끝내기 전에 role-accounts 로 등록하고 결과 요약 줄을 낸다', () => {
  it('만든 계정이 없으면 부르지 않는다', async () => {
    const 부르기 = vi.fn();
    expect(await 만든계정등록(서버, 7, 'qa', 자료만들기(), 부르기 as unknown as typeof fetch)).toEqual([]);
    expect(부르기).not.toHaveBeenCalled();
  });

  it('등록한 역할 · 아이디와 건너뛴 이유를 줄로 내고, 줄에 비밀번호를 싣지 않는다', async () => {
    const 부르기 = vi.fn(async (_주소: string, _설정?: RequestInit) => new Response(JSON.stringify({ added: [{ role: '일반 회원 2', loginId: 'ai1' }], skipped: [{ loginId: 'ai2', reason: 'LIMIT' }] }), { status: 200 }));
    const 줄들 = await 만든계정등록(서버, 7, 'qa', 자료만들기(만든), 부르기 as unknown as typeof fetch);
    expect(줄들).toEqual(['AI 가 만든 계정을 "qa" 줄의 역할 계정으로 등록했다 — 일반 회원 2(ai1)', '등록하지 않은 AI 계정 1개 — ai2(역할 20개 상한)']);
    expect(부르기.mock.calls[0]![0]).toBe('http://admin.test/api/authoring/requests/7/role-accounts');
    expect(JSON.parse(String(부르기.mock.calls[0]![1]!.body))).toEqual({ env: 'qa', accounts: [{ loginId: 'ai1', password: 'pw-ai-111111' }, { loginId: 'ai2', password: 'pw-ai-222222' }] });
    expect(줄들.join('\n')).not.toMatch(/pw-ai/);
  });

  it('서버가 거절했거나 줄을 모르거나 못 닿으면 경고 줄 하나 — 던지지 않는다', async () => {
    const 거절 = vi.fn(async () => new Response('{"error":"BAD_ENV"}', { status: 400 }));
    expect(await 만든계정등록(서버, 7, 'prod', 자료만들기(만든), 거절 as unknown as typeof fetch)).toEqual(['⚠️ AI 가 만든 계정 2개를 역할 계정으로 등록하지 못했다 — 서버 400 BAD_ENV']);
    expect(await 만든계정등록(서버, 7, undefined, 자료만들기(만든))).toEqual(['⚠️ AI 가 만든 계정 2개를 역할 계정으로 등록하지 못했다 — 나눠 돈 대상 서버 줄을 모른다']);
    const 끊김 = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    expect(await 만든계정등록(서버, 7, 'qa', 자료만들기(만든), 끊김 as unknown as typeof fetch)).toEqual(['⚠️ AI 가 만든 계정 2개를 역할 계정으로 등록하지 못했다 — TypeError']);
  });
});

describe('주디바이스 — AI 가 한 대로 쥘 디바이스는 맨 처음 고른 주 디바이스 (작성 §3.6 "주 디바이스와 서브 디바이스")', () => {
  // 부를 때마다 빈 목록을 차례로 돌려준다. 마지막 것은 계속 쓴다. null 은 목록을 못 읽음
  const 팜 = (...빈것들: (string[] | null)[]) => {
    let i = 0;
    return {
      부르기: (async () => {
        const 빈것 = 빈것들[Math.min(i++, 빈것들.length - 1)]!;
        return 빈것 === null ? new Response('', { status: 500 }) : new Response(JSON.stringify({ value: { devices: 빈것.map((serial) => ({ serial, state: 'IDLE' })) } }), { status: 200 });
      }) as unknown as typeof fetch,
      주소: 'http://farm.test',
    };
  };
  const 시계 = () => {
    const c = { t: 0, 쉰: 0 };
    return { c, 지금: () => c.t, 쉬기: async (ms: number) => void ((c.t += ms), c.쉰++) };
  };

  it('안 골랐으면 null, 주가 비어 있거나 한 대만 골랐으면 기다리지 않고 주 — 앞쪽 서브가 비어 있어도 주다', async () => {
    expect(await 주디바이스(팜(['A']), [], undefined)).toBeNull();
    const s = 시계();
    expect(await 주디바이스(팜(['B', 'A']), ['A', 'B'], undefined, s)).toEqual({ 폰: 'A', 전환: false });
    expect(s.c.쉰).toBe(0);
    expect(await 주디바이스(팜(['B']), ['A'], undefined, s)).toEqual({ 폰: 'A', 전환: false });
    expect(s.c.쉰).toBe(0);
  });

  it('주가 바쁘다가 10분 안에 비면 주 — 서브로 전환하지 않는다', async () => {
    const s = 시계();
    expect(await 주디바이스(팜(['B'], ['B'], ['A', 'B']), ['A', 'B'], undefined, s)).toEqual({ 폰: 'A', 전환: false });
    expect(s.c.쉰).toBe(2);
  });

  it('주가 10분 내내 바쁘면 고른 차례의 다음 빈 서브로 전환한다', async () => {
    const s = 시계();
    expect(await 주디바이스(팜(['C', 'B']), ['A', 'B', 'C'], undefined, s)).toEqual({ 폰: 'B', 전환: true });
    expect(s.c.t).toBeGreaterThanOrEqual(10 * 60_000);
  });

  it('빈 서브도 없거나 처음부터 목록을 못 읽거나 중단했으면 주 — 고른 것 밖은 잡지 않는다', async () => {
    expect(await 주디바이스(팜([]), ['A', 'B'], undefined, 시계())).toEqual({ 폰: 'A', 전환: false });
    expect(await 주디바이스(팜(null), ['A', 'B'], undefined, 시계())).toEqual({ 폰: 'A', 전환: false });
    // 기다리는 도중 한 번 못 읽은 것(VISION 재시작)은 계속 기다린다
    expect(await 주디바이스(팜(['B'], null, ['B']), ['A', 'B'], undefined, 시계())).toEqual({ 폰: 'B', 전환: true });
    const s = 시계();
    expect(await 주디바이스(팜(['B']), ['A', 'B'], undefined, { ...s, 그만: () => true })).toEqual({ 폰: 'A', 전환: false });
    expect(s.c.쉰).toBe(0);
  });
});

describe('만든계정읽기 · 만든계정붙이기 — AI 가 만든 계정도 일반 회원 N 처럼 나눠 쓴다', () => {
  it('자료 폴더 out/accounts-made.json 에서 아이디 · 비밀번호가 다 찬 줄만 읽고, 파일이 없거나 깨졌으면 빈 목록', () => {
    const 자료 = 자료만들기();
    expect(만든계정읽기(자료)).toEqual([]);
    mkdirSync(join(자료, 'out'));
    writeFileSync(join(자료, 'out', 'accounts-made.json'), JSON.stringify([{ loginId: 'ai1', password: 'pw-ai-111' }, { loginId: '', password: 'x' }, { loginId: 'ai2' }]));
    expect(만든계정읽기(자료)).toEqual([{ loginId: 'ai1', password: 'pw-ai-111' }]);
    writeFileSync(join(자료, 'out', 'accounts-made.json'), '깨짐');
    expect(만든계정읽기(자료)).toEqual([]);
    expect(만든계정읽기(undefined)).toEqual([]);
  });

  it('그 앱 줄에서 비어 있는 번호부터 일반 회원 N 으로 붙이고, 이미 있는 아이디는 건너뛴다', () => {
    const 글 = JSON.stringify([계정('일반 회원', 'qa_user1'), 계정('일반 회원 2', 'qa_par2'), 계정('일반 회원 2', 'web2', 'http://web.test')]);
    const 붙인 = JSON.parse(만든계정붙이기(글, 주소, [{ loginId: 'qa_par2', password: 'p' }, { loginId: 'ai1', password: 'pw-ai-111' }, { loginId: 'ai2', password: 'pw-ai-222' }])!) as { role: string; loginId: string; loginPassword: string; baseUrl: string }[];
    expect(붙인.slice(3)).toEqual([
      { baseUrl: 주소, role: '일반 회원 3', loginId: 'ai1', loginPassword: 'pw-ai-111' },
      { baseUrl: 주소, role: '일반 회원 4', loginId: 'ai2', loginPassword: 'pw-ai-222' },
    ]);
    expect(만든계정붙이기(글, 주소, [])).toBe(글);
    expect(만든계정붙이기('깨짐', 주소, [{ loginId: 'ai1', password: 'p' }])).toBe('깨짐');
  });

  it('일반회원있나 — 그 앱 줄에 원래 일반 회원 아이디가 있어야 계정에 묶는다', () => {
    expect(일반회원있나(JSON.stringify([계정('일반 회원', 'qa_user1')]), `${주소}/api`)).toBe(true);
    expect(일반회원있나(JSON.stringify([계정('일반 회원', 'qa_user1', 'http://other.test')]), 주소)).toBe(false);
    expect(일반회원있나(undefined, 주소)).toBe(false);
  });
});
