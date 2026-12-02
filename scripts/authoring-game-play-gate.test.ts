// 학습 세션에서 앞 플레이에 새로 나온 것을 지도에 적기 전에는 다음 플레이를 막는 검사 (도메인/게임 §3.10 「조작 도우미」)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 게임자료환경 } from './authoring-check-game.js';
import { 안적은새것 } from './authoring-game-play-gate.js';
import { 실행 } from './authoring-game-play.js';
import { 지도에있나 } from './authoring-game-play-spawns.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

describe('지도에 적기 전 다음 플레이 막기', () => {
  it('풀 종류는 담는 것이 처음 목록에도 있어 둘에 다 들어도 한 번만 알린다', () => {
    const d = mkdtempSync(join(tmpdir(), 'gate-'));
    자리들.push(d);
    mkdirSync(join(d, 'game-play'));
    const 나온 = { 간격ms: 5000, 처음: {}, 장면바뀜: [], 센때: [], 첫초: { Walker: 3 }, 화면것: [], 지도에없음: ['Walker'], 처음지도에없음: ['Pool', 'Walker'], 펼침: [], 안펼침: [] };
    writeFileSync(join(d, 'game-play', '20261202010000000-깨기.json'), JSON.stringify({ 함수: '깨기', 나온것: 나온 }));
    expect(안적은새것(d, false)).toMatchObject({ 이름들: ['Walker'], 처음: ['Pool'] });
  });

  it('학습 세션이면 앞 판에 새로 나온 것을 지도에 적기 전에는 다음 판을 안 돌린다 — 적으면 돌고, 학습 표시가 없으면(시험 · 케이스) 안 막는다', async () => {
    const t = mkdtempSync(join(tmpdir(), 'spawns-'));
    자리들.push(t);
    mkdirSync(join(t, 'tests', 'g', 'helpers'), { recursive: true });
    mkdirSync(join(t, '.control-cli'));
    writeFileSync(join(t, '.control-cli', 'held'), 'pc-pc1\n');
    writeFileSync(join(t, 'tests', 'g', 'helpers', 'play.helper.ts'), 'export async function 깨기() { return 1; }');
    const d = join(t, 'data');
    mkdirSync(join(d, 'game-play'), { recursive: true });
    const 나온 = { 간격ms: 5000, 처음: {}, 장면바뀜: [], 센때: [], 첫초: { Boss: 10, Slime: 12 }, 화면것: [], 지도에없음: ['Boss', 'Slime'], 펼침: [], 안펼침: [] };
    writeFileSync(join(d, 'game-play', '20261126010000000-깨기.json'), JSON.stringify({ 함수: '깨기', 나온것: 나온 }));
    writeFileSync(join(d, 'game-play', '20261126020000000-깨기.json'), JSON.stringify({ 함수: '깨기' }));
    writeFileSync(join(d, 'game-map.txt'), '- rule:x · Slime 은 느리다 · BossSpawner 가 있다');
    expect(안적은새것(d)).toBeNull();
    writeFileSync(join(d, 'game-learning.now'), '1');
    expect(안적은새것(d)).toEqual({ 기록: join(d, 'game-play', '20261126010000000-깨기'), 이름들: ['Boss'], 처음: [] });
    mkdirSync(join(d, 'game-props'));
    writeFileSync(join(d, 'game-props', 'Boss@Stage1.json'), JSON.stringify({ 종류: 'Boss@Stage1', 장면: 'Stage1', 읽은때: 'x', 출처: '실행 중', 칸: { 'Boss.Hp': 9 }, 목록칸: [] }));
    expect(안적은새것(d)).toBeNull();
    rmSync(join(d, 'game-props'), { recursive: true });
    // 놀이시작 앞 판(앞 작성에서 받아 온 판)은 이번 세션이 적을 것이 아니다
    writeFileSync(join(d, 'game-learn.json'), JSON.stringify({ 쓴ms: 0, 세션: 0, 끝: false, 열쇠: [], 놀이시작: '20261126015000000' }));
    expect(안적은새것(d)).toBeNull();
    rmSync(join(d, 'game-learn.json'));
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    let 명령 = 0;
    const 길 = (async () => (명령 += 1, { ok: true })) as never;
    expect(await 실행(['g', 'play', '깨기', '[]', '--shots', '0'], t, { [게임자료환경]: d }, 길)).toBe(2);
    expect(명령).toBe(0);
    expect(String(오류.mock.calls[0]?.[0])).toContain('새로 나온 Boss 이(가) 지도에 없다');
    writeFileSync(join(d, 'game-learned.json'), JSON.stringify({ elements: [{ kind: 'ASK', key: 'ask:boss', name: 'Boss 는 무엇에 약한가' }] }));
    expect(안적은새것(d)).toBeNull();
    expect([지도에있나('BossSpawner', 'Boss'), 지도에있나('보스 Boss 는', 'Boss'), 지도에있나('"name":"Boss"', 'Boss'), 지도에있나('a.b', 'a+b')]).toEqual([false, true, true, false]);
  });
});
