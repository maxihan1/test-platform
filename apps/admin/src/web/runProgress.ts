// 실행이 어디까지 갔는지를 RunDetail 하나에서 계산한다 (SPEC §8.3 · §8.9). 화면 조각은 없다

import type { RunItemSummary, RunSummary, 항목진행 } from './api.js';

/** `api.run()` 이 주는 모양. 증적 목록은 진행과 무관해 뺐다 — 없는 값을 요구하면 호출부가 채워야 한다 */
export type RunDetail = RunSummary & { items: RunItemSummary[] };

export interface 진행막대 {
  통과: number;
  실패: number;
  미실행: number;
  남은것: number;
}

/** 러너가 답한 것만 절차로 그린다. `절차` 가 `null` 이면 이름까지만 아는 것이다 */
export interface 도는것 {
  항목: RunItemSummary;
  절차: 항목진행 | null;
  /** 항목이 프로시저 안 케이스면 그 프로시저와 차례 — 「5건 중 3번째」 (DESIGN.md 「진행 화면」) */
  프로시저?: { procId: string; procName: string; 전체: number; 번째: number };
}

export interface 진행 {
  막대: 진행막대;
  끝난수: number;
  전체수: number;
  지금도는것들: 도는것[];
  /** 끝난 항목 전부 — 늦게 끝난 것이 앞이다. 몇 줄까지 그릴지는 화면이 정한다 */
  끝난것들: RunItemSummary[];
  /** 판정은 아직이지만 러너가 이미 지나간 프로시저 안 케이스 — 늦게 지나간 것이 앞이다. 판정은 프로시저가 끝나야 와서 finishedAt 이 비어 있다 */
  지나간것들: RunItemSummary[];
  /** 아직 안 끝났고 지금 도는 것도 지나간 것도 아닌 항목 전부 — 실행 차례대로 */
  대기것들: RunItemSummary[];
}

/** 진행 창 왼쪽 목록의 한 줄 — 프로시저 하나이거나 프로시저 밖 항목 하나 (도메인/실행 §8.16 ⑤ · 2026-11-30 사용자 시안 A) */
export interface 진행덩어리 {
  열쇠: string;
  procId: string | null;
  procName: string | null;
  /** 실행 차례대로 — 반복 실행은 실행 단위가 여럿이라 실행 단위 번호가 먼저다 */
  항목들: RunItemSummary[];
}

export interface 진행구획 {
  도는것: 진행덩어리[];
  /** 늦게 끝난 덩어리가 앞이다 */
  끝난것: 진행덩어리[];
  /** 실행 차례대로 */
  대기것: 진행덩어리[];
}

const 마지막끝 = (b: 진행덩어리): string => b.항목들.reduce((m, i) => (i.finishedAt !== null && i.finishedAt > m ? i.finishedAt : m), '');

/**
 * 프로시저는 판정이 끝에 한꺼번에 와서 케이스 줄로 세우면 「종료」 · 「대기」가 섞여 흐름이 안 읽힌다 — 결과 표처럼 프로시저 번호로 묶는다.
 * 프로시저 밖 항목은 지금처럼 항목 하나가 한 줄이다. 웹 · API 실행은 그래서 이전과 같은 목록이다
 */
export function 진행묶음(items: RunItemSummary[], 지금: 진행): 진행구획 {
  const 모음 = new Map<string, RunItemSummary[]>();
  for (const i of items) {
    const 열쇠 = i.procId != null ? `proc:${i.procId}` : `item:${String(i.historyId)}`;
    모음.set(열쇠, [...(모음.get(열쇠) ?? []), i]);
  }
  const 도는id = new Set(지금.지금도는것들.map((것) => 것.항목.historyId));
  const 구획: 진행구획 = { 도는것: [], 끝난것: [], 대기것: [] };
  for (const [열쇠, 것] of 모음) {
    const 항목들 = [...것].sort((a, b) => (a.execId ?? 0) - (b.execId ?? 0) || (a.execSeq ?? 0) - (b.execSeq ?? 0));
    const b = { 열쇠, procId: 항목들[0]!.procId ?? null, procName: 항목들[0]!.procName ?? null, 항목들 };
    const 끝난수 = 항목들.filter((i) => i.finishedAt !== null).length;
    // 일부만 끝나고 지금 돌지 않는 프로시저(디바이스 하나만 끝났거나 러너 답이 잠깐 빈 순간)는 「대기」가 아니다 — 이미 시작했다
    if (항목들.some((i) => 도는id.has(i.historyId)) || (끝난수 > 0 && 끝난수 < 항목들.length)) 구획.도는것.push(b);
    else if (끝난수 === 항목들.length) 구획.끝난것.push(b);
    else 구획.대기것.push(b);
  }
  구획.끝난것.sort((a, b) => 마지막끝(b).localeCompare(마지막끝(a)));
  return 구획;
}

/**
 * 모달이 그릴 것을 한 번에 낸다.
 *
 * **세는 단위는 전부 `run_item` 건수다.** `counts.total` 은 케이스 수가 아니다 (SPEC §7) —
 * 한 케이스가 디바이스 수만큼 행이 된다. 상한·쪽수 같은 다른 단위의 수를 여기에 섞지 않는다.
 *
 * **막대는 `counts` 넷을 그대로 옮긴다.** 서버가 `pass`·`fail`·`na`·`running` 으로 이미 전부를
 * 나눠 놓아 (`execution/queries.ts` 의 `RUN_COLUMNS`) 넷의 합이 `total` 과 정확히 같다. 미확정은 따로 칸이 없다 — 그 넷에 들어 있다.
 * 여기서 빼서 다시 세면 그 순간 서버와 다른 수가 된다 — 중단된 실행에서 `na` 만큼 모자라던 자리다.
 *
 * **「실행중」과 「대기」로 가르지 않는다.** `running` 은 「도는 것」이 아니라 「안 끝난 것 전부」이고
 * (`finished_at IS NULL`), 행은 `createRun` 때 한꺼번에 박히며 `started_at` 을 나중에 고치는 코드가
 * 없다. 둘을 가를 신호가 DB 에 아예 없어서 가른 이름으로 부르면 없는 구분을 있는 척하게 된다.
 */
export function 진행상황(data: RunDetail, 진행목록: 항목진행[]): 진행 {
  const { counts } = data;
  const 끝난것 = data.items.filter((i): i is RunItemSummary & { finishedAt: string } => i.finishedAt !== null);
  const 안끝난것 = data.items.filter((i) => i.finishedAt === null);

  // 러너는 자기가 마지막으로 본 것을 들고 있어 **이 실행의 것이 아닌 진행도 온다** —
  // 앞 실행에서 남은 것, 이미 끝나 DB 에 결과가 박힌 것. 안 끝난 항목에서 찾히는 것만 남긴다
  const 안끝난것찾기 = new Map(안끝난것.map((i) => [i.historyId, i]));
  const 러너가답한것 = 진행목록.flatMap((절차) => {
    const 항목 = 안끝난것찾기.get(절차.historyId);
    return 항목 === undefined ? [] : [{ 항목, 절차 }];
  });

  // **러너가 답한 것만 절차로 그린다.** 동시에 둘씩 돌아(`EXECUTION_CONCURRENCY` 기본 2)
  // 여럿이 나올 수 있고, 몇이 도는지는 여기서 세지 않고 러너가 답한 수를 그대로 쓴다.
  // 답이 비는 때가 있다 — 러너가 아직 첫 절차를 안 흘렸거나 진행 조회가 실패한 순간이다.
  // 그때 빈칸을 두지 않고 안 끝난 첫째를 이름만 내보낸다. 사람이 러너 로그를 여는 이유가
  // 「무엇이 도는지」를 모르기 때문이라, 절차를 모르는 것과 아무것도 모르는 것은 다르다
  const 지금도는것들: 도는것[] = (러너가답한것.length > 0 ? 러너가답한것 : 안끝난것.slice(0, 1).map((항목) => ({ 항목, 절차: null }))).map((것) => {
    const { procId, execId, execSeq } = 것.항목;
    if (procId == null || execSeq == null) return 것;
    // 같은 실행 단위의 케이스 줄 수가 그 프로시저의 건수다 — 실행을 만들 때 펼친 수라 지금 카탈로그와 달라도 이 실행에는 맞다
    return { ...것, 프로시저: { procId, procName: 것.항목.procName ?? '', 전체: data.items.filter((i) => i.execId === execId).length, 번째: execSeq } };
  });
  const 도는중인historyId = new Set(지금도는것들.map((것) => 것.항목.historyId));
  // 러너가 알린 케이스보다 앞선 같은 실행 단위의 케이스는 이미 돌았다. 러너가 답한 것만 본다 — 이름만 아는 첫째로는 어디까지 갔는지 모른다
  const 지금차례 = new Map(러너가답한것.flatMap(({ 항목 }) => (항목.execId == null || 항목.execSeq == null ? [] : [[항목.execId, 항목.execSeq] as const])));
  const 지나갔나 = (i: RunItemSummary) => i.execId != null && i.execSeq != null && i.execSeq < (지금차례.get(i.execId) ?? 0);

  return {
    막대: { 통과: counts.pass, 실패: counts.fail, 미실행: counts.na, 남은것: counts.running },
    // `끝난것.length` 가 아니라 `counts` 에서 낸다. 집계와 항목 목록은 **별개 질의**라
    // (`execution/queries.ts` 가 트랜잭션 없이 잇달아 친다) 도는 도중 한쪽만 새것일 수 있다 —
    // 그러면 「6 / 8 완료」인데 막대에 칠해진 것은 5칸인 순간이 2초 폴링 창 안에 생긴다.
    // 막대가 이미 이 수를 그리고 있으므로 출처를 거기로 합친다
    끝난수: counts.total - counts.running,
    전체수: counts.total,
    지금도는것들,
    끝난것들: [...끝난것].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)),
    // **앞자리 하나만 건너뛰지 않는다.** 러너는 둘 이상을 답한다 — 도는 것을 먼저 빼야
    // 두 번째로 도는 항목이 「진행 중」과 「대기」 양쪽에 서지 않는다
    지나간것들: 안끝난것.filter(지나갔나).sort((a, b) => (b.execSeq ?? 0) - (a.execSeq ?? 0)),
    대기것들: 안끝난것.filter((i) => !도는중인historyId.has(i.historyId) && !지나갔나(i)),
  };
}
