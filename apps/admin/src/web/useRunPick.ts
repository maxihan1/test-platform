// 목록에서 여러 건을 골라 실행을 거는 흐름 (SPEC §8.10). 그리는 일은 CaseList 가 한다
//
// 고른 것을 tcId 가 아니라 **줄 통째로** 든다. tcId 만 들면 실체를 찾으러 쪽을 처음부터 되돌아야 하고,
// 그 길에서 결과 칩과 검색 조건이 고른 것을 다시 걸러 말없이 버렸다

import { useRef, useState } from 'react';

import { api, type CaseQuery, type CaseRow, type Platform, type ServiceRow, type User } from './api.js';
import { use말, use언어 } from './i18n.js';
import { 다음이있나 } from './paging.js';
import { 담을것, 디바이스만, 윈도우접기 } from './pickRun.js';
import { type 담은줄, 프로시저채우기 } from './pickProc.js';
import type { 실행요청 } from './pickRun.js';
import { message } from './ui.js';
import { useRunStart } from './useRunStart.js';

/**
 * 「전체」를 담을 때 되돌 쪽 수의 한계.
 *
 * `runPlan` 의 상한을 여기 쓰지 않는다 — 그것은 **실행 항목 수**이지 케이스 수가 아니다.
 * 케이스 1000건이 전부 디바이스 하나면 항목 수도 1000 이라 `넘었나` 가 false 이고,
 * 그래서 뒤에 더 있어도 조용히 1000건만 걸렸다. 세는 단위가 달랐다.
 * 무한 반복도 여기서 막는다 — `다음이있나` 는 `items.length >= pageSize` 라 pageSize 가 0 이면 영영 돈다.
 */
export const 쪽상한 = 40;

/** 훅이 꺼낸 번역기를 모듈 안의 순수 함수들에 넘긴다 */
type 말하기 = ReturnType<typeof use말>;

/** 조용히 줄어든 것을 모달에서 사람에게 말한다. 「전체」라 적힌 버튼이 앞부분만 거는 일이 없게 */
function 빠진안내(
  것: {
    고른수: number;
    담을수: number;
    잘렸나: boolean;
    모은수: number;
  },
  t: 말하기,
): string | undefined {
  if (것.잘렸나) return t('목록이 너무 길어 앞 {모은수}건까지만 담았습니다. 검색으로 좁혀서 다시 실행하세요', { 모은수: 것.모은수 });
  if (것.고른수 > 것.담을수)
    return t('선택한 {고른수}건 중 {담을수}건이 대상입니다. 나머지는 비활성이라 제외했습니다', {
      고른수: 것.고른수,
      담을수: 것.담을수,
    });
  return undefined;
}

/** 같은 프로시저의 케이스를 못 받았다는 말을 빠진 안내 뒤에 붙인다 — 받은 줄로 그대로 열고 서버가 펼친다 */
function 못받음덧붙임(안내: string | undefined, 못받음: boolean, t: 말하기): string | undefined {
  return 못받음 ? [안내, t('같은 프로시저의 케이스를 불러오지 못했습니다')].filter((글) => 글 !== undefined).join(' · ') : 안내;
}

export function useRunPick(옵션: {
  service: string;
  조건: CaseQuery;
  /** 목록 화면의 안내 줄. 모달을 열기 전 단계의 말은 여기로 나간다 */
  알림: (글: string | null) => void;
}) {
  const { service, 조건, 알림 } = 옵션;
  const t = use말();
  const 언어 = use언어();
  const [고른, set고른] = useState<ReadonlyMap<string, CaseRow>>(new Map());
  // 「조건에 맞는 N건 모두 고르기」를 누른 때의 조건. 줄을 모으지 않고 조건만 든다 — 쪽을 넘기지 않는다 (도메인/카탈로그 §8.1)
  const [모두조건, set모두조건] = useState<string | null>(null);
  // Shift 사이 고르기의 한쪽 끝. 마지막으로 누른 줄이다
  const 기준 = useRef<string | null>(null);
  const [모으는중, set모으는중] = useState(false);
  // 모은 결과. null 이면 모달이 닫힌 것이다 — 닫으면 모은 것을 버린다 (SPEC §8.10)
  const [담은것, set담은것] = useState<담은줄[] | null>(null);
  // 대상 서버 목록은 배정 응답에만 실려 온다. 이 화면은 접두사만 받으므로 걸기 직전에 한 번 읽는다
  const [서비스, set서비스] = useState<ServiceRow | null>(null);
  // 한 건 창이 묶음 · 저장값 권한을 이 사람으로 본다 — 같은 응답에서 같이 받는다
  const [사람, set사람] = useState<User | null>(null);
  // 담는 사이에 빠진 것. 버튼이 「전체」라 말해 놓고 조용히 자르지 않는다
  const [안내, set안내] = useState<string | undefined>(undefined);
  const 걸기 = useRunStart();

  // 쪽은 조건이 아니다 — 모두 고른 채 쪽을 넘겨도 풀리지 않는다
  const 조건열쇠 = JSON.stringify({ ...조건, page: undefined });
  // 필터 · 찾기를 바꾸면 「모두」는 다른 목록을 가리킨다. 되돌려도 다시 살아나지 않게 그 자리에서 푼다
  if (모두조건 !== null && 모두조건 !== 조건열쇠) set모두조건(null);
  const 모두 = 모두조건 === 조건열쇠;

  /**
   * 「전체」는 보이는 쪽이 아니라 모든 쪽이다 (SPEC §8.1).
   *
   * 몇 쪽인지는 총건수로 계산하지 않고 응답이 준 값으로 판단한다 (paging.ts).
   * 도는 중에 스캔이 돌면 같은 tcId 가 두 쪽에 실려 서버가 요청 전체를 거절한다 — 그래서 Map 으로 받는다.
   */
  async function 쪽모으기(): Promise<{ 모은: CaseRow[]; 잘렸나: boolean }> {
    const 본것 = new Map<string, CaseRow>();
    let 잘렸나 = false;
    for (let 쪽 = 1; ; 쪽 += 1) {
      const 한쪽 = await api.cases({ ...조건, page: 쪽 });
      for (const row of 한쪽.items) 본것.set(row.tcId, row);
      if (!다음이있나(한쪽)) break;
      if (쪽 >= 쪽상한) {
        잘렸나 = true;
        break;
      }
    }
    return { 모은: [...본것.values()], 잘렸나 };
  }

  /**
   * `고른것` 이 거짓이면 머리의 「조건에 맞는 N건 실행」 — 고른 것과 상관없이 조건에 맞는 전부다.
   * 참이면 고르기 바의 「실행」 — 모두 골랐으면 조건에 맞는 전부와 같다.
   * `디바이스` 를 주면 고르기 바의 「PC N건 실행」 · 「모바일 N건 실행」 — 그 디바이스를 가진 것만 그 디바이스로 (시안 ①)
   */
  async function 모으기(고른것: boolean, 디바이스?: Platform) {
    set모으는중(true);
    알림(null);
    const 지목: ReadonlyMap<string, CaseRow> = 고른것 && !모두 ? 고른 : new Map();
    try {
      // 고른 것이 있으면 손에 이미 다 있다. 실체를 찾으러 쪽을 되돌 이유가 없다
      const { 모은, 잘렸나 } = 지목.size > 0 ? { 모은: [], 잘렸나: false } : await 쪽모으기();
      const 다 = 담을것(모은, 지목);
      // 고른 케이스가 든 프로시저의 나머지 케이스를 실행 차례대로 채운다 — 서버가 펼치는 것을 창이 먼저 보인다
      const 채움 = await 프로시저채우기(다);
      const 담을 = 디바이스 === undefined ? 채움.줄들 : 디바이스만(채움.줄들, 디바이스);
      if (담을.length === 0) {
        // 빈 모달을 열지 않는다. 열어 봐야 실행이 서버에서 400 으로 되돌아온다
        알림(t('실행할 케이스가 없습니다. 선택한 케이스가 전부 비활성이거나 필터에서 빠졌습니다'));
        return;
      }
      const 앱 = await 사람읽기();
      // 디바이스로 좁혀 빠진 것은 단추 이름의 건수가 이미 말했다 — 비활성으로 빠진 것만 따로 적는다
      set안내(못받음덧붙임(빠진안내({ 고른수: 지목.size, 담을수: 다.length, 잘렸나, 모은수: 모은.length }, t), 채움.못받음, t));
      // 지원 패드에 남은 패드가 없는 버튼 그림 케이스는 돌 값이 없어 뺀다 (pickRun 윈도우접기)
      const 접은 = 담을.map((c) => 윈도우접기(c, 앱?.gamePads ?? [])).filter((c) => c.platforms.length > 0);
      if (접은.length === 0) {
        알림(t('실행할 케이스가 없습니다. 선택한 케이스가 전부 비활성이거나 필터에서 빠졌습니다'));
        return;
      }
      set담은것(접은);
    } catch (err) {
      알림(message(err, 언어));
    } finally {
      set모으는중(false);
    }
  }

  async function 사람읽기() {
    const { user } = await api.me();
    const 앱 = user.services.find((it) => it.prefix === service) ?? null;
    set사람(user);
    set서비스(앱);
    return 앱;
  }

  /**
   * 줄의 ▶ 는 한 건을, 프로시저 헤더의 「실행」 · 상세의 「프로시저 실행」은 그 프로시저의 케이스를 담아 같은 창을 연다. 실행 문은 하나다 (도메인/실행 §8.10, 2026-10-09 UI 개편 묶음 4).
   * 프로시저는 서버가 통째로 펼치지만 창이 그 케이스를 먼저 받아 실행 차례대로 다 보인다 — 못 받으면 받은 줄만으로 연다 (pickProc.ts).
   * `디바이스` 는 줄의 디바이스 칸마다 붙은 ▶ 다 — 그 디바이스로만 돈다 (시안 ①). 상세 칸의 실행은 주지 않아 선언한 디바이스 전부다
   */
  async function 여럿열기(rows: readonly CaseRow[], 디바이스?: Platform) {
    알림(null);
    // 빈 창을 열지 않는다. 비활성은 스캔이 코드에서 지웠다고 본 케이스라 서버가 400 을 낸다
    const 없음 = t('실행할 케이스가 없습니다. 선택한 케이스가 전부 비활성이거나 필터에서 빠졌습니다');
    const 산것 = rows.filter((row) => row.isActive);
    if (산것.length === 0) return 알림(없음);
    try {
      const 앱 = await 사람읽기();
      const 채움 = await 프로시저채우기(산것);
      set안내(못받음덧붙임(undefined, 채움.못받음, t));
      const 담을 = 채움.줄들.map((row) => (디바이스 === undefined ? 윈도우접기(row, 앱?.gamePads ?? []) : { ...row, platforms: [디바이스] })).filter((c) => c.platforms.length > 0);
      if (담을.length === 0) return 알림(없음);
      set담은것(담을);
    } catch (err) {
      알림(message(err, 언어));
    }
  }
  const 하나열기 = (row: CaseRow, 디바이스?: Platform) => 여럿열기([row], 디바이스);

  /** 한 건 창에서 저장값을 바꿨다. 「저장값 · 누가 · 언제」가 지금 것을 말하게 그 줄만 새로 읽는다 */
  async function 다시읽기(tcId: string) {
    try {
      const 새 = await api.caseOf(tcId);
      // 디바이스는 창을 연 ▶ 가 좁혀 둔 그대로 둔다 — 새로 읽은 선언으로 되돌리면 「PC ▶」로 연 창에 모바일이 다시 낀다
      set담은것((전) => 전?.map((c) => (c.tcId === tcId ? { ...새, platforms: c.platforms, 윈도우선언: c.윈도우선언, 자동포함: c.자동포함 } : c)) ?? 전);
    } catch (err) {
      알림(message(err, 언어));
    }
  }

  /** 창이 「실행」을 누른 뒤 (SPEC §8.10 → §8.2). 걸리면 창을 닫는다 — 실패 사유는 창 안에 남는다 */
  async function 실행걸기(요청: 실행요청) {
    알림(null);
    if (await 걸기.걸기(요청)) set담은것(null);
  }

  /**
   * 줄 하나를 고르거나 푼다. `사이` 를 주면(Shift) 지난번 누른 줄부터 이 줄까지를 이 줄이 바뀌는 쪽으로 맞춘다.
   * 지난번 줄이 `사이` 에 없으면(쪽을 넘겼다) 이 줄 하나만 바꾼다.
   * 모두 고른 채 바꾸면 「모두」가 풀리고 이 쪽(`이쪽`)에서 이 줄을 뺀 것이 남는다 — 모두일 때 줄은 다 고른 것이라 바꾸기는 늘 풀기다
   */
  function 뒤집기(row: CaseRow, 이쪽: readonly CaseRow[], 사이?: readonly CaseRow[]) {
    const 앞 = 기준.current;
    기준.current = row.tcId;
    if (모두) {
      set모두조건(null);
      set고른(new Map(이쪽.filter((r) => r.tcId !== row.tcId).map((r) => [r.tcId, r])));
      return;
    }
    const 시작 = 사이 === undefined || 앞 === null ? -1 : 사이.findIndex((r) => r.tcId === 앞);
    const 끝 = 사이 === undefined ? -1 : 사이.findIndex((r) => r.tcId === row.tcId);
    set고른((전) => {
      const 다음 = new Map(전);
      const 켜기 = !전.has(row.tcId);
      const 줄들 = 사이 !== undefined && 시작 >= 0 && 끝 >= 0 ? 사이.slice(Math.min(시작, 끝), Math.max(시작, 끝) + 1) : [row];
      for (const r of 줄들) {
        if (켜기) 다음.set(r.tcId, r);
        else 다음.delete(r.tcId);
      }
      return 다음;
    });
  }

  /** 띠의 「조건에 맞는 N건 모두 고르기」 */
  function 모두고르기() {
    set모두조건(조건열쇠);
  }

  /** 이 쪽에 보이는 줄을 전부 골랐으면 풀고, 아니면 전부 고른다. 다른 쪽에서 고른 것은 건드리지 않는다 */
  function 모두뒤집기(줄들: CaseRow[]) {
    set모두조건(null);
    기준.current = null;
    set고른((전) => {
      const 다음 = new Map(전);
      const 전부 = 줄들.length > 0 && 줄들.every((row) => 전.has(row.tcId));
      for (const row of 줄들) {
        if (전부) 다음.delete(row.tcId);
        else 다음.set(row.tcId, row);
      }
      return 다음;
    });
  }

  /** 프로시저 헤더의 체크박스 — 그 프로시저의 보이는 줄을 다 골랐으면 풀고 아니면 다 고른다. 모두 고른 채면 뒤집기처럼 이 쪽에서 그 줄들을 뺀 것이 남는다 */
  function 묶음뒤집기(줄들: readonly CaseRow[], 이쪽: readonly CaseRow[]) {
    if (!모두) return 모두뒤집기([...줄들]);
    const 뺄 = new Set(줄들.map((r) => r.tcId));
    set모두조건(null);
    기준.current = null;
    set고른(new Map(이쪽.filter((r) => !뺄.has(r.tcId)).map((r) => [r.tcId, r])));
  }

  /** 서비스를 바꾸면 고른 것도 버린다. 남겨 두면 버튼이 「고른 2건」이라 말하고 사실이 아닌 이유를 보여준다 */
  function 비우기() {
    set고른(new Map());
    set모두조건(null);
    기준.current = null;
  }

  function 닫기() {
    set담은것(null);
    // 다음에 열었을 때 지난번 사유와 안내가 남아 있으면 안 된다
    걸기.사유지우기();
    set안내(undefined);
  }

  return {
    고른,
    모두,
    모으는중,
    담은것,
    서비스,
    사람,
    사유: 걸기.사유,
    안내,
    거는중: 걸기.거는중,
    쪽모으기,
    조건모으기: () => 모으기(false),
    고른모으기: (디바이스?: Platform) => 모으기(true, 디바이스),
    하나열기,
    여럿열기,
    다시읽기,
    실행걸기,
    뒤집기,
    모두뒤집기,
    묶음뒤집기,
    모두고르기,
    비우기,
    닫기,
    // 값을 고치면 아까 거절당한 사유는 더 이상 지금 화면의 사실이 아니다
    사유지우기: 걸기.사유지우기,
  };
}
