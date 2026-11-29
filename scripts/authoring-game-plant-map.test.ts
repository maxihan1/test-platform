// 빌드로 미리 만드는 못 심는 곳 — 막는 층만 · 식물 반지름만큼 넓히기 · 모양 모르는 충돌체 · 파일 남기기 · 시뮬 자리후보 빼기 · 충돌체 꺼내기 파이썬 자체 검사
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { 입력읽기 } from '@platform/kit/gameplay';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { 게임자리 } from './authoring-game.js';
import { 빌드막음파일, 빌드막음읽기 } from './authoring-game-nav-file.js';
import { 넓히기, 빌드막음만들기, 실행 } from './authoring-game-plant-map.js';
import { 못심는곳빼기 } from './authoring-game-sim-run.js';

const 지울곳: string[] = [];
afterEach(() => {
  for (const d of 지울곳.splice(0)) rmSync(d, { recursive: true, force: true });
  vi.restoreAllMocks();
});
const 새폴더 = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'plant-map-'));
  지울곳.push(d);
  return d;
};

// 열째 맵을 줄인 장면 — 막는 층(18)의 물 상자 · 길 띠, 안 보는 층(0)의 나무, 막는 층의 메시
const 장면표 = {
  BossRoom5_2: [
    { 이름: '/PlantBlocking_Completed/Water', 층: 18, 트리거: true, 종류: 'BoxCollider', 모양: { 중심: [30, 40], 반: [3, 1.25], 각: 0 }, 높이: [0.66, 4] },
    { 이름: '/PlantBlocking_Completed/Paths/PathBlock_L1_3', 층: 18, 트리거: true, 종류: 'BoxCollider', 모양: { 중심: [20, 30], 반: [0.85, 5], 각: 90 }, 높이: [2, 3] },
    { 이름: '/NavMesh Surface/Palm', 층: 0, 트리거: false, 종류: 'CapsuleCollider', 모양: { 중심: [25, 30], 반지름: 0.5 }, 높이: [0, 3] },
    { 이름: '/Rocks/Rock_1', 층: 18, 트리거: false, 종류: 'MeshCollider' },
  ],
};

describe('빌드로 미리 만드는 못 심는 곳', () => {
  it('막는 층의 충돌체만 식물 반지름만큼 넓혀 모으고, 모양을 모르는 막는 층 충돌체는 이름만 남긴다', () => {
    expect(넓히기({ 중심: [1, 2], 반: [3, 4], 각: 30 }, 1.4)).toEqual({ 중심: [1, 2], 반: [4.4, 5.4], 각: 30 });
    expect(넓히기({ 중심: [1, 2], 반지름: 0.5 }, 1)).toEqual({ 중심: [1, 2], 반지름: 1.5 });
    expect(넓히기({ 중심: [1] }, 1)).toBeNull();
    const r = 빌드막음만들기(장면표, 'BossRoom5_2', [12, 13, 18, 21, 25, 26, 31], 1.5);
    expect(r).toEqual({ 못심음: [{ 중심: [30, 40], 반: [4.5, 2.75], 각: 0 }, { 중심: [20, 30], 반: [2.35, 6.5], 각: 90 }], 모름: ['/Rocks/Rock_1'] });
    expect(빌드막음만들기(장면표, 'BossRoom5', [18], 1)).toMatchObject({ 틀림: expect.stringContaining('있는 장면: BossRoom5_2') });
  });

  it('명령은 자료 폴더의 장면 충돌체로 game-nav 에 남기고, 충돌체 파일이 없거나 인자가 틀리면 안 남긴다', () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const 자료 = 새폴더();
    const 인자 = [자료, 'stage:열째 맵', 'BossRoom5_2', '--층', '12,13,18', '--여유', '1.4'];
    expect(실행(인자)).toBe(1);
    writeFileSync(join(자료, 게임자리.장면충돌체), JSON.stringify(장면표));
    expect(실행([자료, 'stage:열째 맵', 'BossRoom5_2', '--층', '12,x', '--여유', '1.4'])).toBe(2);
    expect(실행([자료, 'stage:열째 맵', 'BossRoom5_2', '--층', '12,,18', '--여유', '1.4'])).toBe(2);
    expect(실행([자료, 'stage:열째 맵', 'BossRoom5_2', '--층', '18', '--여유', ''])).toBe(2);
    expect(실행([자료, 'stage:열째 맵', 'BossRoom5_2', '--층', '18'])).toBe(2);
    expect(existsSync(빌드막음파일(자료, 'stage:열째 맵'))).toBe(false);
    expect(실행(인자, new Date('2026-11-29T00:00:00Z'))).toBe(0);
    expect(빌드막음읽기(자료, 'stage:열째 맵')).toMatchObject({ 장면: 'BossRoom5_2', 층: [12, 13, 18], 여유: 1.4, 모름: ['/Rocks/Rock_1'], 때: '2026-11-29T00:00:00.000Z' });
    expect(JSON.parse(readFileSync(빌드막음파일(자료, 'stage:열째 맵'), 'utf8')).못심음).toHaveLength(2);
  });

  it('시뮬 계산은 빌드로 만든 못 심는 곳 안 자리후보를 빼고, 빌드 지도만 있으면 심기 묻기를 강제하지 않는다(16114 열째 맵 · 물 상자 옆 자리)', () => {
    const 자료 = 새폴더();
    const m = 입력읽기({ 계산: '시뮬', 곳: 'stage:열째 맵', 지킬것: { 체력: 10, 자리: [10, 0] }, 길: { 가: [[0, 0], [10, 0]] }, 적종류: [{ 이름: '슬라임', 체력: 10, 속도: 1, 닿으면피해: 5, 보상: 1 }], 웨이브: [{ 이름: '1웨이브', 출현: [{ 종류: '슬라임', 수: 1, 간격: 0, 길: '가' }] }], 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 5, 간격: 2 }] }], 설치물둘레: { 반경: 0.5, 근거: 'rule:둘레' }, 자리후보: [[30.9, 37.6], [25.1, 32.9]], 캐릭터: { 자리: [5, 1], 걷기속도: 1 }, 재화: { 시작: 0 }, 볼값연결: {}, 정책: [{ 조건: [], 행동: { 무엇: '놓기', 대상: '탑' } }] });
    if ('틀림' in m) throw new Error(m.틀림);
    expect(못심는곳빼기(자료, m)).toMatchObject({ 뺀: 0, 안물음: [] });
    writeFileSync(join(자료, 게임자리.장면충돌체), JSON.stringify(장면표));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    expect(실행([자료, 'stage:열째 맵', 'BossRoom5_2', '--층', '18', '--여유', '1.4'])).toBe(0);
    const r = 못심는곳빼기(자료, m);
    expect(r.뺀).toBe(1);
    expect(r.모델.자리후보).toEqual([[25.1, 32.9]]);
    expect(r.안물음).toEqual([]);
  });

  it.skipIf(!existsSync('/usr/bin/python3'))('충돌체 꺼내기 파이썬의 순수 함수 자체 검사가 -I 로 통과한다 — 돌린 상자 · 기운 상자 · 캡슐', () => {
    const r = spawnSync('/usr/bin/python3', ['-I', join(import.meta.dirname, 'authoring-game-scene-colliders.py'), '--self-check'], { encoding: 'utf8' });
    expect(r.stderr).toBe('');
    expect(r.stdout).toContain('자체 검사 통과');
    expect(r.status).toBe(0);
  });
});
