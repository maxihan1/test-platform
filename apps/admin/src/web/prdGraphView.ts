// [PRD 관리 › 기능 그래프]의 순수 계산 — 요구사항 표와 지도 ① 로 나무(애플리케이션 → 기능 묶음 → 요구사항 → 케이스)를 세우고 둥근 배치 좌표를 낸다
// 판정은 추적표와 같은 함수(prd/trace.ts)를 탄다 — 따로 세면 그래프와 요구사항 목록의 Pass · Fail 이 갈린다

import type { ItemStatus, PrdItem } from '@platform/kit/types';

import { 요구판정, 추적하기, 케이스판정, type 결과읽기, type 덮는케이스 } from '../prd/trace.js';

/** NONE — 테스트가 확인해 주지 못하는 요구사항. 케이스가 하나도 없거나(미작성) 케이스가 전부 못 읽음이다(미커버). null — 실행 보기 권한이 없어 판정을 못 읽었다 */
export type 마디판정 = ItemStatus | 'NONE' | null;

export interface 케이스마디 {
  tcId: string;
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
  /** 접힌 마디 곁에 적는 Fail 요구사항 수 — 접어 둔 채로도 어디가 실패인지 보인다 */
  실패: number;
}

/** 기능 묶음은 요구사항 표에 처음 나온 차례 그대로다 — 요구사항 목록의 왼쪽 목차와 같은 차례여야 둘을 오가며 찾는다 */
export function 나무세우기(items: PrdItem[], cases: Record<string, 덮는케이스[]>, 결과: 결과읽기 | null): 묶음마디[] {
  const 묶음들 = new Map<string, 묶음마디>();
  for (const x of items) {
    const 덮는 = cases[x.reqId] ?? [];
    // 지도 ① 은 (번호, 케이스, 축)이 한 줄이라 같은 케이스가 축마다 다시 온다
    const 고유 = [...new Map(덮는.map((c) => [c.tcId, c])).values()];
    const 셈 = 추적하기(덮는, 결과).결과;
    // 전부 못 읽음이면 요구판정이 null 이다 — 요구사항 목록 · 추적표 엑셀이 미커버로 보이는 줄이라 여기서도 커버로 그리지 않는다
    const 판정: 마디판정 = 고유.length === 0 ? 'NONE' : 셈 === null ? null : (요구판정(셈) ?? 'NONE');
    const 묶음 = 묶음들.get(x.feature) ?? { 이름: x.feature, 요구: [], 실패: 0 };
    묶음.요구.push({
      reqId: x.reqId,
      text: x.text,
      판정,
      케이스: 고유.map((c) => ({ tcId: c.tcId, 판정: 결과 === null ? null : 케이스판정(c.platforms.map((p) => 결과(c.tcId, p))) })),
    });
    if (판정 === 'FAIL') 묶음.실패 += 1;
    묶음들.set(x.feature, 묶음);
  }
  return [...묶음들.values()];
}

export interface 자리 {
  x: number;
  y: number;
  /** 라벨을 바깥으로 눕히는 각도(도). 왼쪽 반은 뒤집어 글자가 거꾸로 서지 않는다 */
  각: number;
  왼쪽: boolean;
}

export interface 배치 {
  /** 키는 `f:<기능 묶음 이름>` · 요구사항 번호 · `<요구사항 번호>/<TC ID>` 다. 접힌 묶음의 요구사항 · 케이스는 없다 */
  자리: Map<string, 자리>;
  /** 가장 바깥 고리의 반지름 — 화면에 맞출 때 쓴다 */
  반지름: number;
}

// 접힌 기능 묶음은 마디가 크고 이름이 길어 잎 2.2건 자리를 쓴다
const 묶음무게 = 2.2;
// 바깥 고리에서 이웃한 잎 사이 호의 길이 — 눕힌 라벨(11px)이 서로 안 덮는 최소 간격
const 잎간격 = 15;
const 안쪽고리 = 190;
const 고리사이 = { 요구: 170, 케이스: 130 } as const;

/**
 * 둥근 나무 배치. 잎(접힌 묶음 · 케이스 · 케이스 없는 요구사항)에 각도를 차례로 나눠 주고 안쪽 마디는 자식들의 가운데 각도에 세운다.
 * 잎이 늘면 고리를 키운다 — 고리를 그대로 두면 다 펼쳤을 때 마디와 라벨이 서로 덮는다
 */
export function 배치하기(묶음들: 묶음마디[], 펼친: ReadonlySet<string>): 배치 {
  const 잎수 = (r: 요구마디) => Math.max(1, r.케이스.length);
  const 잎합 = (f: 묶음마디) => f.요구.reduce((합, r) => 합 + 잎수(r), 0);
  // 펼친 묶음도 접힌 묶음만큼은 자리를 받는다 — 요구사항이 한두 건뿐인 묶음이 이어지면 묶음 마디(지름 30px)와 이름이 서로 가린다
  const 무게 = (f: 묶음마디) => (펼친.has(f.이름) ? Math.max(묶음무게, 잎합(f)) : 묶음무게);
  const 전체 = 묶음들.reduce((합, f) => 합 + 무게(f), 0);
  const 단위 = 전체 === 0 ? 0 : (2 * Math.PI) / 전체;
  const 고리1 = Math.max(안쪽고리, (잎간격 * 전체) / (2 * Math.PI));
  const 고리2 = 고리1 + 고리사이.요구;
  const 고리3 = 고리2 + 고리사이.케이스;
  // 맨 위(-90도)에서 시계 방향으로 돈다
  const 놓기 = (반지름: number, 각: number): 자리 => {
    const 라디안 = 각 - Math.PI / 2;
    const 도 = (라디안 * 180) / Math.PI;
    const 왼쪽 = Math.cos(라디안) < 0;
    return { x: 반지름 * Math.cos(라디안), y: 반지름 * Math.sin(라디안), 각: 왼쪽 ? 도 + 180 : 도, 왼쪽 };
  };

  const 자리 = new Map<string, 자리>();
  let 쌓인 = 0;
  let 펼친것있나 = false;
  for (const f of 묶음들) {
    const 시작 = 쌓인;
    const 몫 = 무게(f);
    if (펼친.has(f.이름)) {
      펼친것있나 = true;
      // 잎이 받은 자리보다 적으면 가운데로 모은다 — 묶음 마디 바로 바깥에 선다
      let 잎자리 = 시작 + (몫 - 잎합(f)) / 2;
      for (const r of f.요구) {
        const 요구시작 = 잎자리;
        for (const c of r.케이스) {
          자리.set(`${r.reqId}/${c.tcId}`, 놓기(고리3, (잎자리 + 0.5) * 단위));
          잎자리 += 1;
        }
        if (r.케이스.length === 0) 잎자리 += 1;
        자리.set(r.reqId, 놓기(고리2, ((요구시작 + 잎자리) / 2) * 단위));
      }
    }
    쌓인 = 시작 + 몫;
    자리.set(`f:${f.이름}`, 놓기(고리1, (시작 + 몫 / 2) * 단위));
  }
  return { 자리, 반지름: 펼친것있나 ? 고리3 : 고리1 };
}

/** 그래프 헤더 부제에 적는 수 — 케이스는 요구사항 여럿을 덮어도 한 번만 센다 */
export function 그래프셈(묶음들: 묶음마디[]): { 묶음: number; 요구: number; 케이스: number } {
  const 요구들 = 묶음들.flatMap((f) => f.요구);
  return { 묶음: 묶음들.length, 요구: 요구들.length, 케이스: new Set(요구들.flatMap((r) => r.케이스.map((c) => c.tcId))).size };
}
