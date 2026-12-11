// 여러 캐릭터 시뮬 — 캐릭터마다 작전 · 담당 자리 · 자리 후보로 같은 세계에서 행동한다. sim.ts 돌리기를 캐릭터 배열로 넓힌 것이고 재현 · 예상 값 · 아이템 · 회복은 없다 (도메인/게임-플레이 "fun QA 작성" "시뮬 엔진" · 결정 47)
import { 긴급, 먹일것, 반응행동 } from './habit.js';
import { 거리, 걷기시작, 걷는자리, type 걷는중, 겹친길이, 만날자리, 원안길이, 지킬자리, 칠적 } from './simGeo.js';
import type { 모델, 규칙, 상태이름, 행동종류, 점, 행동, 시뮬결과 } from './simInput.js';
import { 세계만들기 } from './world.js';

const 칸초 = 0.1;
const 최대초 = 3600;
const 맞나 = (a: number, 비: string, b: number): boolean => (비 === '>=' ? a >= b : 비 === '<=' ? a <= b : 비 === '>' ? a > b : 비 === '<' ? a < b : a === b);
const 둥 = (v: number): number => Math.round(v * 10) / 10;

export interface 캐릭터작전 {
  종류: string;
  걷기속도: number;
  공격: { 사거리: number; 공격력: number; 간격: number };
  정책: readonly 규칙[];
  /** 지킬 자리 — 이동 · 공격 반경 · 자리 무게의 기준. 없으면 세계수 */
  담당?: 점;
  줍기순서: string;
  자리무게: number;
  자리후보?: 점[];
  /** 키우기 값에 곱하는 배율 — 그 캐릭터가 싸게 키우는 게임(CAT 캣피 0.8). 없으면 1. 실제로 내는 값은 세계 코드가 센다 */
  값배?: number;
}
interface 할일 { 도착초: number; 끝초: number; 자리: 점; 기록: 행동; 효과: () => boolean; 노림?: number }
type 계획된 = Omit<할일, '도착초' | '끝초'> & { 가능초?: number; 손초?: number };
interface 캣 { c: 캐릭터작전; 자리: 점; 할: 할일 | null; 앞행동: string; 쿨로건넘: boolean; 걷는?: 걷는중 | null }

export type 여럿결과 = Omit<시뮬결과, '예상' | '행동기록'> & { 행동기록: (행동 & { 누구: number })[] };

/** 캐릭터 하나만 넣으면 1P 다. 재화함께면 세계 코드가 재화를 팀이 같이 쓴다(세계가 모델 재화함께를 읽는다) */
export function 돌리기여럿(m0: 모델, 캐릭터들: readonly 캐릭터작전[], 재화함께 = false): 여럿결과 {
  const m: 모델 = { ...m0, 팀: 캐릭터들.map((c) => ({ 종류: c.종류, 공격: c.공격 })), 재화함께 };
  const 세 = 세계만들기(m);
  const 캣들: 캣[] = 캐릭터들.map((c) => ({ c, 자리: m.시작?.자리 ?? m.캐릭터.자리, 할: null, 앞행동: '', 쿨로건넘: false }));
  let 지금 = 0;
  const 기록: 여럿결과['행동기록'] = [];
  let 읽은: { 판?: ReturnType<typeof 세.읽기>; 적?: ReturnType<typeof 세.적들>; 탑?: ReturnType<typeof 세.설치물들>; 떨?: ReturnType<typeof 세.떨어진> } = {};
  const 바뀜 = (): void => void (읽은 = {});
  const 판 = () => (읽은.판 ??= 세.읽기());
  const 적들 = () => (읽은.적 ??= 세.적들());
  const 탑들 = () => (읽은.탑 ??= 세.설치물들());
  const 떨어진 = () => (읽은.떨 ??= 세.떨어진());
  const 한다 = (f: () => boolean): (() => boolean) => () => { const r = f(); 바뀜(); return r; };
  const 덮음표 = new Map<string, number>();
  const 덮음 = (p: 점, 사거리: number): number => {
    const 키 = `${p[0]},${p[1]},${사거리}`;
    const 앞 = 덮음표.get(키);
    if (앞 !== undefined) return 앞;
    const v = Object.values(m.길).reduce((a, 길) => a + 원안길이(길, { 중심: p, 반지름: 사거리 }), 0);
    덮음표.set(키, v);
    return v;
  };
  const 둘레적 = (p: 점, r: number) => 적들().filter((e) => 거리([e.x, e.z], p) <= r);
  const 손초 = (무엇: string): number => m.손.종류별?.[무엇 as 행동종류] ?? m.손.행동초;
  // 다른 캐릭터가 지금 노리는 적 — 같은 적을 둘이 쫓지 않게
  const 남노림 = (나: 캣): Set<number> => new Set(캣들.filter((x) => x !== 나 && x.할?.노림 !== undefined).map((x) => x.할!.노림!));

  const 상태 = (나: 캣, 이름: 상태이름, 반경 = 0): number => {
    const 기준 = 나.c.담당 ?? m.지킬것.자리;
    switch (이름) {
      case '지킬것체력': return 판().지킬것;
      case '지킬것비율': return 판().지킬것 / m.지킬것.체력;
      case '재화': return 판().재화;
      case '캐릭터체력비율': return 판().캐체력비율;
      case '웨이브': return 판().웨이브;
      case '지킬것둘레적수': return 둘레적(기준, 반경).length;
      case '캐릭터둘레적수': return 둘레적(나.자리, 반경).length;
      case '캐릭터둘레재화수': return 떨어진().filter((d) => 거리([d.x, d.z], 나.자리) <= 반경).length;
      case '지킬것가까운적거리': return Math.min(Infinity, ...적들().map((e) => 거리([e.x, e.z], 기준)));
      case '유지최저비율': return Math.min(1, ...탑들().filter((t) => t.유지중).map((t) => t.유지 / m.설치물종류[t.종류]!.유지!.체력));
    }
  };

  const 계획 = (나: 캣, r: 규칙, t: number): 계획된 | null => {
    const { 무엇, 대상, 반경 } = r.행동;
    const 재화 = 판().재화;
    const 캐자리 = 나.자리;
    const 기준 = 나.c.담당 ?? m.지킬것.자리;
    const 기 = (자: 점): 행동 => ({ 초: t, 행동: 무엇, ...(대상 === undefined ? {} : { 대상 }), 자리: [둥(자[0]), 둥(자[1])] });
    if (무엇 === '놓기') {
      const 첫 = m.설치물종류[대상!]!.레벨[0]!;
      if (재화 < 첫.값) return null;
      // 같은 종류가 이미 커버한 길은 뺀다(sim.ts 놓기와 같다)
      // 유지가 다해 멈춘 식물은 커버로 안 센다 · 레벨은 모델 범위 안으로(세계 코드가 주는 값이라)
      const 레벨들 = m.설치물종류[대상!]!.레벨;
      const 덮개 = 탑들().filter((x) => x.종류 === 대상 && !(x.유지중 && (x.유지 ?? 1) <= 0)).map((x) => ({ 중심: [x.x, x.z] as 점, 반지름: 레벨들[Math.max(0, Math.min(x.레벨, 레벨들.length - 1))]!.사거리 }));
      const 남은덮음 = (p: 점): number => 덮음(p, 첫.사거리) - Object.values(m.길).reduce((a, 길) => a + 겹친길이(길, { 중심: p, 반지름: 첫.사거리 }, 덮개), 0);
      const 고른 = (나.c.자리후보 ?? m.자리후보).filter((p) => 세.놓을수있나(대상!, p[0], p[1])).map((p) => ({ p, 덮: 남은덮음(p) - 나.c.자리무게 * 거리(p, 기준) })).sort((a, b) => b.덮 - a.덮)[0];
      if (고른 === undefined) return null;
      return { 자리: 고른.p, 기록: { ...기(고른.p), 값: 첫.값 }, 효과: 한다(() => 세.놓기(대상!, 고른.p[0], 고른.p[1], false)) };
    }
    if (무엇 === '먹이') {
      const 먹 = m.설치물종류[대상!]!.유지!.먹이!;
      const 고른 = 탑들().filter((x) => x.종류 === 대상 && x.유지중 && x.유지 < m.설치물종류[x.종류]!.유지!.체력).sort((a, b) => a.유지 - b.유지 || 거리([a.x, a.z], 캐자리) - 거리([b.x, b.z], 캐자리))[0];
      if (고른 === undefined || 재화 < 먹.값) return null;
      return { 자리: [고른.x, 고른.z], 기록: { ...기([고른.x, 고른.z]), 값: 먹.값 }, 손초: 먹.초, 효과: 한다(() => 세.먹이(고른.번호)) };
    }
    if (무엇 === '키우기') {
      const 종 = m.설치물종류[대상!]!;
      const 먼저 = r.행동.고르기 === undefined ? 0 : r.행동.고르기 === '높은' ? -1 : 1;
      const 고른 = 탑들().filter((x) => x.종류 === 종.이름 && x.레벨 + 1 < 종.레벨.length && 종.레벨[x.레벨 + 1]!.값 * (나.c.값배 ?? 1) <= 재화).sort((a, b) => 먼저 * (a.레벨 - b.레벨) || 덮음([b.x, b.z], 종.레벨[b.레벨 + 1]!.사거리) - 덮음([a.x, a.z], 종.레벨[a.레벨 + 1]!.사거리) || 거리([a.x, a.z], 캐자리) - 거리([b.x, b.z], 캐자리))[0];
      if (고른 === undefined) return null;
      return { 자리: [고른.x, 고른.z], 기록: { ...기([고른.x, 고른.z]), 값: 종.레벨[고른.레벨 + 1]!.값 }, 효과: 한다(() => 세.키우기(고른.번호)) };
    }
    if (무엇 === '줍기') {
      if (r.행동.자리 !== undefined) return { 자리: r.행동.자리, 기록: 기(r.행동.자리), 효과: 한다(() => 세.줍기(나.자리[0], 나.자리[1])) };
      const 고른 = 떨어진().filter((d) => 반경 === undefined || 거리([d.x, d.z], 캐자리) <= 반경).sort((a, b) => 거리([a.x, a.z], 캐자리) - 거리([b.x, b.z], 캐자리))[0];
      if (고른 === undefined) return null;
      return { 자리: [고른.x, 고른.z], 기록: 기([고른.x, 고른.z]), 효과: 한다(() => 세.줍기(나.자리[0], 나.자리[1])) };
    }
    if (무엇 === '이동') {
      const 곳 = r.행동.자리 ?? 나.c.담당 ?? 지킬자리(m.지킬것.자리, 캐자리, () => true);
      return 곳 === null || 거리(곳, 캐자리) < 0.5 ? null : { 자리: 곳, 기록: 기(곳), 효과: () => true };
    }
    if (무엇 !== '공격') return null;
    const 사거리 = 나.c.공격.사거리;
    const 빼기 = 남노림(나);
    // 공격은 도착할 때의 적 자리로 간다 — 세계에 앞자리가 있을 때만(simGeo 만날자리)
    const 앞자리 = 세.앞자리?.bind(세);
    const 앞 = (e: { 번호: number; x: number; z: number }): 점 =>
      앞자리 === undefined ? [e.x, e.z] : 만날자리([e.x, e.z], (초) => 앞자리(e.번호, 초), (p) => Math.max(0, 거리(캐자리, p) - 사거리 * 0.9) / 나.c.걷기속도 + 손초('공격'));
    // 길 끝에 가까운 넷만 앞자리를 묻는다(세계 코드 호출이 비싸다 · 칠적도 남은 순으로 첫 적을 고른다)
    const 후보들 = (반경 === undefined ? 적들() : 둘레적(기준, 반경)).filter((e) => !빼기.has(e.번호)).sort((x, y) => x.남은 - y.남은).slice(0, 4);
    const 고른 = 칠적(후보들.map((e) => ({ ...e, 자리: 앞(e) })), 캐자리, 사거리, () => true);
    if (고른 === null) return null;
    const { 적: 후보, 설자리 } = 고른;
    if (세.쿨('공격') > t + 거리(캐자리, 설자리) / 나.c.걷기속도 + 손초('공격')) return (나.쿨로건넘 = true), null;
    return { 자리: 설자리, 기록: 기(설자리), 가능초: 세.쿨('공격'), 노림: 후보.번호, 효과: 한다(() => 세.공격(후보.번호, 지금, 나.자리[0], 나.자리[1])) };
  };

  const 습관 = (무엇: 행동종류, 덧: Partial<규칙['행동']> = {}): 규칙 => ({ 조건: [], 행동: { 무엇, ...덧 } });
  const 고를차례 = (나: 캣): readonly 규칙[] => {
    const 정책 = 나.c.정책;
    const 먹 = 정책.some((r) => r.행동.무엇 === '먹이' || r.행동.무엇 === '놓기') ? 먹일것(탑들().filter((t) => t.유지중).map((t) => ({ 종류: t.종류, 자리: [t.x, t.z] as 점, 비율: t.유지 / m.설치물종류[t.종류]!.유지!.체력 })), (k) => m.설치물종류[k]?.유지?.먹이?.값, 판().재화, 나.자리) : null;
    const 줍나 = 정책.some((r) => r.행동.무엇 === '줍기');
    const 바닥 = 떨어진().map((d) => [d.x, d.z] as 점);
    const 사이 = 세.결과().웨이브.length >= 판().웨이브;
    // 첫 자리만 쓴다 — 웨이브 사이면 가장 가까운 재화, 웨이브 중이면 가까운 30덩이 가운데 묶음 점수(덩이 수 ÷ (거리+1))가 가장 큰 묶음에서 가장 가까운 것
    let 다음줍기: 점 | undefined;
    if (줍나 && 바닥.length > 0) {
      const 가까이 = [...바닥].sort((a, b) => 거리(a, 나.자리) - 거리(b, 나.자리));
      if (사이) 다음줍기 = 가까이[0];
      else {
        let 최고 = -1;
        for (const p of 가까이.slice(0, 30)) {
          const 묶음 = 가까이.filter((q) => 거리(p, q) <= 3);
          const 점 = 묶음.length / (거리(나.자리, p) + 1);
          if (점 > 최고) { 최고 = 점; 다음줍기 = 묶음.sort((a, b) => 거리(a, 나.자리) - 거리(b, 나.자리))[0]; }
        }
      }
    }
    if (먹 === null && 다음줍기 === undefined) return 정책;
    const 줍기 = 다음줍기 === undefined ? [] : [습관('줍기', { 자리: 다음줍기 })];
    const 차례: 규칙[] = [...(먹 === null ? [] : [습관('먹이', { 대상: 먹.종류 })]), ...(사이 ? 줍기 : [])];
    if (긴급(적들().map((e) => [e.x, e.z] as 점), m.지킬것.자리)) 차례.push(...정책.filter((r) => 반응행동.has(r.행동.무엇)));
    if (나.c.줍기순서 === '공격먼저' && 줍기.length > 0) {
      const i = 정책.findIndex((r) => r.행동.무엇 === '이동');
      return [...차례, ...(i < 0 ? [...정책, ...줍기] : [...정책.slice(0, i), ...줍기, ...정책.slice(i)])];
    }
    let 넣음 = false;
    for (const r of 정책) {
      if (!반응행동.has(r.행동.무엇) || 줍기.length === 0) 차례.push(r);
      else if (!넣음) { 차례.push(...줍기); 넣음 = true; }
    }
    if (!넣음) 차례.push(...줍기);
    return 차례;
  };

  for (let n = 0; n * 칸초 <= 최대초; n += 1) {
    지금 = Math.round(n * 칸초 * 1000) / 1000;
    // 세계에는 수 · 글자만 넘긴다 — 배열을 그대로 주면 그 객체의 constructor 를 타고 샌드박스 밖으로 나간다(world.ts 복사와 같은 이유)
    // 걷는 중이면 길 위 자리로 — 세계가 그 자리 둘레 바닥 재화를 줍는다(sim.ts 와 같다)
    for (const 나 of 캣들) if (나.걷는) 나.자리 = 걷는자리(나.걷는, 지금);
    세.자리들?.(JSON.stringify(캣들.map((x) => x.자리)));
    세.흘리기(지금, 캣들[0]!.자리[0], 캣들[0]!.자리[1]);
    바뀜();
    캣들.forEach((나, k) => {
      세.캐릭터?.(k);
      바뀜();
      if (나.할 === null) {
        let 고른: 계획된 | null = null;
        나.쿨로건넘 = false;
        for (const r of 고를차례(나)) {
          if (나.쿨로건넘 && r.행동.무엇 === '이동') continue;
          고른 = r.조건.every((c) => 맞나(상태(나, c.값, c.반경), c.비교, c.기준 as number)) ? 계획(나, r, 지금) : null;
          if (고른 !== null) break;
        }
        if (고른 !== null) {
          const 도착 = 지금 + 거리(나.자리, 고른.자리) / 나.c.걷기속도;
          나.걷는 = 도착 > 지금 ? 걷기시작(undefined, 나.자리, 고른.자리, 지금, 도착) : null;
          const 든손 = 고른.기록.행동 === '줍기' && 나.앞행동 === '줍기' ? 0 : Math.max(손초(고른.기록.행동), 고른.손초 ?? 0);
          나.할 = { 도착초: 도착, 끝초: Math.max(도착 + 든손, 고른.가능초 ?? 0), 자리: 고른.자리, 기록: 고른.기록, 효과: 고른.효과, ...(고른.노림 === undefined ? {} : { 노림: 고른.노림 }) };
        }
      }
      if (나.할 !== null && 지금 >= 나.할.도착초) [나.자리, 나.걷는] = [나.할.자리, null];
      if (나.할 !== null && 지금 >= 나.할.끝초) {
        const 됨 = 나.할.효과();
        기록.push({ ...나.할.기록, 도착초: 둥(나.할.도착초), 끝초: 둥(지금), 됨, 누구: k });
        [나.앞행동, 나.할] = [나.할.기록.행동, null];
      }
    });
    const 끝 = 세.끝내기(지금);
    바뀜();
    if (끝 !== null) {
      const 결과 = 세.결과();
      return 끝 === '이김' ? { 이김: true, 웨이브: 결과.웨이브, 행동기록: 기록 } : { 이김: false, 웨이브: 결과.웨이브, 짐: 결과.짐!, 행동기록: 기록 };
    }
  }
  const 결과 = 세.결과();
  return { 이김: false, 웨이브: 결과.웨이브, 짐: { 웨이브: 결과.지금웨이브, 초: 최대초, 새어나간체력: 0, 쥔재화: 0, 시간넘음: true }, 행동기록: 기록 };
}
