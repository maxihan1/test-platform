// 못 심는 곳 자리후보 빼기 — 맵 훑기의 못 심는 곳 안 자리후보는 시뮬과 케이스 순서자료가 안 고른다 (도메인/게임 §3.10 "맵 파악")
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { 입력읽기 } from '@platform/kit/gameplay';
import { afterAll, describe, expect, it } from 'vitest';

import { 순서자료 } from './authoring-game-calc.js';
import { 훑기파일, type 맵훑기 } from './authoring-game-nav-file.js';
import { 못심는곳빼기 } from './authoring-game-sim-run.js';

describe('못 심는 곳 자리후보 빼기', () => {
  const 자료 = mkdtempSync(join(tmpdir(), 'nav-'));
  afterAll(() => rmSync(자료, { recursive: true, force: true }));

  it('맵 훑기의 못 심는 곳 안 자리후보는 시뮬이 안 고른다 · 훑기가 없으면 그대로', () => {
    const m = 입력읽기({ 계산: '시뮬', 곳: 'stage:시험', 지킬것: { 체력: 10, 자리: [10, 0] }, 길: { 가: [[0, 0], [10, 0]] }, 적종류: [{ 이름: '슬라임', 체력: 10, 속도: 1, 닿으면피해: 5, 보상: 1 }], 웨이브: [{ 이름: '1웨이브', 출현: [{ 종류: '슬라임', 수: 1, 간격: 0, 길: '가' }] }], 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 5, 간격: 2 }] }], 설치물둘레: { 반경: 0.5, 근거: 'rule:둘레' }, 자리후보: [[5, 1], [3, 3], [8, 2]], 캐릭터: { 자리: [5, 1], 걷기속도: 1 }, 재화: { 시작: 0 }, 볼값연결: {}, 정책: [{ 조건: [], 행동: { 무엇: '놓기', 대상: '탑' } }] });
    if ('틀림' in m) throw new Error(m.틀림);
    expect(못심는곳빼기(자료, m)).toMatchObject({ 뺀: 0 });
    mkdirSync(join(자료, 'game-nav'), { recursive: true });
    const 훑음: 맵훑기 = { 곳: 'stage:시험', 칸크기: 1, 열림: [], 막힘: [], 끊김: false, 못심음: [{ 중심: [3, 3], 반: [1, 1], 각: 0 }, { 중심: [8, 2], 반지름: 0.5 }], 캐릭터: '/Hero', 때: '2026-11-29' };
    writeFileSync(훑기파일(자료, 'stage:시험'), JSON.stringify(훑음));
    const r = 못심는곳빼기(자료, m);
    expect(r.뺀).toBe(2);
    expect(r.모델.자리후보).toEqual([[5, 1]]);
  });

  it('못 심는 곳을 빼고 계산했으면 케이스 순서자료도 뺀 자리후보로 판을 한다', () => {
    const r = { 이름: '시뮬', 글: '', 줄글: [], 결과: { 계산: '시뮬', 이김: true, 정책: [], 버금: [], 손: { 행동초: 0.5 }, 자리후보: [[5, 1]] }, 입력요약: {} };
    expect(순서자료(r, { 곳: 'stage:시험', 자리후보: [[5, 1], [3, 3]] })).toMatchObject({ 입력: { 자리후보: [[5, 1]] } });
    expect(순서자료({ ...r, 결과: { ...r.결과, 자리후보: undefined } }, { 곳: 'stage:시험', 자리후보: [[5, 1], [3, 3]] })).toMatchObject({ 입력: { 자리후보: [[5, 1], [3, 3]] } });
  });
});
