// fun QA 지도 비교 — 시뮬 값과 게임 지도 줄 비교 · 게임이 읽지 않는 필드 · 지도수정 검사 (도메인/게임-플레이 "지도 업데이트" · 결정 49)
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { 코드숫자들, 안읽는필드, 필드읽나 } from './authoring-funqa-code.js';
import type { 설계, 지도수정 } from './authoring-funqa-design.js';
import { 적용, 지도걸림 } from './authoring-funqa-map.js';
import { 지도읽기 } from './authoring-game-find.js';
import { 게임자료쓰기, 맵, 자료만들기, 자료지우기, 지도본, 지도설계, 지도줄글, 탑수정, 탑줄 } from './authoring-funqa.fixture.js';

afterAll(자료지우기);

const d = 자료만들기();
게임자료쓰기(d);
/** 방법 안내 한 줄(맨 끝)은 빼고 본다 */
const 걸림 = (설: 설계, 지도글 = 지도본(), 자료 = d): string[] => 지도걸림(자료, 설, { maps: [맵], players: [1] }, 지도읽기(지도글).줄들).slice(0, -1);
const 고침 = (덧: Partial<지도수정> = {}, 간격 = 8.3): 설계 => 지도설계(간격, { 지도수정: [{ ...탑수정, ...덧 }] });

describe('게임 코드 읽기', () => {
  it('게임 코드가 한 번도 읽지 않는 데이터 필드를 찾는다. 게임 코드가 없는 빌드면 빈 목록이다', () => {
    expect([...안읽는필드(d)]).toEqual(['TowerData.AttackTime']);
    expect(안읽는필드(자료만들기()).size).toBe(0);
  });

  it('메서드 안의 숫자 상수와 읽는 필드를 본다', () => {
    const 본문 = 'Run\n0: ldc.i4.5\n1: ldc.i4.s 10\n3: ldc.r4 0.3\n8: ldc.i4.m1\n9: ldfld ActionConfig::Duration\n14: callvirt Status::get_Range\n19: ret';
    expect(코드숫자들(본문)).toEqual([5, 10, 0.3, -1]);
    expect(['Duration', 'Range', 'ActionConfig', 'Damage'].map((f) => 필드읽나(본문, f))).toEqual([true, true, false, false]);
  });
});

describe('시뮬 값과 지도 비교', () => {
  it('게임이 읽지 않는 필드의 값을 쓴 시뮬과 그 값이 적힌 지도 줄을 짚는다(#16839 식물 공격 간격 4초 · 실제 8.3초)', () => {
    expect(걸림(지도설계(4))).toEqual([
      expect.stringContaining('탑 간격 4: 게임이 읽지 않는 필드 TowerData.AttackTime 의 값이다'),
      expect.stringMatching(/게임이 읽지 않는 필드 TowerData\.AttackTime 의 값이 적혀 있다.*: tower:탑\(4\)$/),
    ]);
  });

  it('지도를 업데이트한 뒤 값 파일의 이전 값을 다시 쓰면 걸린다 — data 에 남은 읽지 않는 필드 값은 지도 값으로 보지 않는다', () => {
    expect(걸림(지도설계(4), 지도본(탑줄({ text: '공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5' })))).toEqual([
      expect.stringContaining('탑 간격 4: 게임이 읽지 않는 필드 TowerData.AttackTime 의 값이다'),
      '지도 줄 tower:탑 에 없는 값 — 탑: 간격 4',
    ]);
  });

  it('지도에 없는 값은 그 줄과 값을 짚는다. 가정 한 줄에 이름과 값이 같이 있으면 넘어간다', () => {
    const 맞는지도 = 지도본(탑줄({ text: '공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5' }));
    expect(지도걸림(d, 지도설계(8.3), { maps: [맵], players: [1] }, 지도읽기(맞는지도).줄들)).toEqual([]);
    const 여러 = 지도설계(9);
    여러.설치물들[0]!.레벨 = [{ ...여러.설치물들[0]!.레벨[0]!, 범위: 0 }, { ...여러.설치물들[0]!.레벨[0]!, 공격력: 20 }, { ...여러.설치물들[0]!.레벨[0]!, 공격력: 40 }];
    expect(걸림(여러, 맞는지도)).toEqual(['지도 줄 tower:탑 에 없는 값 — 탑: 공격력 20 · 40, 간격 9']);
    expect(걸림(지도설계(9, { 가정: ['간격 9초로 정했다'] }), 맞는지도)).toHaveLength(1);
    expect(걸림(지도설계(9, { 가정: ['탑 간격 9초는 확인할 방법이 없어 정했다'] }), 맞는지도)).toEqual([]);
    expect(걸림(지도설계(8.3, { 적덮기: { 보상: 2, 근거: ['stage:캐릭터'] } }), 맞는지도)).toEqual([expect.stringMatching(/^비교할 지도 줄이 없는 값.*적덮기: 보상 2$/)]);
  });

  it('추측 · 뒤집힌 줄과 앞 정정 기록에 적힌 값은 지도 값으로 보지 않는다', () => {
    expect(걸림(지도설계(9), 지도본(탑줄({ belief: 'GUESS', text: '공격 간격 9 · 사거리 3 · 피해 10 · 값 5' })))).toEqual([expect.stringContaining('비교할 지도 줄이 없는 값')]);
    expect(걸림(지도설계(9), 지도본(탑줄({ text: '공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5', data: { 정정: [{ 앞: '공격 간격 9', 뒤: '공격 간격 8.3' }] } })))).toEqual([expect.stringContaining('탑: 간격 9')]);
  });

  it('시뮬 입력 파일의 적 · 웨이브 값은 값 파일에서 옮긴 줄과 비교한다. 첫 웨이브 쉬는 시간과 규칙 줄은 보지 않는다(CAT 가을 2 쉬는 시간 40초 · 실제 30초)', () => {
    const 자료 = 자료만들기();
    게임자료쓰기(자료);
    const 파일 = join(자료, 'game-calc', 'm.json');
    const 본 = JSON.parse(readFileSync(파일, 'utf8')) as { 웨이브: Record<string, unknown>[] };
    writeFileSync(파일, JSON.stringify({ ...본, 웨이브: [{ ...본.웨이브[0], 쉬는초: 40 }, { ...본.웨이브[0], 이름: '2웨이브', 쉬는초: 40 }], 근거들: { 웨이브: '값파일:스포너', '적종류.슬라임': 'rule:적' } }));
    const 지도 = (쉬는: number): string => [지도본(탑줄({ text: '공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5' })), 지도줄글('wave:1', '웨이브', { text: `쉬는 시간 ${쉬는}초 · 3마리 · 3초마다`, belief: 'CONFIRMED', data: { 대봄: { 값파일: '스포너' } } }), '## 규칙 (RULE) — 1개', 지도줄글('rule:적', '적', { text: '슬라임은 느리다', belief: 'SEEN', data: {} })].join('\n');
    expect(걸림(지도설계(8.3), 지도(30), 자료)).toEqual([`지도 줄 wave:1 에 없는 값 — ${맵}: 쉬는초 40`]);
    expect(걸림(지도설계(8.3), 지도(40), 자료)).toEqual([]);
  });
});

describe('지도수정 검사', () => {
  it('게임 코드로 확인한 수정은 통과하고, 이미 업데이트된 지도에서도 통과한다(이어서 측정)', () => {
    expect(지도걸림(d, 고침(), { maps: [맵], players: [1] }, 지도읽기(지도본()).줄들)).toEqual([]);
    expect(지도걸림(d, 고침(), { maps: [맵], players: [1] }, 지도읽기(지도본(탑줄({ text: '탑 레벨 1 값: 공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5' }))).줄들)).toEqual([]);
  });

  it.each<[string, Partial<지도수정>, string]>([
    ['게임 코드를 달지 않은 근거', { 근거: ['빌드 데이터:TowerAttack#탑공격.Config.Duration'] }, '게임 코드가 있는 빌드다'],
    ['근거에 없는 숫자', { 식: '8.3 + 0' }, '식의 8.3 · 0 이 근거에 없다'],
    ['계산 결과가 다른 식', { 식: '8 - 0.3' }, '결과가 뒤 의 숫자 8.3 와 다르다'],
    ['계산이 아닌 글', { 식: 'process.exit(1)' }, '결과가 뒤 의 숫자 8.3 와 다르다'],
    ['없는 메서드', { 근거: ['게임 코드:Game:IdleAction::Shoot', '빌드 데이터:TowerAttack#탑공격.Config.Duration'] }, 'IdleAction::Shoot 이 없다'],
    ['메서드가 읽지 않는 필드', { 근거: ['게임 코드:Game:IdleAction::.ctor', '빌드 데이터:TowerAttack#탑공격.Config.Duration'] }, '근거로 단 메서드가 필드 Duration 을 읽지 않는다'],
    ['게임이 읽지 않는 필드를 쓴 식', { 식: '4 + 8 - 4 + 0.3', 근거: [...탑수정.근거, '값파일:탑#Status.Data.AttackTime'] }, '근거 필드 TowerData.AttackTime 는 게임이 읽지 않는다'],
    ['글에 없는 조각', { 앞: '공격 간격 5' }, '글에 "공격 간격 5" 이 0번 있다'],
    ['지도에 없는 키', { 키: ['tower:탑', 'tower:없음'] }, '키 tower:없음: 지도에 없다'],
  ])('%s 은 안 받는다', (_, 덧, 왜) => {
    expect(걸림(고침(덧)).filter((x) => x.startsWith('지도수정 1번(간격)')).join('\n')).toContain(왜);
  });

  it('시뮬에 넣지 않은 값과 사람이 정하는 줄은 안 받는다', () => {
    expect(걸림(고침({}, 4)).join('\n')).toContain('시뮬에 넣은 값만 지도에 저장한다');
    expect(걸림(고침(), 지도본(탑줄({ marks: ['HUMAN'] }))).join('\n')).toContain('키 tower:탑: 사람이 정하는 줄이라 수정하지 않는다');
    expect(지도걸림(d, 지도설계(8.3, { 지도수정: [{ ...탑수정, 근거: [] }] }), { maps: [맵], players: [1] }, 지도읽기(지도본()).줄들)).toEqual([expect.stringContaining('지도수정 은 { 필드, 키[], 앞, 뒤, 식, 근거[] } 의 목록')]);
  });

  it('같은 데이터를 보여 주는 다른 줄에도 이전 값이 있으면 같이 수정하게 한다', () => {
    const 지도 = [지도본(), 지도줄글('tower:탑미리보기', '탑 미리보기', 탑줄({ data: { 대봄: { 값파일: '탑미리보기' } } }))].join('\n');
    expect(걸림(고침(), 지도)).toEqual([expect.stringMatching(/^"공격 간격 4" 이 다른 지도 줄에도 있다.*: tower:탑미리보기\(4\)$/)]);
    expect(걸림(고침({ 키: ['tower:탑', 'tower:탑미리보기'] }), 지도)).toEqual([]);
  });

  it('이전 값을 설명으로 남긴 줄은 다음 측정이 다시 짚지 않는다', () => {
    const 뒤 = 'AttackTime 4(게임이 읽지 않음) · 실제 공격 간격 8.3';
    const 글 = 적용('AttackTime 4 · 사거리 3 · 피해 10 · 값 5', { ...탑수정, 앞: 'AttackTime 4', 뒤 });
    expect(글).toBe(`${뒤} · 사거리 3 · 피해 10 · 값 5`);
    expect(걸림(지도설계(8.3), 지도본(탑줄({ text: 글 })))).toHaveLength(1);
    expect(걸림(지도설계(8.3), 지도본(탑줄({ text: 글, data: { 대봄: { 값파일: '탑' }, 정정: [{ 앞: 'AttackTime 4', 뒤 }] } })))).toEqual([]);
  });

  it('앞 측정이 저장한 값을 신규 빌드의 근거로 다시 본다 — 게임이 동작 길이를 8초에서 5초로 변경하면 지도의 8.3초가 걸린다', () => {
    const 자료 = 자료만들기();
    게임자료쓰기(자료);
    const 지도 = 지도본(탑줄({ text: '공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5', data: { 대봄: { 값파일: '탑' }, 정정: [{ ...탑수정, 키: undefined, 실측: null, 빌드: '2.1.3', 요청: 1 }] } }));
    expect(걸림(지도설계(8.3), 지도, 자료)).toEqual([]);
    writeFileSync(join(자료, 'game-build-data.json'), JSON.stringify({ TowerAttack: { 탑공격: { Config: { Duration: 5 } } } }));
    expect(걸림(지도설계(8.3), 지도, 자료)).toEqual([expect.stringMatching(/^앞 측정이 지도에 저장한 "공격 간격 8\.3" 이 이번 빌드의 근거와 다르다\(식의 8 이 근거에 없다\).*: tower:탑$/)]);
    expect(걸림(지도설계(5.3, { 지도수정: [{ ...탑수정, 앞: '공격 간격 8.3', 뒤: '공격 간격 5.3', 식: '5 + 0.3' }] }), 지도, 자료)).toEqual([]);
    expect(걸림(지도설계(8.3, { 가정: ['탑 공격 간격 8.3초는 이번 빌드에서도 그대로다'] }), 지도, 자료)).toEqual([]);
    rmSync(join(자료, 'game-code'), { recursive: true });
    expect(걸림(지도설계(8.3), 지도, 자료)).toEqual([]);
  });

  it('조각 끝의 수가 더 긴 수의 앞부분이면 그 조각이 아니다', () => {
    expect(적용('공격 간격 40 · 공격 간격 4.5 · 공격 간격 4', 탑수정)).toBe('공격 간격 40 · 공격 간격 4.5 · 공격 간격 8.3');
  });

  it('게임 코드가 없는 빌드(IL2CPP)는 값 파일 근거만으로 받는다 — 저장 전에 실제 플레이가 확인한다', () => {
    const 자료 = 자료만들기();
    게임자료쓰기(자료);
    rmSync(join(자료, 'game-code'), { recursive: true });
    expect(걸림(고침({ 식: '10 - 1', 뒤: '공격 간격 9', 근거: ['값파일:탑#Status.Data.Damage', '값파일:둔탑#Status.Data.Damage'] }, 9), 지도본(), 자료)).toEqual([]);
  });
});
