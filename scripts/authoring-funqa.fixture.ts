// fun QA 테스트가 같이 쓰는 작은 가짜 맵 — 길 하나 · 적 셋 · 지킬것 · 길 옆 심을 칸 · 설계서 (scripts/authoring-funqa*.test.ts)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { 기본세계글 } from '@platform/kit/gameplay';

import type { 설계 } from './authoring-funqa-design.js';
import { 심기지도파일 } from './authoring-game-nav-file.js';

export const 맵 = 'stage:시험';
const 폴더들: string[] = [];
export const 자료지우기 = (): void => { for (const d of 폴더들.splice(0)) rmSync(d, { recursive: true, force: true }); };

/** 길 하나(0→20) · 적 셋 · 지킬것 [20,0] · 길 옆 심을 칸 — 세계 코드는 본보기를 바꿔 쓴다 */
export function 자료만들기(세계글 = 기본세계글, 적덧: Record<string, unknown> = {}): string {
  const d = mkdtempSync(join(tmpdir(), 'funqa-'));
  폴더들.push(d);
  for (const f of ['game-calc', 'game-nav', 'funqa-sim']) mkdirSync(join(d, f));
  writeFileSync(join(d, 'game-calc', 'm.json'), JSON.stringify({
    계산: '시뮬', 곳: 맵, 지킬것: { 체력: 10, 자리: [20, 0] }, 길: { 가: [[0, 0], [20, 0]] },
    적종류: [{ 이름: '슬라임', 체력: 10, 속도: 0.5, 닿으면피해: 5, 보상: 1, ...적덧 }],
    웨이브: [{ 이름: '1웨이브', 출현: [{ 종류: '슬라임', 수: 3, 간격: 3, 길: '가' }] }],
    설치물종류: [], 설치물둘레: { 반경: 0.5, 근거: 'rule:둘레' }, 자리후보: [], 캐릭터: { 자리: [10, 2], 걷기속도: 1 }, 재화: { 시작: 10 }, 볼값연결: {},
    정책들: [[{ 조건: [], 행동: { 무엇: '이동', 대상: '지킬것' } }]],
  }));
  writeFileSync(심기지도파일(d, 맵), JSON.stringify({ 곳: 맵, 칸크기: 1, 간격: 1, 미리보기: 'x', 판정: 'x', 칸들: [[5, 1, true], [10, 1, true], [15, 1, true]], 끊김: false, 때: '2026-12-08' }));
  writeFileSync(join(d, 'funqa-sim', 'world.js'), 세계글);
  return d;
}
export const 설계본 = (덧: Partial<설계> = {}): 설계 => ({
  맵들: { [맵]: 'game-calc/m.json' }, 세계: 'funqa-sim/world.js',
  캐릭터들: [{ 이름: '가', 걷기속도: 2, 공격: { 사거리: 1, 공격력: 10, 간격: 1 }, 근거: ['stage:캐릭터'] }],
  설치물들: [{ 이름: '탑', 레벨: [{ 값: 5, 사거리: 3, 공격력: 10, 간격: 1 }], 근거: ['값파일:탑#공격력'] }, { 이름: '둔탑', 레벨: [{ 값: 5, 사거리: 3, 공격력: 1, 간격: 2 }], 근거: ['값파일:둔탑#공격력'] }],
  캐릭터당설치물: 1, 자리후보반경: 3, 가정: ['공격 간격 1초'], ...덧,
});
