// 지도 검증 — CLI 로 오브젝트를 펼쳐 남긴 값 파일을 확인 근거로 읽기 · 값 파일 하나는 본 횟수 둘 (도메인/게임 §3.10 「지도 검증」)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 지도읽기 } from './authoring-game-find.js';
import { type 판기록, 대볼기록들, 값파일기록들, 판기록들 } from './authoring-learn-check.js';
import { 대봄검사, 대봄판수 } from './authoring-learn-confirm.js';
import { 합치기 } from './authoring-learn-note.js';

let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'learn-check-props-'));
  mkdirSync(join(자료, 'game-play'));
});
afterEach(() => rmSync(자료, { recursive: true, force: true }));

describe('지도 검증 — CLI 로 펼쳐 남긴 값 파일', () => {
  const 값파일쓰기 = (이름: string, 몸: object) => {
    mkdirSync(join(자료, 'game-props'), { recursive: true });
    writeFileSync(join(자료, 'game-props', `${이름}.json`), JSON.stringify({ 장면: 'Map1', 읽은때: '2026-11-29T00:00:00Z', 출처: '실행 중', 목록칸: [], ...몸 }));
  };
  const 불꽃 = (값: number) => ({ 대봄: { 값: { 값파일: 'RedFlower_Level1', 칸: 'TypeData.Damage' }, 기대: [{ 값 }] } });

  it('값 파일을 판 기록 형태로 읽는다 — 칸이 없는 파일 · 치트로 본 파일 · 깨진 파일은 빼고, 판 기록과 같이 대조한다', () => {
    값파일쓰기('RedFlower_Level1', { 종류: 'RedFlower_Level1', 칸: { 'TypeData.Damage': 30, 'TypeData.AttackRange': 7 } });
    값파일쓰기('ConstructableVisual', { 종류: 'ConstructableVisual', 칸: {}, 칸없음: true });
    값파일쓰기('Boss', { 종류: 'Boss', 칸: { 'TypeData.MaxHP': 900 }, 치트: true, call: ['/Wave|Wave.Next'] });
    writeFileSync(join(자료, 'game-play', '20261129000000000-판.json'), JSON.stringify({ 값: { 피해: 30 } }));
    writeFileSync(join(자료, 'game-props', '깨짐.json'), '{');
    expect(값파일기록들(자료)).toEqual([{ 이름: '값파일 RedFlower_Level1.json', 값파일: { 종류: 'RedFlower_Level1', 칸: { 'TypeData.Damage': 30, 'TypeData.AttackRange': 7 } } }]);
    expect(대볼기록들(자료).map((r) => r.이름)).toEqual(['20261129000000000-판', '값파일 RedFlower_Level1.json']);
    expect(판기록들(자료).map((r) => r.이름)).toEqual(['20261129000000000-판']);
  });

  it('웨이브 넘기기로 본 값 파일(진행만)은 데이터 참조 칸과 그 아래 칸만 근거로 읽는다 — 살아 있는 칸은 빼고 대봄도 그 칸만 맞는다', () => {
    값파일쓰기('B1_Ghost_Wave3', {
      종류: 'B1_Ghost_Wave3',
      진행만: true,
      call: ['/M|M.SkipWave'],
      칸: { 'AI.TypeData': 'B1_GhostData_Wave3 (Game.Config.MonsterTypeData)', 'AI.TypeData.MaxHP': 120, 'AI.Target': 'Tree (Game.Tree)', 'HP.Value': 0, 'AI.Speed': 3 },
    });
    expect(값파일기록들(자료)).toEqual([{ 이름: '값파일 B1_Ghost_Wave3.json', 값파일: { 종류: 'B1_Ghost_Wave3', 칸: { 'AI.TypeData': 'B1_GhostData_Wave3 (Game.Config.MonsterTypeData)', 'AI.TypeData.MaxHP': 120 } } }]);
    const 들 = 대볼기록들(자료);
    expect(대봄판수({ 대봄: { 값: { 값파일: 'B1_Ghost_Wave3', 칸: 'AI.TypeData.MaxHP' }, 기대: [{ 값: 120 }] } }, 들, { 종류: 'DATA' })).toBe(2);
    expect(대봄판수({ 대봄: { 값: { 값파일: 'B1_Ghost_Wave3', 칸: 'HP.Value' }, 기대: [{ 값: 0 }] } }, 들, { 종류: 'DATA' })).toBeNull();
    값파일쓰기('Spawner', { 종류: 'Spawner', 진행만: true, call: ['/M|M.SkipWave'], 칸: { 'M.CurWave': 4 } });
    expect(값파일기록들(자료).map((r) => r.이름)).toEqual(['값파일 B1_Ghost_Wave3.json']);
  });

  it('정해진 수치는 값 파일 한 번으로 「늘」을 채우고 본 횟수 둘로 센다 — 값이 다르면 걸리고, 치트 기록 · 파일에 없는 칸 이름은 안 센다', () => {
    값파일쓰기('RedFlower_Level1', { 종류: 'RedFlower_Level1', 칸: { 'TypeData.Damage': 30 } });
    const 들 = 대볼기록들(자료);
    expect(대봄검사(불꽃(30), 들, { 종류: 'DATA' })).toEqual([]);
    expect(대봄판수(불꽃(30), 들, { 종류: 'DATA' })).toBe(2);
    expect(대봄검사(불꽃(40), 들, { 종류: 'DATA' })).toEqual(['값파일 RedFlower_Level1.json 에서 값 파일 RedFlower_Level1 TypeData.Damage 이 30 이다(적은 것 40)']);
    expect(대봄검사({ 대봄: { 값: { 값파일: 'Sniper_Level1', 칸: 'TypeData.Damage' }, 기대: [{ 값: 10 }] } }, 들, { 종류: 'DATA' })[0]).toContain('0개다');
    expect(대봄판수(불꽃(30), [{ ...들[0]!, 치트: true }], { 종류: 'DATA' })).toBeNull();
    expect(대봄검사({ 대봄: { 값: { 값파일: 'RedFlower_Level1', 칸: 'constructor' }, 기대: [{ 값: 'x' }] } }, 들, { 종류: 'DATA' })[0]).toContain('0개다');
  });

  it('적는 명령은 값 파일로 대조한 확인 줄을 받는다 — 값 파일이 없으면 안 받는다', () => {
    const 불꽃줄 = { kind: 'DATA', key: 'plant:RedFlower_Level1', name: '불꽃 L1', learned: { text: '공격력 30', belief: 'CONFIRMED', seen: 1, build: '2.1.3', data: 불꽃(30) } };
    const 값파일: 판기록[] = [{ 이름: '값파일 RedFlower_Level1.json', 값파일: { 종류: 'RedFlower_Level1', 칸: { 'TypeData.Damage': 30 } } }];
    expect(합치기(지도읽기(''), [], [불꽃줄], [])).toContain('확인으로 못 받는다');
    expect(합치기(지도읽기(''), [], [불꽃줄], [], [], undefined, 값파일)).toMatchObject({ 수: 1 });
  });
});
