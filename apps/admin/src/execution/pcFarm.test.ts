// 윈도우 PC 잡기 · 깔기 · 놓기 — 빈 PC 가 없으면 기다리기 · 기다리지 않는 시험 · 깔기 실패에도 놓기 (도메인/게임 §3.10 「실행 하나의 흐름」)

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PC로, PC기다리는실행있나, PC기다림_ms } from './pcFarm.js';

const 팜 = 'http://farm.test';

function 가짜팜(잡기답: ({ status: number; body: unknown } | Error)[], 깔기: { status: number; body: unknown } = { status: 200, body: { value: { installed: true, game: 'BossRoom' } } }) {
  const 호출: { method: string; path: string; body?: string; type?: string }[] = [];
  const 부르기 = (async (url: string, init?: RequestInit) => {
    const path = url.slice(팜.length);
    const method = init?.method ?? 'GET';
    호출.push({ method, path, ...(typeof init?.body === 'string' && { body: init.body }), type: (init?.headers as Record<string, string> | undefined)?.['content-type'] });
    const 답 = path === '/api/devices/acquire' ? 잡기답.shift()! : path.endsWith('/install') ? 깔기 : { status: 200, body: { value: {} } };
    if (답 instanceof Error) throw 답;
    return new Response(JSON.stringify(답.body), { status: 답.status });
  }) as typeof fetch;
  return { 호출, 부르기 };
}

const 잡음 = { status: 200, body: { value: { held: { serial: 'pc-pc1', screen: 'https://vision.test/s/pc-pc1' } } } };
const 없음 = { status: 409, body: { value: { refused: '맞는 폰 1대 모두 잡힘(kim)' } } };

describe('PC로', () => {
  let 폴더: string;
  let zip: string;
  beforeAll(async () => {
    폴더 = await mkdtemp(join(tmpdir(), 'pcfarm-'));
    zip = join(폴더, '9.zip');
    await writeFile(zip, 'zip 바이트');
  });
  afterAll(async () => {
    await rm(폴더, { recursive: true, force: true });
  });

  it('platform=windows 로 잡고 zip 을 깐 뒤 게임 이름을 일에 넘기고 놓는다', async () => {
    const { 호출, 부르기 } = 가짜팜([잡음]);
    const 결과 = await PC로(팜, zip, { 기다림ms: 0, 멈췄나: () => false, 토큰: async () => undefined, 부르기 }, async (pc) => pc, () => null);
    expect(결과).toEqual({ serial: 'pc-pc1', 번호표: expect.any(String), 게임: 'BossRoom', 화면: 'https://vision.test/s/pc-pc1' });
    expect(호출.map((h) => `${h.method} ${h.path}`)).toEqual(['POST /api/devices/acquire', 'POST /api/devices/pc-pc1/install', 'DELETE /api/devices/pc-pc1/hold']);
    const 번호표 = (JSON.parse(호출[0]!.body!) as { ticket: string }).ticket;
    expect(JSON.parse(호출[0]!.body!)).toEqual({ minutes: 120, filter: 'platform=windows', ticket: 번호표 });
    // 일에 넘긴 번호표와 반납의 번호표가 사용 시작 것과 같다. 같은 계정의 다른 일이 쓰는 PC 는 반납하지 않는다 (러너 §5.2 "번호표")
    expect((결과 as { 번호표: string }).번호표).toBe(번호표);
    expect(JSON.parse(호출[2]!.body!)).toEqual({ ticket: 번호표 });
    expect(호출[1]!.type).toBe('application/zip');
  });

  it('조건 할당의 답을 못 받으면 같은 번호표로 한 번 더 보내 받은 PC 를 반납하고 닿지 못했다로 끝난다 (LEFT-F1-47)', async () => {
    const { 호출, 부르기 } = 가짜팜([new Error('The operation was aborted due to timeout'), 잡음]);
    const 결과 = await PC로(팜, zip, { 기다림ms: 0, 멈췄나: () => false, 토큰: async () => undefined, 부르기 }, async () => '돌았다', (까닭) => 까닭);
    expect(결과).toBe('Device VISION 에 닿지 못했습니다: The operation was aborted due to timeout');
    expect(호출.map((h) => `${h.method} ${h.path}`)).toEqual(['POST /api/devices/acquire', 'POST /api/devices/acquire', 'DELETE /api/devices/pc-pc1/hold']);
    expect(new Set(호출.map((h) => (JSON.parse(h.body!) as { ticket: string }).ticket)).size).toBe(1);
  });

  it('표시를 넘기면 조건 잡기 본문에 요청한 사람 · 용도를 싣는다 (러너 §5.2 "요청한 사람 · 용도")', async () => {
    const { 호출, 부르기 } = 가짜팜([잡음]);
    await PC로(팜, zip, { 기다림ms: 0, 멈췄나: () => false, 토큰: async () => undefined, 표시: { requestedBy: '김QA', purpose: 'run' }, 부르기 }, async () => null, () => null);
    expect(JSON.parse(호출[0]!.body!)).toEqual({ minutes: 120, filter: 'platform=windows', ticket: expect.any(String), requestedBy: '김QA', purpose: 'run' });
  });

  it('정식 실행은 빈 PC 가 없으면 1분마다 다시 잡는다', async () => {
    const { 호출, 부르기 } = 가짜팜([없음, 없음, 잡음]);
    const 쉼: [number, boolean][] = [];
    const 결과 = await PC로(팜, zip, { 기다림ms: PC기다림_ms, 멈췄나: () => false, 토큰: async () => undefined, 부르기, 쉬기: async (ms) => void 쉼.push([ms, PC기다리는실행있나()]) }, async () => (PC기다리는실행있나() ? '기다림' : '돌았다'), (까닭) => 까닭);
    expect(결과).toBe('돌았다');
    // 기다리는 동안만 「기다리는 실행이 있다」 — 게임을 배우는 작성이 보고 비켜 준다
    expect(쉼).toEqual([[60_000, true], [60_000, true]]);
    expect(PC기다리는실행있나()).toBe(false);
    expect(호출.filter((h) => h.path === '/api/devices/acquire')).toHaveLength(3);
  });

  it('테스트 실행은 기다리지 않고 까닭으로 닫는다 · 409 밖의 거절은 다시 잡지 않는다', async () => {
    const 바로 = 가짜팜([없음]);
    expect(await PC로(팜, zip, { 기다림ms: 0, 멈췄나: () => false, 토큰: async () => undefined, 부르기: 바로.부르기 }, async () => '돌았다', (까닭) => 까닭)).toBe('빈 Windows PC 가 없습니다 — 맞는 폰 1대 모두 잡힘(kim)');

    const 권한 = 가짜팜([{ status: 401, body: { value: { refused: '토큰' } } }]);
    const 결과 = await PC로(팜, zip, { 기다림ms: PC기다림_ms, 멈췄나: () => false, 토큰: async () => undefined, 부르기: 권한.부르기, 쉬기: async () => undefined }, async () => '돌았다', (까닭) => 까닭);
    expect(결과).toBe('Device VISION 이 Windows PC 를 할당하지 않았습니다: 토큰');
    expect(권한.호출).toHaveLength(1);
  });

  it('기다리는 사이 멈추면 그만둔다', async () => {
    let 멈춤 = false;
    const { 부르기 } = 가짜팜([없음, 잡음]);
    const 결과 = await PC로(팜, zip, { 기다림ms: PC기다림_ms, 멈췄나: () => 멈춤, 토큰: async () => undefined, 부르기, 쉬기: async () => void (멈춤 = true) }, async () => '돌았다', (까닭) => 까닭);
    expect(결과).toBe('중단된 실행이라 Windows PC 를 할당하지 않았습니다');
  });

  it('깔기에 실패해도 PC 를 놓고 까닭을 넘긴다', async () => {
    const { 호출, 부르기 } = 가짜팜([잡음], { status: 422, body: { value: { error: 'unknown error', message: 'zip 안에 exe 가 없습니다' } } });
    const 결과 = await PC로(팜, zip, { 기다림ms: 0, 멈췄나: () => false, 토큰: async () => 'pat_x', 부르기 }, async () => '돌았다', (까닭) => 까닭);
    expect(결과).toBe('Device VISION 이 Windows 빌드를 설치하지 못했습니다: zip 안에 exe 가 없습니다');
    expect(호출.at(-1)).toMatchObject({ method: 'DELETE', path: '/api/devices/pc-pc1/hold' });
  });
});
