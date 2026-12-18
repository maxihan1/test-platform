// [PRD 관리 › 기능 그래프]의 순수 계산 — 요구사항 표와 지도 ① 로 나무(애플리케이션 → 기능 묶음 → 요구사항 → 케이스)를 세우고, 지금 보이는 마디 · 선 · 라벨을 낸다
// 판정은 추적표와 같은 함수(prd/trace.ts)를 탄다 — 따로 세면 그래프와 요구사항 목록의 Pass · Fail 이 갈린다. 기능 묶음의 자리는 prdGraphForce.ts 가 정한다

import type { ItemStatus, PrdItem } from '@platform/kit/types';

import { 요구판정, 추적하기, 케이스판정, type 결과읽기, type 덮는케이스 } from '../prd/trace.js';

/** NONE — 테스트가 확인해 주지 못하는 요구사항. 케이스가 하나도 없거나(미작성) 케이스가 전부 못 읽음이다(미커버). null — 실행 보기 권한이 없어 판정을 못 읽었다 */
export type 마디판정 = ItemStatus | 'NONE' | null;

export interface 케이스마디 {
  tcId: string;
  /** 지도 ① 의 축(정상 · 경계 · 예외 · UI · 미션) — 라벨 앞에 선다. 축이 여럿이면 처음 것 */
  축: string;
  판정: 마디판정;
}

export interface 요구마디 {
  reqId: string;
  text: string;
  판정: 마디판정;
  케이스: 케이스마디[];
}

export interface 묶음마디 {
  이름: string;
  요구: 요구마디[];
  /** Fail 요구사항 수 — 이름 곁에 `Fail N` 으로 적는다. 접어 둔 채로도 어디가 Fail 인지 보인다 */
  실패: number;
  /** 접힌 마디 안에 적는 수(+N) — 펼치면 나오는 요구사항과 케이스 마디 수다 */
  항목: number;
}

/** 기능 묶음은 요구사항 표에 처음 나온 차례 그대로다 — 요구사항 목록의 왼쪽 목차와 같은 차례여야 둘을 오가며 찾는다 */
export function 나무세우기(items: PrdItem[], cases: Record<string, 덮는케이스[]>, 결과: 결과읽기 | null): 묶음마디[] {
  const 묶음들 = new Map<string, 묶음마디>();
  for (const x of items) {
    const 덮는 = cases[x.reqId] ?? [];
    // 지도 ① 은 (번호, 케이스, 축)이 한 줄이라 같은 케이스가 축마다 다시 온다
    const 고유 = [...new Map([...덮는].reverse().map((c) => [c.tcId, c])).values()].reverse();
    const 셈 = 추적하기(덮는, 결과).결과;
    // 전부 못 읽음이면 요구판정이 null 이다 — 요구사항 목록 · 추적표 엑셀이 미커버로 보이는 줄이라 여기서도 커버로 그리지 않는다
    const 판정: 마디판정 = 고유.length === 0 ? 'NONE' : 셈 === null ? null : (요구판정(셈) ?? 'NONE');
    const 묶음 = 묶음들.get(x.feature) ?? { 이름: x.feature, 요구: [], 실패: 0, 항목: 0 };
    묶음.요구.push({
      reqId: x.reqId,
      text: x.text,
      판정,
      케이스: 고유.map((c) => ({ tcId: c.tcId, 축: c.axis, 판정: 결과 === null ? null : 케이스판정(c.platforms.map((p) => 결과(c.tcId, p))) })),
    });
    if (판정 === 'FAIL') 묶음.실패 += 1;
    묶음.항목 += 1 + 고유.length;
    묶음들.set(x.feature, 묶음);
  }
  return [...묶음들.values()];
}

export type 마디종류 = 'app' | 'feature' | 'req' | 'case';

/** 지금 그리는 마디 하나. 키는 `app` · `f:<기능 묶음 이름>` · 요구사항 번호 · `<요구사항 번호>/<TC ID>` 다 */
export interface 보이는마디 {
  id: string;
  종류: 마디종류;
  부모: string | null;
}

/** 접힌 묶음의 요구사항 · 케이스는 내지 않는다. 차례는 부모가 자식보다 먼저다 — 이어진 마디를 한 번 훑어 모은다 */
export function 보이는마디들(묶음들: 묶음마디[], 펼친: ReadonlySet<string>): 보이는마디[] {
  const 마디들: 보이는마디[] = [{ id: 'app', 종류: 'app', 부모: null }];
  for (const f of 묶음들) {
    const 묶음id = `f:${f.이름}`;
    마디들.push({ id: 묶음id, 종류: 'feature', 부모: 'app' });
    if (!펼친.has(f.이름)) continue;
    for (const r of f.요구) {
      마디들.push({ id: r.reqId, 종류: 'req', 부모: 묶음id });
      for (const c of r.케이스) 마디들.push({ id: `${r.reqId}/${c.tcId}`, 종류: 'case', 부모: r.reqId });
    }
  }
  return 마디들;
}

export const 반지름: Record<마디종류, number> = { app: 22, feature: 16, req: 7, case: 5 };
/** 원 끝에서 라벨까지의 틈 */
export const 라벨틈 = 5;
const 줄높이 = 16;
// 한 단에 세우는 줄 수의 상한 — 넘으면 옆 단으로 넘긴다. 한 줄로만 세우면 요구사항이 많은 묶음이 화면 몇 장 높이가 된다
const 단높이 = 48;
const 단사이 = 28;
// 단의 왼쪽 끝에서 잰 마디 자리 — 케이스는 제 요구사항 아래에 한 칸 들여 선다. 첫 단은 묶음 마디에서 선이 뻗을 자리만큼 더 띄운다
const 줄자리 = { req: 16, case: 40 } as const;
const 첫단띄움 = 48;

/** 펼친 기능 묶음 옆에 서는 줄 하나. 자리는 묶음 가운데에서 오른쪽으로 잰 값이다 — 묶음이 왼쪽에 있으면 화면이 좌우를 뒤집어 그린다 */
export interface 덩이줄 {
  id: string;
  종류: 'req' | 'case';
  x: number;
  y: number;
}

export interface 덩이 {
  줄: Map<string, 덩이줄>;
  /** 묶음 가운데에서 가장 긴 라벨 끝까지 */
  폭: number;
  높이: number;
}

/**
 * 펼친 기능 묶음의 요구사항 · 케이스를 줄 맞춰 세운다. 요구사항 한 줄, 그 아래에 그 요구사항의 케이스가 한 줄씩이다.
 * 자유 배치에 맡기면 요구사항 문장이 길어 라벨이 서로 가린다 — 줄을 맞추면 한 줄에 하나라 다 읽힌다
 */
export function 덩이놓기(f: 묶음마디, 라벨폭: (id: string) => number): 덩이 {
  // 요구사항과 그 케이스는 같은 단에 둔다 — 단이 갈리면 어느 요구사항의 케이스인지 안 보인다
  const 단들: { id: string; 종류: 'req' | 'case' }[][] = [[]];
  for (const r of f.요구) {
    const 무리 = [{ id: r.reqId, 종류: 'req' as const }, ...r.케이스.map((c) => ({ id: `${r.reqId}/${c.tcId}`, 종류: 'case' as const }))];
    const 끝단 = 단들[단들.length - 1]!;
    if (끝단.length > 0 && 끝단.length + 무리.length > 단높이) 단들.push(무리);
    else 끝단.push(...무리);
  }
  const 줄 = new Map<string, 덩이줄>();
  let 시작 = 첫단띄움;
  for (const 단 of 단들) {
    let 단폭 = 0;
    단.forEach((것, i) => {
      const x = 시작 + 줄자리[것.종류];
      줄.set(것.id, { ...것, x, y: (i - (단.length - 1) / 2) * 줄높이 });
      단폭 = Math.max(단폭, 줄자리[것.종류] + 반지름[것.종류] + 라벨틈 + 라벨폭(것.id));
    });
    시작 += 단폭 + 단사이;
  }
  return { 줄, 폭: 시작 - 단사이, 높이: Math.max(...단들.map((단) => 단.length)) * 줄높이 };
}

/** 라벨이 서로 덜 가리게 끝을 줄인다. 전체 글은 마디 설명(title)에 있다 */
export const 긴이름 = (글: string, 최대: number): string => (글.length > 최대 ? `${글.slice(0, 최대 - 1)}…` : 글);

/** 케이스 라벨은 축과 이름이다("정상: 로그인하면 홈으로 이동한다"). 이름을 아직 못 받았으면 TC ID 를 적는다 */
export const 케이스라벨 = (축: string, 이름: string | undefined, tcId: string): string => `${축}: ${이름 ?? tcId}`;

/** 그래프 헤더 부제에 적는 수 — 케이스는 요구사항 여럿을 덮어도 한 번만 센다 */
export function 그래프셈(묶음들: 묶음마디[]): { 묶음: number; 요구: number; 케이스: number } {
  const 요구들 = 묶음들.flatMap((f) => f.요구);
  return { 묶음: 묶음들.length, 요구: 요구들.length, 케이스: new Set(요구들.flatMap((r) => r.케이스.map((c) => c.tcId))).size };
}
