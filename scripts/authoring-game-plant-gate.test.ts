// 학습 세션에서 놓기가 있는 맵 장면은 심기 지도를 만든 뒤에만 조작 도우미가 플레이를 여는 검사 (도메인/게임 §3.10 "조작 도우미")
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Command, Link } from 'control-cli';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { 게임자료환경 } from './authoring-check-game.js';
import { 심기지도파일, 훑기파일 } from './authoring-game-nav-file.js';
import { 실행 } from './authoring-game-play.js';
import { 실행 as 지켜보기 } from './authoring-game-watch.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

const 곳줄 = (열쇠: string, data: unknown): string => `- ${열쇠} · 맵 · 배움 ${JSON.stringify({ env: {}, data, text: '맵', build: '1', belief: 'SEEN' })}`;
const 놓기있음 = { 값: { 뜻: '바닥에 심는다' }, 주소: '/Ground', 본때: '20261202010000000-들어가기' };
const 맵 = (놓기: unknown) => ({ 걷기: { 없음: 'x' }, 막힘: { 없음: 'x' }, 놓기, 적: { 없음: 'x' }, 지킬것: { 없음: 'x' }, 자원: { 없음: 'x' }, 출구: { 없음: 'x' } });
const 훑음 = (곳: string) => ({ 곳, 칸크기: 1, 열림: [[0, 0]], 막힘: [], 끊김: false, 못심음: [], 캐릭터: '/Hero', 때: '2026-12-02T01:00:00.000Z' });
const 심기지도 = (곳: string, 끊김 = false) => ({ 곳, 칸크기: 1, 간격: 2, 미리보기: 'Preview(Clone)', 선택자: '/Pool/Preview', 판정: 'Preview.IsFree', 칸들: [[0, 0, true]], 끊김, 때: '2026-12-02T02:00:00.000Z' });

function 준비(): { t: string; d: string } {
  const t = mkdtempSync(join(tmpdir(), 'plant-gate-'));
  자리들.push(t);
  mkdirSync(join(t, 'tests', 'g', 'helpers'), { recursive: true });
  mkdirSync(join(t, '.control-cli'));
  writeFileSync(join(t, '.control-cli', 'held'), 'pc-pc1\n');
  writeFileSync(join(t, 'tests', 'g', 'helpers', 'play.helper.ts'), 'export async function 심기(game) { await game.keyDown("X"); await game.keyUp("X"); return 1; }');
  const d = join(t, 'data');
  mkdirSync(join(d, 'game-nav'), { recursive: true });
  writeFileSync(join(d, 'game-learning.now'), '1');
  // 다른 곳은 훑기 · 심기 지도를 다 만들었다 — 이 게임은 물을 길이 있고, 캐릭터 · 미리보기 주소를 안다
  writeFileSync(훑기파일(d, 'stage:SceneY'), JSON.stringify(훑음('stage:SceneY')));
  writeFileSync(심기지도파일(d, 'stage:SceneY'), JSON.stringify(심기지도('stage:SceneY')));
  return { t, d };
}

const 지도쓰기 = (d: string, x: Record<string, unknown> = {}, 더: string[] = []): void =>
  writeFileSync(join(d, 'game-map.txt'), ['## 진행 (STAGE) — 2개', 곳줄('stage:SceneX', { 장면: 'SceneX', 상태: '가봄', 맵: 맵(놓기있음), ...x }), 곳줄('stage:Menu', { 장면: 'Menu', 상태: '가봄', 맵: 맵({ 없음: '메뉴라 놓을 자리가 없다' }) }), ...더].join('\n'));

function 가짜(장면: string): { 길: Link; 명령: string[] } {
  const 명령: string[] = [];
  const 길 = (async (c: Command) => {
    const x = c as unknown as Record<string, unknown>;
    명령.push(String(x.cmd));
    if (x.cmd === 'scenes') return { ok: true, active: 장면, loaded: [], loads: 0, unloads: 0 };
    if (x.cmd === 'timescale-get') return { ok: true, timeScale: 1 };
    return { ok: true };
  }) as unknown as Link;
  return { 길, 명령 };
}

const 부르기 = (t: string, d: string, 길: Link): Promise<number> => 실행(['g', 'play', '심기', '[]', '--shots', '0'], t, { [게임자료환경]: d }, 길);
const 찍은글 = (s: { mock: { calls: unknown[][] } }): string => s.mock.calls.map((c) => String(c[0])).join('\n');

describe('심기 지도가 없는 맵에서 플레이 막기', () => {
  it('놓기가 있는 맵 장면에서 그 곳 심기 지도가 없으면 함수를 안 부르고, 맵 훑기 · 심기 지도 명령을 아는 인자로 찍는다', async () => {
    const { t, d } = 준비();
    지도쓰기(d);
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const g = 가짜('SceneX');
    expect(await 부르기(t, d, g.길)).toBe(2);
    expect(g.명령).not.toContain('key-down');
    const 글 = 찍은글(오류);
    expect(글).toContain('stage:SceneX');
    expect(글).toContain(`npx tsx scripts/authoring-game-nav.ts ${d} "stage:SceneX" "/Hero"`);
    expect(글).toContain(`npx tsx scripts/authoring-game-plant-ask.ts ${d} --맵 "stage:SceneX" "/Pool/Preview" Preview.IsFree`);
    expect(글).toContain('심기지도못만듦');
  });

  it('놓기 없음인 장면 · 학습 세션이 아닐 때 · 심기 지도를 다 만든 곳은 열고, 끊긴 심기 지도는 막는다', async () => {
    const { t, d } = 준비();
    지도쓰기(d);
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 부르기(t, d, 가짜('Menu').길)).toBe(0);
    rmSync(join(d, 'game-learning.now'));
    expect(await 부르기(t, d, 가짜('SceneX').길)).toBe(0);
    writeFileSync(join(d, 'game-learning.now'), '1');
    writeFileSync(훑기파일(d, 'stage:SceneX'), JSON.stringify(훑음('stage:SceneX')));
    writeFileSync(심기지도파일(d, 'stage:SceneX'), JSON.stringify(심기지도('stage:SceneX', true)));
    expect(await 부르기(t, d, 가짜('SceneX').길)).toBe(2);
    expect(찍은글(오류)).toContain('심기 지도가 끊겼다');
    writeFileSync(심기지도파일(d, 'stage:SceneX'), JSON.stringify(심기지도('stage:SceneX')));
    오류.mockClear();
    expect(await 부르기(t, d, 가짜('SceneX').길)).toBe(0);
    expect(찍은글(오류)).toContain(`npx tsx scripts/authoring-game-plant-spot.ts ${d} "stage:SceneX" <가로,세로>`);
  });

  it('STAGE 줄에 심기지도못만듦 이유를 적으면 열고 판 기록에 그 이유를 남긴다 — 빈 이유는 안 받는다', async () => {
    const { t, d } = 준비();
    지도쓰기(d, { 심기지도못만듦: ' ' });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 부르기(t, d, 가짜('SceneX').길)).toBe(2);
    지도쓰기(d, { 심기지도못만듦: '스크립트로 진행하는 장면이라 맵 훑기가 캐릭터를 못 세운다' });
    expect(await 부르기(t, d, 가짜('SceneX').길)).toBe(0);
    const 기록 = readdirSync(join(d, 'game-play')).find((x) => x.endsWith('.json'))!;
    expect(JSON.parse(readFileSync(join(d, 'game-play', 기록), 'utf8')).심기지도못만듦).toEqual([{ 곳: 'stage:SceneX', 이유: '스크립트로 진행하는 장면이라 맵 훑기가 캐릭터를 못 세운다' }]);
  });
  it('맵 훑기를 한 곳이 하나도 없는 게임의 첫 맵도 막는다 — 앞서 쓴 인자가 없으면 자리 표시로 찍는다', async () => {
    const { t, d } = 준비();
    rmSync(join(d, 'game-nav'), { recursive: true });
    지도쓰기(d);
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 부르기(t, d, 가짜('SceneX').길)).toBe(2);
    expect(찍은글(오류)).toContain('맵 훑기와 심기 지도가 없다');
    expect(찍은글(오류)).toContain('"stage:SceneX" <캐릭터 주소>');
    expect(찍은글(오류)).toContain('<미리보기 선택자> <컴포넌트.칸>');
  });

  it('한 장면을 여러 곳이 쓰면 한 곳이라도 심기 지도가 다 됐으면 열고, 계획의 곳이 있으면 그 곳만 본다', async () => {
    const { t, d } = 준비();
    지도쓰기(d, {}, [곳줄('stage:SceneY', { 장면: 'SceneX', 상태: '가봄', 맵: 맵(놓기있음) })]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 부르기(t, d, 가짜('SceneX').길)).toBe(0);
    const { 심기지도검사 } = await import('./authoring-game-plant-gate.js');
    expect(심기지도검사(d, 'SceneX', 'stage:SceneX').막음).toContain('stage:SceneX: 심기 지도가 없다');
    expect(심기지도검사(d, 'SceneX', 'stage:SceneY').막음).toBeNull();
  });

  it('지켜보기 --do 도 같은 장면 검사로 막는다 — 지켜보기만 하면 안 막는다', async () => {
    const { t, d } = 준비();
    지도쓰기(d);
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const g = 가짜('SceneX');
    expect(await 지켜보기(['--shots', '0', '--do', 'g', 'play', '심기', '[]'], t, { [게임자료환경]: d }, g.길)).toBe(2);
    expect(g.명령).not.toContain('key-down');
    expect(찍은글(오류)).toContain('stage:SceneX');
    expect(await 지켜보기(['--sec', '1', '--shots', '0'], t, { [게임자료환경]: d }, 가짜('SceneX').길)).toBe(0);
  });
});
