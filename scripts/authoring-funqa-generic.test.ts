// fun QA 가 설치물 없는 게임(Boss Room 보스 방 같은 액션 게임)도 설계 검사 · 엔진 건강 검사 · 작전 탐색을 지나는지, 디펜스 게임 검사는 그대로인지 본다 (도메인/게임-플레이 "fun QA 작성" · 개선안 4)
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { 리포트검사 } from '../apps/admin/src/authoring/funQa.js';
import { 엔진걸림 } from './authoring-funqa-check.js';
import { type 설계, 입력걸림, 파일없는맵 } from './authoring-funqa-design.js';
import { 리포트만들기 } from './authoring-funqa-report.js';
import { 캐릭터작전만들기, 맵시뮬, 탐색기, 틀만들기 } from './authoring-funqa-sim.js';
import { 맵, 설계본, 자료만들기, 자료지우기 } from './authoring-funqa.fixture.js';
import { 심기지도파일 } from './authoring-game-nav-file.js';

afterAll(자료지우기);

const 지도키 = new Set(['stage:캐릭터']);
const 고른 = { maps: [맵], players: [1] };
/** 심기 지도가 없는 자료 — 설치물 없는 게임은 게임 기능 작성이 심기 지도를 남기지 않는다. 입력덧은 시뮬 입력에 덧쓴다 */
const 보스자료 = (입력덧: Record<string, unknown> = {}): string => {
  const d = 자료만들기();
  rmSync(심기지도파일(d, 맵));
  const 경로 = join(d, 'game-calc', 'm.json');
  writeFileSync(경로, JSON.stringify({ ...JSON.parse(readFileSync(경로, 'utf8')), ...입력덧 }));
  return d;
};
const 보스설계 = (덧: Partial<설계> = {}): 설계 => {
  const { 캐릭터당설치물: _몇, 자리후보반경: _반경, ...본 } = 설계본({ 설치물들: [] });
  return { ...본, ...덧 };
};

describe('설치물 없는 게임', () => {
  it('설계서에 설치물이 없으면 캐릭터당설치물 · 자리후보반경 · 심기 지도를 묻지 않는다 — Boss Room 보스 방이 "설치물들 이 비었다"에서 멈췄다', () => {
    expect(입력걸림(보스자료(), 보스설계(), 지도키, 고른)).toEqual([]);
  });
  it('설치물이 있으면 지금처럼 심기 지도 · 캐릭터당설치물 · 자리후보반경을 요구하고, 설치물들 이 목록이 아니면 짚는다', () => {
    const { 캐릭터당설치물: _몇, 자리후보반경: _반경, ...본 } = 설계본();
    const 틀림 = 입력걸림(보스자료(), 본, 지도키, 고른).join('\n');
    expect(틀림).toContain('심기 지도');
    expect(틀림).toContain('캐릭터당설치물');
    expect(틀림).toContain('자리후보반경');
    const { 설치물들: _없음, ...설치물빠짐 } = 보스설계();
    expect(입력걸림(보스자료(), 설치물빠짐, 지도키, 고른).join('\n')).toContain('설치물들 은 목록이다');
  });
  it('시뮬 입력에 설치물이 있는 게임이 설계서 설치물을 비우면 짚는다 — 디펜스 게임을 공격 역할만으로 시뮬하지 않는다', () => {
    expect(입력걸림(보스자료({ 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 5, 사거리: 3, 공격력: 10, 간격: 1 }] }] }), 보스설계(), 지도키, 고른).join('\n')).toContain('설치물들 이 비었다');
  });
  it('세션 전 파일 검사는 시뮬 입력에 설치물이 있는 맵만 심기 지도를 요구한다', () => {
    expect(파일없는맵(보스자료(), [맵])).toEqual([]);
    expect(파일없는맵(보스자료({ 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 5, 사거리: 3, 공격력: 10, 간격: 1 }] }] }), [맵])).toEqual([맵]);
  });
  it('설치물은 게임으로 본다 — 이 맵 시뮬 입력에 설치물종류가 빠져도 다른 맵 시뮬 입력에 있으면 심기 지도를 요구한다', () => {
    const d = 보스자료();
    writeFileSync(join(d, 'game-calc', 'n.json'), JSON.stringify({ 곳: 'stage:다른곳', 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 5, 사거리: 3, 공격력: 10, 간격: 1 }] }] }));
    expect(파일없는맵(d, [맵])).toEqual([맵]);
  });
  it('엔진 건강 검사는 설치물 없는 게임에 설치 자리 후보를 묻지 않는다', () => {
    expect(엔진걸림(보스자료(), 보스설계(), 고른)).toEqual([]);
  });
  it('캐릭터마다 체력 · 스킬을 적고, 스킬은 근거 · 양수 값을 요구한다', () => {
    const 베기 = { 이름: '베기', 쿨타임: 0, 사거리: 2, 범위: 1, 피해: 30, 근거: [] };
    const 틀림 = 입력걸림(보스자료(), 보스설계({ 캐릭터들: [{ ...설계본().캐릭터들[0]!, 체력: -1, 스킬들: [베기] }] }), 지도키, 고른).join('\n');
    expect(틀림).toContain('캐릭터 가: 체력 은 양수다');
    expect(틀림).toContain('캐릭터 가 스킬 베기: 이름 · 쿨타임 · 사거리는 양수');
    expect(틀림).toContain('캐릭터 가 스킬 베기: 근거가 없다');
  });
  it('스킬은 모델 아이템이 되고 그 캐릭터 정책에만 남는다 · 캐릭터 체력은 캐릭터 작전에 실린다 — 궁수가 탱커 스킬을 쓰면 클리어율이 부풀려진다', () => {
    const 캐 = 설계본().캐릭터들[0]!;
    const 스킬 = (이름: string) => ({ 이름, 쿨타임: 5, 사거리: 3, 범위: 0, 피해: 30, 근거: [`값파일:${이름}#피해`] });
    const t = 틀만들기(보스자료(), 보스설계({ 캐릭터들: [{ ...캐, 체력: 1200, 스킬들: [스킬('베기')] }, { ...캐, 이름: '나', 체력: 800, 스킬들: [스킬('화살')] }] }), 맵);
    expect(Object.keys(t.m.아이템).sort()).toEqual(['베기', '화살']);
    expect(t.m.캐릭터.체력).toBe(1200);
    const a = { ...탐색기(t, '스킬').무작위작전(true), 순서: t.규칙들.map((_, i) => i) };
    const 가 = 캐릭터작전만들기(t, t.m, '가', a);
    const 나 = 캐릭터작전만들기(t, t.m, '나', a);
    const 쓴스킬 = (x: typeof 가) => x.정책.filter((r) => r.행동.무엇 === '아이템').map((r) => r.행동.대상);
    expect(쓴스킬(가)).toEqual(['베기']);
    expect(쓴스킬(나)).toEqual(['화살']);
    expect([가.체력, 나.체력]).toEqual([1200, 800]);
  });
  it('작전 탐색은 공격 역할만 만든다 — 심기 역할은 공격 규칙이 없어 보스에게 맞기만 한다', () => {
    const s = 탐색기(틀만들기(보스자료(), 보스설계(), 맵), '보스');
    expect(new Set(Array.from({ length: 30 }, () => s.무작위작전(true).역할))).toEqual(new Set(['공격수']));
    expect(new Set(Array.from({ length: 30 }, () => s.무작위작전(false).역할))).toEqual(new Set(['공격수']));
  });
  it('요구 전력 배수가 캐릭터 공격 간격 · 아이템 재사용 시간을 나눈다 — 설치물 발사 간격만 나누면 배수가 아무것도 바꾸지 않는다. 설치물 있는 게임은 그대로다', () => {
    const t = 틀만들기(보스자료({ 아이템: [{ 이름: '폭탄', 쿨타임: 5, 사거리: 3, 범위: 2, 피해: 10 }] }), 보스설계(), 맵);
    expect(t.배모델(4).아이템['폭탄']!.쿨타임).toBe(1.25);
    const a = 탐색기(t, '배').무작위작전(true);
    expect(캐릭터작전만들기(t, t.배모델(4), '가', a, 4).공격!.간격).toBe(0.25);
    const 디펜스 = 틀만들기(자료만들기(), 설계본(), 맵);
    expect(캐릭터작전만들기(디펜스, 디펜스.배모델(4), '가', 탐색기(디펜스, '배').무작위작전(true), 4).공격!.간격).toBe(1);
  });
  it('맵시뮬이 끝까지 돌고 1× 로 못 이기는 팀의 요구 전력을 1× 보다 크게 낸다 · 설치물 순위는 비운다', () => {
    const 느린 = 보스설계({ 캐릭터들: [{ 이름: '가', 걷기속도: 2, 공격: { 사거리: 1, 공격력: 10, 간격: 30 }, 근거: ['stage:캐릭터'] }] });
    const 칸 = 맵시뮬(보스자료(), 느린, 맵, [1]).칸들[0]!;
    expect(칸.팀들[0]!.이김).toBe(false);
    expect(칸.팀들[0]!.배수).toBeGreaterThan(1);
    expect(칸.식물).toEqual([]);
  });
  it('리포트는 HP 를 팀 HP 로 부르고 배수 단위를 캐릭터 공격 · 스킬 · 아이템 재사용 속도로 적는다. 설치물 있는 게임은 거점 HP · 설치물 발사 속도 그대로다 (2026-12-20 사용자)', () => {
    const 느린 = 보스설계({ 캐릭터들: [{ 이름: '가', 걷기속도: 2, 공격: { 사거리: 1, 공격력: 10, 간격: 30 }, 근거: ['stage:캐릭터'] }] });
    const 보스 = 리포트만들기([맵시뮬(보스자료(), 느린, 맵, [1])], 느린, [], 'TST');
    expect('리포트' in 리포트검사(보스, 'TST')).toBe(true);
    expect(보스.items.map((x) => x.name)).toContain('웨이브별 팀 HP (Team HP per Wave)');
    expect(보스.items.find((x) => x.name.startsWith('요구 전력'))!.unit).toContain('캐릭터 공격 · 스킬 · 아이템 재사용 속도 배수'); // words-ok
    const 디펜스 = 리포트만들기([맵시뮬(자료만들기(), 설계본(), 맵, [1])], 설계본(), [], 'TST');
    expect(디펜스.items.map((x) => x.name)).toContain('웨이브별 거점 HP (Base HP per Wave)');
    expect(디펜스.items.find((x) => x.name.startsWith('요구 전력'))!.unit).toContain('설치물 발사 속도 배수'); // words-ok
  });
});
