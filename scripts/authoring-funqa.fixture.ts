// fun QA 테스트가 같이 쓰는 작은 가짜 맵 — 길 하나 · 적 셋 · 지킬것 · 길 옆 심을 칸 · 설계서 (scripts/authoring-funqa*.test.ts)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { 기본세계글 } from '@platform/kit/gameplay';

import type { 설계, 지도수정 } from './authoring-funqa-design.js';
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
  캐릭터당설치물: 1, 자리후보반경: 3, 가정: ['공격 간격 1초'], 규칙커버: {}, 출현: { [맵]: { 웨이브: [{ 마릿수: 3, 초: 6 }], 근거: ['값파일:출현기#웨이브'] } }, ...덧,
});

/** 서버 게임 지도 글 — 탑 줄은 CAT 식물처럼 게임이 읽지 않는 필드(AttackTime 4)를 공격 간격으로 적었다(#16839). 둔탑 값은 맞다 */
export const 지도줄글 = (key: string, name: string, learned: Record<string, unknown>): string => `- ${key} · ${name} · 거친 케이스 없음 · 배움 ${JSON.stringify(learned)}`;
export const 탑줄 = (덧: Record<string, unknown> = {}): Record<string, unknown> => ({ text: '탑 레벨 1 값: 공격 간격 4 · 사거리 3 · 피해 10 · 값 5', belief: 'CONFIRMED', seen: 2, build: '2.1.3', data: { 대봄: { 값파일: '탑' }, 'Status.Data.AttackTime': 4 }, ...덧 });
export const 지도본 = (탑 = 탑줄()): string => [
  '## 캐릭터 (STAGE) — 1개', '- stage:캐릭터 · 가',
  '## 게임 데이터 (DATA) — 3개', 지도줄글('tower:탑', '탑 · 레벨 1', 탑), 지도줄글('tower:둔탑', '둔탑', { text: '공격 간격 2 · 사거리 3 · 피해 1 · 값 5', belief: 'CONFIRMED', seen: 2, build: '2.1.3', data: { 대봄: { 값파일: '둔탑' } } }),
  지도줄글('data:가', '가', { text: '걷기 2 · 공격 사거리 1 · 피해 10 · 간격 1', belief: 'CONFIRMED', seen: 2, build: '2.1.3', data: {} }),
].join('\n');

/** 탑의 값 파일 · 빌드 데이터 · 게임 코드 — 게임은 TowerData.AttackTime 을 읽지 않고, 동작 길이(Config.Duration 8)가 끝나고 0.3초마다 과녁을 찾을 때 쏜다. 실제 간격은 8.3초다 */
export function 게임자료쓰기(d: string): void {
  for (const f of ['game-props', 'game-code']) mkdirSync(join(d, f));
  for (const [종류, AttackTime, Damage] of [['탑', 4, 10], ['탑미리보기', 4, 10], ['둔탑', 7, 1]] as const) {
    const 칸 = { 'Status.Data': `${종류.replace('미리보기', '')}_1 (Game.TowerData)`, 'Status.Data.AttackTime': AttackTime, 'Status.Data.Range': 3, 'Status.Data.Damage': Damage };
    writeFileSync(join(d, 'game-props', `${종류}.json`), JSON.stringify({ 종류, 출처: '실행 중', 칸, 목록칸: [] }));
  }
  writeFileSync(join(d, 'game-types.txt'), 'TowerData AttackTime:float Range:float Damage:float\nTowerAttack Config:ActionConfig\nTowerType Data:TowerData\n');
  writeFileSync(join(d, 'game-build-data.json'), JSON.stringify({ TowerAttack: { 탑공격: { Config: { Duration: 8 } } }, TowerType: { 탑형: { Data: { AttackTime: 4 } } } }));
  writeFileSync(join(d, 'game-code', 'Game.txt'), [
    '#### type Game.TowerData extends ScriptableObject', 'fields: AttackTime, Range, Damage',
    '#### type Game.ActionConfig extends Object', 'fields: Duration',
    '#### type Game.IdleAction extends Action', 'fields: FindRate',
    '== method .ctor', '0: ldarg.0', '1: ldc.r4 0.3', '6: stfld IdleAction::FindRate',
    '== method Fire', '0: ldfld TowerData::Damage', '5: ldfld TowerData::Range', '10: ret',
    '== method Run', '0: ldfld ActionConfig::Duration', '5: ret',
    '#### type Game.Action extends Object', 'fields: Config',
    '== method get_Duration', '0: ldfld Action::Config', '5: ldfld ActionConfig::Duration', '10: ret',
    '== method Process', '0: callvirt Action::get_Duration', '5: ret',
    '#### type Game.Monster extends Object', 'fields: AttackTime, Duration',
    '== method get_Duration', '0: ldfld Monster::Duration', '5: ret',
    '== method Chase', '0: callvirt Monster::get_Duration', '5: ret',
    '== method Attack', '0: ldfld Monster::AttackTime', '5: ldfld Monster::Duration', '10: ret', '',
  ].join('\n'));
}
/** 게임 코드로 확인한 맞는 수정 */
export const 탑수정: 지도수정 = { 필드: '간격', 키: ['tower:탑'], 앞: '공격 간격 4', 뒤: '공격 간격 8.3', 식: '8 + 0.3', 근거: ['게임 코드:Game:IdleAction::.ctor', '게임 코드:Game:IdleAction::Run', '빌드 데이터:TowerAttack#탑공격.Config.Duration'] };
/** 탑의 공격 간격만 다른 설계 — 나머지 값은 지도본 과 같다 */
export const 지도설계 = (간격: number, 덧: Partial<설계> = {}): 설계 => {
  const 본 = 설계본();
  return 설계본({ 캐릭터들: 본.캐릭터들.map((c) => ({ ...c, 근거: ['data:가'] })), 설치물들: 본.설치물들.map((t) => (t.이름 === '탑' ? { ...t, 근거: ['tower:탑'], 레벨: t.레벨.map((l) => ({ ...l, 간격 })) } : t)), 가정: [], ...덧 });
};
