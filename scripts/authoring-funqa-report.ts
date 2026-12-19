// fun QA 리포트 만들기 — 시뮬 결과(맵 × 인원 칸)를 화면 · QA 리포트가 읽는 형태(funQa.ts 펀QA리포트)로 바꾼다. 한 줄이 한 칸이고 항목은 칸마다 넷이다 (도메인/게임-플레이 "fun QA 작성" "리포트 만들기" · 결정 47)
import { type 리포트막대, type 리포트항목, type 리포트스테이지, type 펀QA리포트, 리포트바이트상한 } from '../apps/admin/src/authoring/funQa.js';
import type { 맵선택지 } from '../apps/admin/src/authoring/funQaOptions.js';
import { type 시뮬배움, type 시뮬상세, type 시뮬실제, 시뮬검사 } from '../apps/admin/src/authoring/funQaSim.js';

import { 규칙확인값 } from './authoring-funqa-check.js';
import type { 설계 } from './authoring-funqa-design.js';
import { 시뮬상세만들기 } from './authoring-funqa-report-sim.js';
import { type 맵결과, type 칸결과, type 팀결과, 탐색값 } from './authoring-funqa-sim.js';

const 막대상한 = 30;
const 진행 = (t: 팀결과, 웨이브수: number): number => (t.이김 ? 100 : Math.round((t.최선웨이브 / Math.max(1, 웨이브수)) * 100));
// 요구 전력(Required Power) — 설치물 발사 속도(설치물이 없는 게임은 캐릭터 공격 · 스킬 · 아이템 재사용 속도)를 몇 배로 해야 클리어하나. 업계 용어로 쓴다(2026-12-08 사용자 "화력이라고 쓰지말고")
const 배글 = (배: number | null): string => (배 === null ? `${탐색값.배수상한}× 초과` : `${배}×`);
const 결과글 = (t: 팀결과, 웨이브수: number): string => (t.건너뜀 !== undefined ? '클리어(추정)' : t.이김 ? `클리어 · 팀 비교 점수 ${t.견고}` : `${t.최선웨이브 + 1}/${웨이브수}웨이브 실패`);
const 순위 = (x: 팀결과, y: 팀결과): number => Number(y.이김) - Number(x.이김) || y.견고 - x.견고 || (x.배수 ?? 999) - (y.배수 ?? 999) || y.점 - x.점;

/** 칸 하나 — 스테이지 줄과 항목 넷. 모두 건너뛴 칸은 항목 없이 note 만. 팀HP 는 설치물이 없는 게임(지킬 거점 없이 캐릭터가 쓰러지면 진다 · 2026-12-20 사용자) */
function 칸리포트(칸: 칸결과, 이름: string, 난이도: string | null, 번호: () => string, 팀HP: boolean): { 줄: 리포트스테이지; 항목: 리포트항목[]; 이김: boolean } {
  const 키 = `${칸.맵}@${칸.인원}P`;
  // 리포트 검사의 level 상한(20자)에 맞춘다. 지도 글의 괄호 조각은 길이 제한이 없다
  const 띠 = 난이도 === null || 난이도.trim() === '' ? {} : { level: 난이도.trim().slice(0, 20) };
  const 실제 = 칸.팀들.filter((t) => t.건너뜀 === undefined).sort(순위);
  // 칸의 최선은 시뮬레이션이 몬테카를로로 선택한 팀이다. 순위 1등과 다를 수 있어 그 팀을 쓴다(#16831)
  const 최선 = 실제.find((t) => 칸.최선 !== null && t.팀.join('+') === 칸.최선.팀.join('+')) ?? 실제[0];
  if (최선 === undefined) return { 줄: { key: 키, name: `${이름} ${칸.인원}P`, ...띠, plays: 0, cleared: 0, note: '더 작은 인원의 팀 구성이 이미 팀 비교 점수 80 이상으로 클리어해 이 인원은 클리어(추정)로 건너뛰었습니다' }, 항목: [], 이김: true };
  const 견고판 = 탐색값.견고수;
  const 가장배 = 실제.reduce<number | null>((a, t) => (t.배수 === null ? a : a === null ? t.배수 : Math.min(a, t.배수)), null);
  // 몬테카를로가 있으면 칸의 플레이 · 클리어 횟수와 클리어율은 그 값이다(결정 48 · 작성-통로-에이전트 §7). 팀끼리 비교하는 값은 흔든 클리어율로 남는다
  const 몬 = 칸.몬테;
  const 줄: 리포트스테이지 = {
    key: 키, name: `${이름} ${칸.인원}P`, ...띠, power: 가장배,
    ...(몬 === null ? { plays: 견고판, cleared: 최선.이김 ? Math.max(1, Math.round((최선.견고 / 100) * 견고판)) : 0 } : { plays: 몬.회수, cleared: 몬.이김 }),
    line: `최선 ${최선.팀.join('+')} · ${몬 === null ? 결과글(최선, 칸.웨이브수) : `예상 클리어율 ${Math.round((몬.이김 / 몬.회수) * 100)}%(몬테카를로 ${몬.회수}회)`} · 요구 전력 ${배글(최선.배수)}`,
    ...(칸.팀들.some((t) => t.건너뜀 !== undefined) ? { note: `건너뛴 팀 구성 ${칸.팀들.filter((t) => t.건너뜀 !== undefined).length}개 — 더 작은 팀이 이미 팀 비교 점수 80 이상으로 클리어해 클리어(추정)` } : {}),
  };
  const 실행수 = Math.max(1, 실제.reduce((a, t) => a + t.실행수, 0));
  const 공통 = { stage: 키, plays: 실행수, where: '지도 값 시뮬레이션(funqa-sim/설계.json · 세계 코드)', span: `웨이브 1~${칸.웨이브수}` };
  const 배막대: 리포트막대[] = 실제.slice(0, 막대상한).map((t) => ({ label: t.팀.join('+'), value: t.배수 ?? 탐색값.배수상한, text: 배글(t.배수), ...(t.배수 !== null && t.배수 === 가장배 ? { hot: true as const } : {}) }));
  const 팀막대: 리포트막대[] = 칸.팀들.slice().sort((x, y) => Number(x.건너뜀 !== undefined) - Number(y.건너뜀 !== undefined) || 순위(x, y)).slice(0, 막대상한)
    .map((t) => ({ label: t.팀.join('+'), value: t.건너뜀 !== undefined ? 100 : 진행(t, 칸.웨이브수), text: 결과글(t, 칸.웨이브수), ...(t === 최선 ? { hot: true as const } : {}) }));
  const 식물막대: 리포트막대[] = 칸.식물.flatMap((p) => p.순위.slice(0, 3).map((x, i) => ({ label: `${p.캐릭터}${칸.인원 > 1 ? ` ${p.캐릭터번호 + 1}번` : ''}: ${x.설치물}`, value: x.이김 ? 100 : Math.round((x.웨이브 / Math.max(1, 칸.웨이브수)) * 100), text: x.이김 ? `클리어 · 팀 비교 점수 ${x.견고}` : `${x.웨이브 + 1}웨이브 실패`, ...(i === 0 ? { hot: true as const } : {}) }))).slice(0, 막대상한);
  const 웨이브 = 칸.최선?.웨이브 ?? [];
  const HP = 팀HP ? '팀 HP' : '거점 HP';
  const 진웨이브 = 칸.최선 !== null && !칸.최선.이김;
  const 항목: 리포트항목[] = [
    {
      ...공통, id: 번호(), name: '요구 전력 (Required Power)', value: 배글(가장배), unit: `× (${팀HP ? '캐릭터 공격 · 스킬 · 아이템 재사용 속도' : '설치물 발사 속도'} 배수 · 1 이하면 현재 전력으로 클리어)`, agg: '팀마다 상위 작전 3개 중 클리어하는 가장 작은 배수(0.25~128× 로그 이분 탐색)',
      ai: 가장배 === null ? `어떤 팀 구성도 요구 전력 ${탐색값.배수상한}× 로 클리어하지 못했습니다. 적 체력 · 웨이브 구성이 이 인원에 맞는지 확인이 필요합니다` : 가장배 <= 1 ? `현재 전력으로 클리어하는 팀 구성이 있습니다(요구 전력 ${가장배}×)` : `가장 좋은 팀 구성도 요구 전력이 ${가장배}× 여야 클리어합니다. 난이도를 낮추거나 이 인원을 전제로 한 맵인지 확인이 필요합니다`,
      bars: 배막대,
    },
    {
      ...공통, id: 번호(), name: '팀 구성 티어 (Team Comp Tier)', value: 최선.팀.join('+'), sub: 결과글(최선, 칸.웨이브수), unit: '% (클리어 100 · 실패면 진행한 웨이브 비율)', agg: '팀 구성마다 몬테카를로 + hill climbing 중 최선 작전, 클리어하면 팀 비교 점수(최선 작전의 값을 하나씩 흔들어 실행해 클리어한 비율)',
      ai: `팀 구성 ${칸.팀들.length}개 중 ${최선.팀.join('+')} 가 가장 좋았습니다(${결과글(최선, 칸.웨이브수)}). 클리어한 팀 구성 ${실제.filter((t) => t.이김).length}개 · 건너뛴 팀 구성 ${칸.팀들.length - 실제.length}개입니다`,
      bars: 팀막대,
      log: { head: ['캐릭터', '역할', '설치물', '담당'], rows: 최선.역할.map((r) => [r.캐릭터, r.역할, r.설치물, r.담당]) },
    },
    ...(식물막대.length === 0 ? [] : [{
      ...공통, id: 번호(), name: '로드아웃 순위 (Loadout Ranking)', value: 칸.식물[0]?.순위[0]?.설치물 ?? '-', unit: '% (클리어 100 · 실패면 진행한 웨이브 비율)', agg: '가장 좋은 팀에서 캐릭터 하나씩 설치물 로드아웃을 모두 고정해 다시 찾은 결과(캐릭터마다 상위 3개)',
      ai: 칸.식물.map((p) => `${p.캐릭터}${칸.인원 > 1 ? ` ${p.캐릭터번호 + 1}번` : ''}(${p.역할}) 최선 ${p.순위[0]?.설치물 ?? '-'}`).join(' · '),
      bars: 식물막대,
    }]),
    ...(웨이브.length === 0 && !진웨이브 ? [] : [{
      ...공통, id: 번호(), name: 팀HP ? '웨이브별 팀 HP (Team HP per Wave)' : '웨이브별 거점 HP (Base HP per Wave)', value: 진웨이브 ? `${웨이브.length + 1}웨이브 실패` : `남은 HP ${웨이브.at(-1)?.지킬것 ?? '-'}`, unit: 'HP', agg: '최선 팀 · 최선 작전 한 번 실행',
      ai: 진웨이브 ? `최선 작전도 ${웨이브.length + 1}웨이브에서 실패합니다` : `최선 작전으로 마지막 웨이브까지 ${HP} ${웨이브.at(-1)?.지킬것 ?? '-'} 이 남습니다`,
      // 첫 웨이브에서 진 칸은 끝난 웨이브가 없어 막대 · 로그를 안 싣는다(둘 다 한 줄 이상이어야 한다)
      ...(웨이브.length === 0 ? {} : {
        bars: 웨이브.slice(0, 막대상한).map((w) => ({ label: w.이름, value: Math.max(0, w.지킬것), text: `${w.지킬것} · ${w.초}초 · 처치 ${w.처치}` })),
        log: { head: ['웨이브', HP, '완료 초', '처치'], rows: 웨이브.slice(0, 200).map((w) => [w.이름, String(w.지킬것), String(w.초), String(w.처치)]) },
      }),
    }]),
  ];
  return { 줄, 항목, 이김: 최선.이김 };
}

const 바이트 = (v: unknown): number => new TextEncoder().encode(JSON.stringify(v)).length;
/** 크기 상한(`리포트바이트상한` · 완료 본문에 작전과 같이 실린다) 안으로 — 로그부터 빼고, 그래도 넘으면 막대를 줄인다. 맵 · 인원을 많이 고르면 커진다 */
export function 상한맞추기(r: 펀QA리포트, 상한 = 리포트바이트상한): 펀QA리포트 {
  if (바이트(r) <= 상한) return r;
  const 로그없이 = { ...r, items: r.items.map(({ log: _log, ...x }) => x) };
  if (바이트(로그없이) <= 상한) return 로그없이;
  const 막대줄임 = { ...로그없이, items: 로그없이.items.map((x) => (x.bars === undefined ? x : { ...x, bars: x.bars.slice(0, 5) })) };
  if (바이트(막대줄임) <= 상한 || 막대줄임.sim === undefined) return 막대줄임;
  // 그래도 넘으면 상세를 뺀다. [fun QA] 화면은 상세가 없으면 칸별 표 화면으로 그린다
  const { sim: _sim, ...상세없이 } = 막대줄임;
  return 상세없이;
}

/** 상세가 검사(시뮬검사)를 못 넘으면 빼고 칸별 표 화면으로 둔다. 몇 시간 돈 시뮬 결과를 상세 하나 때문에 잃지 않게 */
function 상세(결과들: readonly 맵결과[], 키들: readonly string[], 실제들: ReadonlyMap<string, 시뮬실제>, 배움?: 시뮬배움): { sim?: 시뮬상세 } {
  // 정답지 비교는 선택한 칸 전부로 만든다. 시뮬에서 빠진 칸의 비교 하나 때문에 상세 전체를 빼지 않게 리포트에 있는 칸만 남긴다.
  // 엔진 싱크 미달로 시뮬레이션하지 않은 맵(결정 51)의 맵 · 규칙 줄도 뺀다. 그 맵 싱크와 이유는 주의 문장에 남는다(배움주의)
  const 맵들 = new Set(결과들.map((r) => r.맵));
  const sim = 시뮬상세만들기(결과들, 실제들, 배움 && {
    ...배움, rules: 배움.rules.filter((r) => r.map === null || 맵들.has(r.map)), maps: 배움.maps.filter((m) => 맵들.has(m.map)), reference: 배움.reference.filter((r) => 키들.includes(r.stage)),
  });
  return 시뮬검사(sim, new Set(키들)) === null ? { sim } : {};
}

/**
 * 실제 플레이만 한 측정의 리포트 — 원래 리포트의 그 칸(맵 × 인원)에 actual 을 갈아 끼우고 주의 첫 문장을 지금 칸들로 다시 쓴다.
 * 상세가 없는 리포트(크기 상한으로 sim 을 뺀 것)는 갈아 끼울 칸이 없어 그대로다
 */
export function 실제덧붙이기(r: 펀QA리포트, 실제들: ReadonlyMap<string, 시뮬실제>): 펀QA리포트 {
  if (r.sim === undefined) return r;
  const cells = r.sim.cells.map((c) => {
    const 새 = 실제들.get(c.stage);
    // 플레이하지 못한(none) 다시 플레이가 앞에 플레이한 결과를 지우지 않게 한다 — PC 가 없거나 세션이 못 뜬 다시 플레이도 DONE 이라 지금 리포트가 된다
    return 새 === undefined || (새.result === 'none' && c.actual !== undefined && c.actual.result !== 'none') ? c : { ...c, actual: 새 };
  });
  const 모든실제 = cells.flatMap((c) => (c.actual === undefined ? [] : [{ 실제: c.actual, 클리어: c.reached >= c.waves, 넘김: c.reached }]));
  const 끝말 = '확인하지 않았습니다.';
  const 옛 = r.caveat ?? '';
  const 뒤 = 옛.startsWith('혼자(1P)') || 옛.startsWith('시뮬이 클리어') || 옛.startsWith('시뮬레이션 결과이고') ? 옛.slice(옛.indexOf(끝말) + 끝말.length).trimStart() : 옛;
  return { ...r, caveat: [실제글(모든실제), 뒤].filter((x) => x !== '').join(' ').slice(0, 1000), sim: { ...r.sim, cells } };
}

/** 실제 플레이한 칸 하나 — 클리어는 시뮬 최선이 클리어했나, 넘김은 시뮬 최선이 넘긴 웨이브 수 */
interface 플레이한칸 { 실제: 시뮬실제; 클리어: boolean; 넘김: number }

/**
 * 주의 첫 문장 — 칸마다 최선 작전으로 한 번 플레이한다. 시뮬이 클리어한 칸은 실제로도 클리어한 수, 클리어하지 못한 칸은 시뮬과 같은 웨이브에서 실패한 수를 센다(LEFT-F1-75).
 * 플레이한 곳이 없으면 시뮬 결과일 뿐이라고 적는다. 끝 문장은 실제덧붙이기가 앞 문장을 잘라 내는 표지라 셋 다 같게 둔다
 */
function 실제글(칸들: readonly 플레이한칸[]): string {
  const 한 = 칸들.filter((x) => x.실제.result !== 'none');
  if (한.length === 0) return '시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다.';
  const 깸 = 한.filter((x) => x.클리어);
  const 못 = 한.filter((x) => !x.클리어);
  const 깸수 = 깸.filter((x) => x.실제.result === 'clear').length;
  const 같음 = 못.filter((x) => x.실제.result === 'fail' && x.실제.reached === x.넘김).length;
  const 끝 = '나머지 칸은 시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다.';
  if (못.length === 0) return `시뮬이 클리어한 칸 ${깸.length}곳만 최선 작전으로 실제 한 번 플레이했고 그중 ${깸수}곳을 클리어했습니다. ${끝}`;
  if (깸.length === 0) return `시뮬이 클리어하지 못한 칸 ${못.length}곳만 최선 작전으로 실제 한 번 플레이했고 그중 ${같음}곳이 예측과 같은 웨이브에서 실패했습니다. ${끝}`;
  return `시뮬이 클리어한 칸 ${깸.length}곳 · 클리어하지 못한 칸 ${못.length}곳을 최선 작전으로 실제 한 번 플레이했습니다. 클리어한 칸은 ${깸수}곳을 클리어했고, 클리어하지 못한 칸은 ${같음}곳이 예측과 같은 웨이브에서 실패했습니다. ${끝}`;
}

/**
 * 주의의 실제 플레이 문장 다음 문장들 — 엔진 싱크 95% 미만이라 시뮬레이션하지 않은 맵 · 규칙 확인 측정을 못 한 이유 · 도우미 실력 가정 · 멀티 낙관(게임 규칙 배우기 2 · 3 · 결정 48 · 51).
 * 측정을 못 한 이유는 같은 이유끼리 맵 이름을 묶는다(모든 맵이 같은 이유인 때가 많다)
 */
export function 배움주의(배움: 시뮬배움 | undefined, 이름: (맵: string) => string, 몬테있음: boolean, 멀티: boolean): string[] {
  if (배움 === undefined) return [];
  const 모자람 = 배움.maps.flatMap((m) => (m.sync !== null && m.sync < 규칙확인값.문턱 ? [`${이름(m.map)} ${Math.round(m.sync * 100)}%`] : []));
  const 이유별 = new Map<string, string[]>();
  for (const m of 배움.maps) if (m.sync === null && m.why !== null) 이유별.set(m.why, [...(이유별.get(m.why) ?? []), 이름(m.map)]);
  const 못함 = 배움.hand.filter((h) => h.tries > 0 && h.ok === 0).map((h) => h.action);
  return [
    ...(모자람.length === 0 ? [] : [`엔진 싱크가 ${규칙확인값.문턱 * 100}% 미만이라 시뮬레이션 · 실제 플레이를 하지 않은 맵: ${모자람.join(' · ')}.`]),
    ...(못함.length === 0 ? [] : [`조작 도우미 수정 대상(측정에서 한 번도 되지 않은 행동): ${못함.join(' · ')}.`]),
    ...[...이유별].map(([왜, 맵들]) => `규칙 확인 측정을 하지 못한 맵 ${맵들.join(' · ')}: ${왜.replace(/[.。]$/, '')}.`),
    몬테있음 ? '' : '도우미 실력을 재지 못해 예상 클리어율 대신 최선 작전을 흔들어 낸 팀 비교 점수를 씁니다.',
    몬테있음 && 멀티 ? '2P 이상도 1P 측정에서 잰 도우미 실력을 써서 실제보다 낙관적일 수 있습니다(4인 실측에서 놓기가 된 비율이 1P 보다 크게 낮았습니다).' : '',
  ].filter((x) => x !== '');
}

/** 리포트 — 선택한 맵 순서 · 작은 인원부터. 이름 · 난이도는 서버와 같은 지도 선택지에서 */
/** 검사걸림 — 결과 · 기준선 검사에 걸린 곳. 측정을 실패로 닫지 않고 주의 둘째 문장에 앞 셋을 적는다(#16824). 지도글 — 게임 지도를 업데이트한 문장(결정 49). 주의는 1,000자에서 잘려 앞쪽에 둔다 */
export function 리포트만들기(결과들: readonly 맵결과[], 설: 설계, 맵이름: readonly 맵선택지[], 접두사: string, 실제들: ReadonlyMap<string, 시뮬실제> = new Map(), 배움?: 시뮬배움, 검사걸림: readonly string[] = [], 지도글 = ''): 펀QA리포트 {
  let n = 0;
  const 번호 = (): string => `${접두사}-FQ-${String((n += 1)).padStart(3, '0')}`;
  const 칸들 = 결과들.flatMap((r) => { const 맵 = 맵이름.find((m) => m.key === r.맵); return r.칸들.map((칸) => ({ 칸, 이름: 맵?.name ?? r.맵.replace(/^stage:/, ''), 난이도: 맵?.level ?? null })); });
  const 만든 = 칸들.map(({ 칸, 이름, 난이도 }) => ({ 칸, 이름, ...칸리포트(칸, 이름, 난이도, 번호, 설.설치물들.length === 0) }));
  // 견고성이 0% 로 반올림돼도 최선 팀이 이겼으면 이긴 칸이다 — cleared 로 가르지 않는다
  const 이긴 = 만든.filter((x) => x.이김);
  const 못이김 = 만든.filter((x) => !x.이김);
  const 몬테있음 = 칸들.some((x) => x.칸.몬테 !== null);
  const 근거 = 배움 === undefined ? '지도 값으로' : 몬테있음 ? '지도 값과 게임 규칙, 측정한 도우미 실력으로' : '지도 값과 게임 규칙으로';
  const 맵글 = (맵: string): string => 맵이름.find((m) => m.key === 맵)?.name ?? 맵.replace(/^stage:/, '');
  const 가장어려운 = 못이김.map((x) => ({ x, 배: x.칸.팀들.reduce<number | null>((a, t) => (t.배수 === null || t.건너뜀 !== undefined ? a : a === null ? t.배수 : Math.min(a, t.배수)), null) })).sort((a, b) => (b.배 ?? 999) - (a.배 ?? 999))[0];
  return 상한맞추기({
    summary: [
      `맵 ${결과들.length}곳 × 인원 ${new Set(칸들.map((x) => x.칸.인원)).size}개(${칸들.length}칸)를 ${근거} 시뮬레이션했습니다. 클리어하는 팀 구성이 있는 칸 ${이긴.length} · 없는 칸 ${못이김.length}입니다.`,
      ...(가장어려운 === undefined ? [] : [`난이도 곡선(Difficulty Curve)에서 가장 높은 칸은 ${가장어려운.x.이름} ${가장어려운.x.칸.인원}P 로 요구 전력이 ${배글(가장어려운.배)}입니다.`]),
    ].join(' '),
    caveat: [
      실제글(결과들.flatMap((r) => r.칸들.flatMap((칸) => {
        const 실제 = 실제들.get(`${r.맵}@${칸.인원}P`);
        return 실제 === undefined || 칸.최선 === null ? [] : [{ 실제, 클리어: 칸.최선.이김, 넘김: 칸.최선.이김 ? 칸.웨이브수 : 칸.최선.웨이브.length }];
      }))),
      ...(검사걸림.length === 0 ? [] : [`결과 · 기준선 검사에 걸린 곳 ${검사걸림.length}건이라 그 칸 값은 믿기 어렵습니다: ${검사걸림.slice(0, 3).join(' / ')}${검사걸림.length > 3 ? ' 외' : ''}.`]),
      ...(지도글 === '' ? [] : [지도글]),
      ...배움주의(배움, 맵글, 몬테있음, 칸들.some((x) => x.칸.인원 > 1)),
      몬테있음 ? `플레이 횟수는 최선 작전을 측정한 도우미 실력으로 실행한 몬테카를로 횟수(${탐색값.몬테}번), 클리어 횟수는 그중 클리어한 횟수입니다.` : `플레이 횟수는 시뮬 횟수(팀 비교 점수 시험 ${탐색값.견고수}번), 클리어 횟수는 그중 클리어한 횟수입니다.`,
      ...설.가정.map((g) => `가정: ${g}`),
    ].join(' ').slice(0, 1000),
    stages: 만든.map((x) => x.줄),
    items: 만든.flatMap((x) => x.항목),
    ...상세(결과들, 만든.map((x) => x.줄.key), 실제들, 배움),
  });
}
