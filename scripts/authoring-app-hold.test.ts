// 앱 작성이 잡은 폰을 늘려 쥐는 것과 늘린 폰을 끝에 놓는 것의 테스트
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 살아있는기록, 잡기한번늘리기, 잡은기록들 } from './authoring-app-hold.js';
import { 잡은폰놓기 } from './authoring-app-screen.js';

let 트리: string;
beforeEach(() => {
  트리 = mkdtempSync(join(tmpdir(), 'app-hold-'));
  mkdirSync(join(트리, '.appium-cli'));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  rmSync(트리, { recursive: true, force: true });
  vi.restoreAllMocks();
});

const 팜 = 'http://farm:4000';
const 탐색 = { url: `${팜}/wd/hub`, app: 'https://x/app.apk' };
const 기록 = (이름: string, 글: string) => writeFileSync(join(트리, '.appium-cli', 이름), 글);
const 답 = (status: number) => vi.fn(async (_주소: string, _설정?: RequestInit) => new Response(null, { status }));
const 시각 = (이름: string) => statSync(join(트리, '.appium-cli', 이름)).mtimeMs;
const 묵히기 = (이름: string, 분: number) => {
  const 때 = new Date(Date.now() - 분 * 60_000);
  utimesSync(join(트리, '.appium-cli', 이름), 때, 때);
};

describe('잡기한번늘리기', () => {
  it('AI 가 잡은 폰만 팜 hold/extend 를 토큰으로 부르고, 받으면 기록 시각을 연장한 때로 다시 찍는다 — 폰 돌려 보기가 남긴 폰은 안 늘린다', async () => {
    기록('held', 'R58N\n');
    기록('held-PX7', 'PX7');
    묵히기('held', 20);
    const 부름 = 답(200);
    const 지금 = Date.now();
    await 잡기한번늘리기(트리, 팜, 'pat_1', 7, 부름 as unknown as typeof fetch, 지금);
    expect(부름.mock.calls.map((c) => [c[0], (c[1] as RequestInit).method, (c[1] as RequestInit).headers])).toEqual([
      [`${팜}/api/devices/R58N/hold/extend`, 'POST', { authorization: 'Bearer pat_1' }],
    ]);
    expect(Math.abs(시각('held') - 지금)).toBeLessThan(1_000);
  });

  it('게임 학습은 control-cli 기록의 PC 를 늘린다 — 앱 기록은 안 본다', async () => {
    기록('held', 'R58N');
    mkdirSync(join(트리, '.control-cli'));
    writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
    const 부름 = 답(200);
    await 잡기한번늘리기(트리, 팜, undefined, 7, 부름 as unknown as typeof fetch, 1_000, '.control-cli');
    expect(부름.mock.calls.map((c) => c[0])).toEqual([`${팜}/api/devices/pc-pc1/hold/extend`]);
  });

  it('409(아직 10분 넘게 남음)는 늘린 것으로 안 치고 조용히 넘긴다 · 폰 번호 형태가 아니면 안 부른다', async () => {
    기록('held', 'R58N');
    기록('held-x', '../../etc');
    묵히기('held', 5);
    const 앞시각 = 시각('held');
    const 부름 = 답(409);
    await 잡기한번늘리기(트리, 팜, undefined, 7, 부름 as unknown as typeof fetch);
    expect(부름).toHaveBeenCalledTimes(1);
    expect(시각('held')).toBe(앞시각);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('연장하면 기록 시각을 VISION 할당 끝의 30분 전으로 맞춘다 — 다음 연장이 정확히 30분 뒤에 와도 기록을 지우지 않는다', async () => {
    기록('held', 'R58N');
    const E = Date.now();
    const 남음 = (분: number) => vi.fn(async (_주소: string, _설정?: RequestInit) => Response.json({ value: { held: { until: 7_000 + 분 * 60_000, now: 7_000 } } }));
    await 잡기한번늘리기(트리, 팜, undefined, 7, 남음(38) as unknown as typeof fetch, E);
    expect(Math.abs(시각('held') - (E + 8 * 60_000))).toBeLessThan(1_000);
    const 다음 = 남음(38);
    await 잡기한번늘리기(트리, 팜, undefined, 7, 다음 as unknown as typeof fetch, E + 30 * 60_000 + 5);
    expect(다음).toHaveBeenCalledTimes(1);
    expect(existsSync(join(트리, '.appium-cli', 'held'))).toBe(true);
  });

  it('기록 시각이 30분을 넘었으면 VISION 이 이미 푼 할당이다 — 연장하지 않고 기록을 삭제한다(그 사이 다른 일이 할당했을 수 있다)', async () => {
    기록('held', 'R58N');
    묵히기('held', 31);
    const 부름 = 답(200);
    await 잡기한번늘리기(트리, 팜, undefined, 7, 부름 as unknown as typeof fetch);
    expect(부름).not.toHaveBeenCalled();
    expect(existsSync(join(트리, '.appium-cli', 'held'))).toBe(false);
  });
});

describe('살아있는기록 — 이어 걸기 · 연장 · 실행 확인 명령이 같이 보는 30분 기준', () => {
  it('기록 시각이 30분 안이면 디바이스 번호, 넘었으면 기록을 삭제하고 null · 형태가 아니면 null', () => {
    기록('held', 'R58N\n');
    묵히기('held', 29);
    expect(살아있는기록(join(트리, '.appium-cli', 'held'))).toBe('R58N');
    묵히기('held', 31);
    expect(살아있는기록(join(트리, '.appium-cli', 'held'))).toBeNull();
    expect(existsSync(join(트리, '.appium-cli', 'held'))).toBe(false);
    expect(살아있는기록(join(트리, '.appium-cli', 'held'))).toBeNull();
    기록('held', 'a b; rm -rf');
    expect(살아있는기록(join(트리, '.appium-cli', 'held'))).toBeNull();
  });
});

describe('잡은폰놓기 — 늘린 잡기', () => {
  it('할당한 지 30분이 넘어도 마지막으로 연장한 때부터 30분 안이면 놓는다 — 연장이 기록 시각을 다시 찍는다', async () => {
    기록('held', 'R58N');
    const 지금 = Date.now();
    묵히기('held', 25);
    await 잡기한번늘리기(트리, 팜, undefined, 7, 답(200) as unknown as typeof fetch, 지금 - 10 * 60_000);
    const 놓기 = 답(200);
    await 잡은폰놓기(트리, { 글: 'x', 탐색 }, 7, 놓기 as unknown as typeof fetch, 지금 + 15 * 60_000, '/자료/d');
    expect(놓기.mock.calls.map((c) => [c[0], (c[1] as RequestInit).method])).toEqual([[`${팜}/api/devices/R58N/hold`, 'DELETE']]);
    expect(existsSync(join(트리, '.appium-cli', 'held'))).toBe(false);
  });

  it('늘린 적 없는 30분 넘은 기록은 놓지 않고 지운다(팜이 이미 풀었다)', async () => {
    기록('held', 'R58N');
    const 옛날 = new Date(Date.now() - 31 * 60_000);
    utimesSync(join(트리, '.appium-cli', 'held'), 옛날, 옛날);
    const 놓기 = 답(200);
    await 잡은폰놓기(트리, { 글: 'x', 탐색 }, 7, 놓기 as unknown as typeof fetch, Date.now(), '/자료/e');
    expect(놓기).not.toHaveBeenCalled();
    expect(existsSync(join(트리, '.appium-cli', 'held'))).toBe(false);
  });
});

describe('번호표: 할당할 때 실은 값을 연장 · 반납에 싣는다 (러너 §5.2 "번호표")', () => {
  it('CLI 가 쓴 ticket 이 있으면 연장 본문에 싣고, 없으면(옛 CLI 의 할당) 본문 없이 부른다', async () => {
    기록('held', 'R58N');
    기록('ticket', '6b0f2c3e-aaaa-4bbb-8ccc-1234567890ab\n');
    const 부름 = 답(200);
    await 잡기한번늘리기(트리, 팜, 'pat_1', 7, 부름 as unknown as typeof fetch);
    const 설정 = 부름.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(설정.body))).toEqual({ ticket: '6b0f2c3e-aaaa-4bbb-8ccc-1234567890ab' });
    expect(설정.headers).toEqual({ authorization: 'Bearer pat_1', 'content-type': 'application/json' });

    rmSync(join(트리, '.appium-cli', 'ticket'));
    await 잡기한번늘리기(트리, 팜, 'pat_1', 7, 부름 as unknown as typeof fetch);
    expect((부름.mock.calls[1]?.[1] as RequestInit).body).toBeUndefined();
  });

  it('작성 끝 반납은 기록마다 그 번호표를 싣고 번호표 파일도 삭제한다', async () => {
    기록('held', 'R58N');
    기록('ticket', 'ticket-ai');
    기록('held-PX7', 'PX7');
    기록('ticket-PX7', 'ticket-px7');
    const 부름 = 답(200);
    await 잡은폰놓기(트리, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);
    expect(부름.mock.calls.map((c) => [c[0], JSON.parse(String((c[1] as RequestInit).body))]).sort()).toEqual([
      [`${팜}/api/devices/PX7/hold`, { ticket: 'ticket-px7' }],
      [`${팜}/api/devices/R58N/hold`, { ticket: 'ticket-ai' }],
    ]);
    for (const f of ['held', 'ticket', 'held-PX7', 'ticket-PX7']) expect(existsSync(join(트리, '.appium-cli', f))).toBe(false);
  });

  it('control-cli 의 held-session(PC 녹화 id)은 디바이스 기록이 아니라 반납하지 않는다', async () => {
    mkdirSync(join(트리, '.control-cli'));
    writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1');
    writeFileSync(join(트리, '.control-cli', 'held-session'), 'rec-20261204-1');
    const 부름 = 답(200);
    await 잡은폰놓기(트리, { 글: 'x', 탐색, 게임: true }, 7, 부름 as unknown as typeof fetch);
    expect(부름.mock.calls.map((c) => c[0])).toEqual([`${팜}/api/devices/pc-pc1/hold`]);
    expect(잡은기록들(join(트리, '.control-cli'))).toEqual([]);
  });
});
