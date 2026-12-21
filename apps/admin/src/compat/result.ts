// 호환성 결과의 순수 셈 — 칸(화면 × 점검 상태) · 머리 숫자 · 카드 · 미점검 이유 (도메인/호환성 §3.13 「결과 · 판정」)

import { 판정아닌까닭을가른다 } from '../execution/notVerdict.js';
import { 막힘사유, 시간초과글 } from '../reporting/collectProc.js';
import type { 의심 } from './uiCheck.js';

export type 상태값 = 'WAIT' | 'RUNNING' | 'CHECKING' | 'DONE' | 'SKIPPED' | 'STOPPED';
export type 칸값 = 'OK' | 'PENDING' | 'CONFIRMED' | 'NOT_DEFECT' | 'UNCHECKED';

export interface 상태줄 {
  seq: number;
  serial: string;
  heldSerial: string | null;
  model: string;
  name: string;
  os: string | null;
  fold: 'OPEN' | 'FOLDED' | null;
  state: 상태값;
  skipReason: string | null;
}

export interface 케이스줄 {
  id: number;
  seq: number;
  tcId: string;
  name: string;
  status: 'PASS' | 'FAIL' | 'NA';
  failedStep: number | null;
  checkState: 'checking' | 'done' | 'failed' | 'limit' | 'missing' | null;
  started: boolean;
  /** 시작한 때 — 실행 중 창의 「38초째」 (§8.17 ③). 안 돌았으면 null */
  startedAt: string | null;
  finished: boolean;
  /** 완료한 때 — 점검 진행 표시의 "3분째" 가 여기서 센다 (§3.13 "점검 진행 표시") */
  finishedAt: string | null;
  /** 케이스가 남긴 오류 문장 — 못 돌린 이유(Chrome 을 못 켬 · 케이스가 없어짐 · 서버가 다시 켜짐)를 미점검 칸에 보인다 */
  까닭: string | null;
  /** 프로시저 안 케이스 줄만 — 같은 프로시저의 줄이 나눠 든 실행 단위 번호. 옛 형태 케이스는 null */
  execId: number | null;
  /** 앞 케이스에 막혀 못 돈 케이스(Blocked)만 — 막은 케이스 번호 */
  blockedBy: string | null;
  /** 이 케이스가 도는 중에 연결 하나의 화면 수 상한에 걸렸으면 그 상한 — 여기부터 같은 실행 단위의 뒤 케이스까지 점검하지 못했다 */
  checkCap: number | null;
}

export interface 저장화면 {
  id: number;
  caseRunId: number;
  seq: number;
  key: string;
  step: number | null;
  status: 'done' | 'failed' | 'skipped';
  issues: 의심[];
  // 비전이 찍은 때(ui-check.json before) — 카드 설명이 터치 · 뒤로 가기 · 테스트 종료 직전을 가른다
  before: string;
}

export interface 판정줄 {
  key: string;
  seq: number;
  verdict: 'CONFIRMED' | 'NOT_DEFECT';
  judgedBy: string;
  judgedAt: string;
}

export interface 결과재료 {
  상태들: 상태줄[];
  케이스들: 케이스줄[];
  화면들: 저장화면[];
  판정들: 판정줄[];
  /** 케이스가 지나는 화면 열쇠(장소 빼고) */
  지나는: ReadonlyMap<string, readonly string[]>;
  /** 케이스가 아는 화면 수 — 점검 중인 케이스의 남은 장 수를 어림한다 */
  화면수: ReadonlyMap<string, number>;
  이름: ReadonlyMap<string, string>;
  /** 점검 중인 연결(옛 형태는 케이스 줄 id, 프로시저는 exec_id)이 점검할 화면 수 — 테스트 실행기가 남긴 progress 파일 (§3.13 "점검 진행 표시") */
  진행?: ReadonlyMap<number, number>;
  /** 두 번째 그림이 있는 의심 화면 줄(compat_screen.id)의 B 시각 − A 시각(ms) (§3.13 "두 장 판정") */
  두번째?: ReadonlyMap<number, number>;
}

const 점검까닭: Record<string, string> = {
  limit: 'AI 사용 한도 초과로 점검 중단',
  failed: 'AI 점검이 실패했습니다',
  missing: 'AI 점검 결과를 받지 못했습니다',
};

export const 화면이름 = (key: string, 이름: ReadonlyMap<string, string>): string => {
  const 모름 = /^unknown:(.+)#(\d+)$/.exec(key);
  if (모름 !== null) return `화면 모름 — ${모름[1]} ${모름[2]}단계`;
  return 이름.get(key) ?? key;
};

/** 칸 하나의 값. 아직 정할 수 없으면(돌거나 점검 중) null */
function 칸(재: 결과재료, 상태: 상태줄, key: string, 화면: 저장화면[], 판정: 판정줄 | undefined): { value: 칸값; reason?: string } | null {
  if (화면.some((s) => s.issues.length > 0)) return { value: 판정?.verdict ?? 'PENDING' };
  if (화면.some((s) => s.status === 'done')) return { value: 'OK' };
  if (상태.state === 'SKIPPED') return { value: 'UNCHECKED', reason: 상태.skipReason ?? '디바이스를 할당하지 못했습니다' };
  if (상태.state === 'WAIT' || 상태.state === 'RUNNING') return null;
  const 지난케이스 = 재.케이스들.filter((c) => c.seq === 상태.seq && (재.지나는.get(c.tcId)?.includes(key) === true || 화면.some((s) => s.caseRunId === c.id)));
  if (지난케이스.some((c) => c.checkState === 'checking' || (c.started && !c.finished))) return null;
  const 실패 = 지난케이스.find((c) => c.status === 'FAIL');
  if (실패 !== undefined) return { value: 'UNCHECKED', reason: `${실패.tcId} 이 ${실패.failedStep === null ? '' : `${실패.failedStep}단계에서 `}실패` };
  // 앞 케이스에 막혀 못 돈 케이스가 지나야 했던 화면 — 막은 케이스가 같은 상태에서 어떻게 끝났는지를 붙인다 (§3.13 「테스트 프로시저」 · WORDS "호환성 미점검 사유")
  const 막힌 = 지난케이스.find((c) => c.blockedBy !== null);
  if (막힌?.blockedBy != null) {
    const 막은 = 재.케이스들.find((c) => c.seq === 상태.seq && c.tcId === 막힌.blockedBy);
    const 시간초과 = 막은 !== undefined && 판정아닌까닭을가른다(막은.status, 막은.까닭) === 'TIMEOUT';
    return { value: 'UNCHECKED', reason: `${막힌.tcId} Blocked · ${막힘사유(막힌.blockedBy, 막은 === undefined ? undefined : { status: 막은.status, notRunReason: 시간초과 ? 시간초과글 : null })}` };
  }
  // 프로시저 안 케이스는 못 간 줄도 그 프로시저의 점검 상태를 같이 든다 — 미실행이면 점검 이유보다 못 돈 이유가 먼저다
  const 못돈 = 지난케이스.find((c) => !c.started || (c.status === 'NA' && (c.checkState === null || c.execId !== null)));
  if (못돈 !== undefined) return { value: 'UNCHECKED', reason: (못돈.started ? 못돈.까닭 : null) ?? 상태.skipReason ?? 못돈.까닭 ?? '케이스를 실행하지 못했습니다' };
  // 여러 케이스가 지나면 limit → failed → missing 차례로 앞엣것 하나다
  const 점검 = (['limit', 'failed', 'missing'] as const).find((v) => 지난케이스.some((c) => c.checkState === v));
  if (점검 !== undefined) return { value: 'UNCHECKED', reason: 점검까닭[점검]! };
  // 걸린 케이스의 화면은 걸린 때보다 앞 단계의 것도 이 이유다 — 걸린 단계는 남기지 않는다
  const 한도 = 재.케이스들.find((k) => k.checkCap !== null && 지난케이스.some((c) => c.id === k.id || (c.execId !== null && c.execId === k.execId && c.id > k.id)));
  if (한도 !== undefined) return { value: 'UNCHECKED', reason: `AI 점검 화면 수 한도(${String(한도.checkCap)}장) 초과` };
  // 점검을 마친(done) 연결의 skipped 줄은 짝이 없어 판정하지 않은 그림이다. DB 칸 없이 둘로 가른다 (§3.13 "두 장 판정")
  const 점검상태 = (id: number) => 재.케이스들.find((c) => c.id === id)?.checkState;
  if (화면.length > 0 && 화면.every((s) => s.status === 'skipped' && 점검상태(s.caseRunId) === 'done')) return { value: 'UNCHECKED', reason: '화면이 움직이는 중이라 판정하지 않았습니다' };
  // 같은 연결(프로시저면 실행 단위)의 점검을 마친 그림 가운데 어느 화면인지 모르는 것이 있으면 그 그림이 이 화면이었을 수 있다 (결정 16)
  const 모름 = 지난케이스.some((c) => c.status === 'PASS' && 재.화면들.some((s) => {
    const k = 재.케이스들.find((x) => x.id === s.caseRunId);
    return s.status === 'done' && s.key.startsWith('unknown:') && k !== undefined && (k.id === c.id || (c.execId !== null && k.execId === c.execId));
  }));
  if (모름) return { value: 'UNCHECKED', reason: '찍은 화면이 어느 화면인지 알 수 없습니다' };
  return { value: 'UNCHECKED', reason: '찍힌 화면이 없습니다' };
}

/**
 * 점검 중인 연결마다 { tcId, screens, since } — 마지막에 완료한 케이스와 그 시각, 점검할 화면 수(모르면 null).
 * 프로시저는 케이스 줄이 같은 exec_id 로 연결 하나다 (§3.13 "점검 진행 표시")
 */
function 점검중(재: 결과재료, 케이스: readonly 케이스줄[]): { tcId: string; screens: number | null; since: string }[] {
  const 연결 = new Map<number, 케이스줄>();
  for (const c of 케이스) {
    if (c.checkState !== 'checking' || c.finishedAt === null) continue;
    const 번호 = c.execId ?? c.id;
    const 앞 = 연결.get(번호);
    if (앞 === undefined || 앞.finishedAt === null || c.finishedAt >= 앞.finishedAt) 연결.set(번호, c);
  }
  return [...연결].map(([번호, c]) => ({ tcId: c.tcId, screens: 재.진행?.get(번호) ?? null, since: c.finishedAt! }));
}

export function 결과셈(재: 결과재료) {
  const 판정 = new Map(재.판정들.map((v) => [`${v.key}#${v.seq}`, v]));
  // 그 상태가 지나야 했던 화면 = 돈 케이스들의 화면 + 실제로 찍힌 화면
  const 열쇠들 = new Set<string>();
  const 상태열쇠 = new Map<number, Set<string>>(재.상태들.map((d) => [d.seq, new Set<string>()]));
  for (const c of 재.케이스들) for (const k of 재.지나는.get(c.tcId) ?? []) 상태열쇠.get(c.seq)?.add(k);
  for (const s of 재.화면들) 상태열쇠.get(s.seq)?.add(s.key);
  for (const ks of 상태열쇠.values()) for (const k of ks) 열쇠들.add(k);

  // 「화면 모름」은 의심이 있어 표에 줄로 설 때만 센다 — 이상 없는 화면 모름까지 세면 점검 + 미점검이 전체 화면 수를 넘는다 (2026-11-07 COMPAT-F1-08 시험)
  const 모두 = [...열쇠들].sort().map((key) => ({
    key,
    name: 화면이름(key, 재.이름),
    cells: 재.상태들.flatMap((d) => {
      if (!상태열쇠.get(d.seq)?.has(key)) return [];
      const 값 = 칸(재, d, key, 재.화면들.filter((s) => s.seq === d.seq && s.key === key), 판정.get(`${key}#${d.seq}`));
      return 값 === null ? [] : [{ seq: d.seq, ...값 }];
    }),
  }));
  const 줄들 = 모두.filter((r) => !r.key.startsWith('unknown:') || r.cells.some((c) => c.value !== 'OK'));
  const 셀들 = 줄들.flatMap((r) => r.cells);
  const 수 = (v: 칸값) => 셀들.filter((c) => c.value === v).length;
  const 의심상태 = new Set(셀들.filter((c) => c.value === 'PENDING' || c.value === 'CONFIRMED').map((c) => c.seq));

  return {
    devices: 재.상태들.map((d) => {
      const 케이스 = 재.케이스들.filter((c) => c.seq === d.seq);
      const 찍힘 = 재.화면들.filter((s) => s.seq === d.seq).length;
      const 남은 = 케이스.filter((c) => c.checkState === 'checking').reduce((a, c) => a + Math.max(1, 재.화면수.get(c.tcId) ?? 0), 0);
      // 한 상태는 케이스를 한 건씩 돌려 시작했고 안 끝난 것이 많아야 하나다 — 실행 중 창의 지금 케이스 (§8.17 ③)
      // 멈춘 상태(중단 · 다시 켜기)에 끝 없이 남은 케이스는 도는 것이 아니다
      const 도는 = d.state === 'RUNNING' ? 케이스.find((c) => c.started && !c.finished) : undefined;
      return {
        seq: d.seq,
        serial: d.heldSerial ?? d.serial,
        model: d.model,
        name: d.name,
        os: d.os,
        fold: d.fold,
        state: d.state,
        cases: { done: 케이스.filter((c) => c.finished).length, total: 케이스.length },
        now: 도는 === undefined ? null : { tcId: 도는.tcId, name: 도는.name, startedAt: 도는.startedAt },
        checks: { done: 찍힘, total: 찍힘 + 남은 },
        skipReason: d.skipReason,
        // 찍힌 화면과 같은 화면은 이상 없음으로 서서 미점검 칸만으로는 뒤를 못 봤다는 것이 안 보인다
        capped: 케이스.flatMap((c) => (c.checkCap === null ? [] : [{ tcId: c.tcId, max: c.checkCap }])),
        checking: 점검중(재, 케이스),
      };
    }),
    counts: {
      screens: 줄들.filter((r) => r.cells.some((c) => c.value !== 'UNCHECKED')).length,
      devices: new Set(재.상태들.map((d) => d.heldSerial ?? d.serial)).size,
      states: 재.상태들.length,
      confirmed: 수('CONFIRMED'),
      pending: 수('PENDING'),
      notDefect: 수('NOT_DEFECT'),
      unchecked: 줄들.filter((r) => r.cells.some((c) => c.value === 'UNCHECKED')).length,
    },
    rows: 줄들.filter((r) => r.cells.some((c) => c.value !== 'OK')),
    hiddenOk: 줄들.filter((r) => r.cells.length > 0 && r.cells.every((c) => c.value === 'OK')).length,
    cards: 재.화면들
      .filter((s) => s.issues.length > 0)
      .map((s) => {
        const v = 판정.get(`${s.key}#${s.seq}`);
        return {
          key: s.key,
          seq: s.seq,
          screenId: s.id,
          tcId: 재.케이스들.find((c) => c.id === s.caseRunId)?.tcId ?? '',
          step: s.step,
          before: s.before,
          issues: s.issues,
          verdict: v?.verdict ?? null,
          judgedBy: v?.judgedBy ?? null,
          judgedAt: v?.judgedAt ?? null,
          second: 재.두번째?.has(s.id) === true ? { ms: 재.두번째.get(s.id)! } : null,
        };
      }),
    affected: { states: 의심상태.size, total: 재.상태들.length },
  };
}
