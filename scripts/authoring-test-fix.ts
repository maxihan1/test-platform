// BTS 「테스트 수정」 작성의 다시 돌린 횟수 · 고친 곳 한 줄 · 자동 병합 판정 · 끝내기 result.testFix 를 만든다 (도메인/BTS §3.12 「테스트 수정 바퀴」 2 · 3 · §7)
// 이전 버전은 자식이 적은 종료 코드(EXIT 0)를 횟수로 읽어 「다시 돌림 0」이 「3번 돌려 보기」와 어긋났다(2026-11-11 실측 PR #713) — 횟수는 기록에서 센다

import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { type 케이스끝, 케이스끝틀 } from '../apps/admin/src/bts/gameFixShared.js';
import { type 테스트고침요청, 묶음인가, 테스트고침읽기 } from './authoring-test-fix-request.js';
import type { 묶음판정 } from './authoring-test-fix-files.js';
import { 내용때 } from './authoring-file-times.js';
import { type 걸린이유, type 잴건, 고장줄읽기, 자동병합재기 } from './authoring-fix-measure.js';
import { type 돌린판, 끝기록형태, 돌린기록들, 판들읽기 } from './authoring-gate3.js';
import type { 보고손 } from './authoring-io.js';
import { 사유거르기 } from './authoring-reverse.js';
import { 흐름풀기 } from './authoring-usage.js';

const 기기이름: Record<string, string> = { desktop: 'PC', mobile: '휴대폰', android: '폰' };

export interface 다시돌림 {
  /** 고친 케이스 · 기기마다 마지막 전체 돌려 보기에서 돈 횟수 가운데 가장 작은 것. 기록이 없으면 0 */
  횟수: number;
  /** 기기마다 가장 작은 횟수 — 「PC 3 · 휴대폰 3」 */
  기기: [string, number][];
}

/** 폰 돌려 보기 기록(`authoring:run -- 게임` · `앱` — authoring-run3-game) */
const 폰기록형태 = /^gate3-(game|app)-.*\.json$/;
const 센기록형태 = new RegExp(`${끝기록형태.source}|${폰기록형태.source}`);

/** 케이스 파일을 마지막으로 고친 때 — 돌려 보기와 같이 내용이 바뀐 때다(`내용때`). 못 읽으면 처음부터 센다 */
function 고친때(결과폴더: string, 트리: string | undefined, 파일: string): number {
  if (트리 === undefined) return -Infinity;
  try {
    const 길 = join(트리, 'tests', 파일);
    return 내용때(결과폴더, [{ 경로: 파일, 글: readFileSync(길, 'utf8'), 때: statSync(길).mtimeMs }]).get(파일)!;
  } catch {
    return -Infinity;
  }
}

/**
 * 고친 케이스가 기기마다 몇 번 돌았나 — 웹은 마지막 전체 돌려 보기(가장 늦은 기록), 폰은 케이스 파일을 마지막으로 고친 뒤의 돌려 보기 기록을 다 더한다.
 * 폰 돌려 보기는 부를 때마다 1번씩 돌아 가장 늦은 기록 하나로 세면 늘 1 이다. 고치기 전 「그대로 한 번」 · 고장 내 보기는 그 뒤에 파일을 되돌려 고쳐서 안 센다 (도메인/게임 §3.10 「실패 자동 수정」 3 의 5)
 * 프로시저 안 케이스는 프로시저가 통째로 돌아 파일 이름으로 못 찾는다 — kit 이 남긴 그 케이스의 판정이 든 판을 세고, 앞 케이스에 막혀 못 돈 판은 안 센다
 */
export function 다시돌림세기(결과폴더: string, tcIds: readonly string[], 트리?: string): 다시돌림 {
  const 판들 = 판들읽기(돌린기록들(결과폴더, 센기록형태), true)?.판들 ?? new Map<string, 돌린판[]>();
  const 기기 = new Map<string, number>();
  for (const [열쇠, 판목록] of 판들) {
    const [파일, 이름] = 열쇠.split('\0') as [string, string];
    for (const tcId of new Set(tcIds)) {
      const 케이스판 = (p: 돌린판) => p.케이스들?.find((k) => k.tcId === tcId);
      const 옛형태 = 파일.split('/').pop() === `${tcId}.spec.ts`;
      if (!옛형태 && !판목록.some((p) => 케이스판(p) !== undefined)) continue;
      // 막힘 · 가운데부터 돌 때 건너뜀은 그 케이스가 안 돈 판이다
      const 돈판 = 옛형태 ? 판목록 : 판목록.filter((p) => !['막힘', '건너뜀'].includes(케이스판(p)?.상태 ?? '막힘'));
      const 끝판 = 돈판.filter((p) => p.끝);
      const 이후 = 고친때(결과폴더, 트리, 파일);
      const 횟수 = 끝판.length > 0 ? 끝판.reduce((a, b) => (b.시작 > a.시작 ? b : a)).상태들.length : 돈판.filter((p) => p.시작 >= 이후).reduce((n, p) => n + p.상태들.length, 0);
      기기.set(이름, Math.min(기기.get(이름) ?? Infinity, 횟수));
    }
  }
  const 줄 = [...기기].sort(([a], [b]) => a.localeCompare(b));
  return { 횟수: 줄.length === 0 ? 0 : Math.min(...줄.map(([, n]) => n)), 기기: 줄 };
}

/**
 * 케이스 파일(저장소 기준 경로)이 마지막으로 변경된 뒤 실행한 기록이 없나 — 일부러 낸 고장을 복원하지 못한 채 예산으로 끊기면 조작이 틀린 파일이 남는다.
 * 기대 결과 · 확인 문장 수 · 고장 줄은 그대로라 다른 조건으로는 알 수 없다. 기록이 하나도 없는 파일도 안 돈 것이다. 디바이스를 못 써서 한 번도 안 돌린 수정이 자동 반영된 적이 있다(2026-12-23 #16996)
 */
export function 고친뒤안돌았나(결과폴더: string, 트리: string, 경로: string): boolean {
  const 파일 = 경로.replace(/^tests\//, '');
  const 판들 = [...(판들읽기(돌린기록들(결과폴더, 센기록형태), true)?.판들 ?? [])].filter(([열쇠]) => 열쇠.split('\0')[0] === 파일).flatMap(([, 들]) => 들);
  const 이후 = 고친때(결과폴더, 트리, 파일);
  return 판들.every((p) => p.시작 < 이후);
}

/** PR 본문 「테스트 고침」 줄의 횟수 칸 */
export function 다시돌림글(돌림: 다시돌림): string {
  if (돌림.기기.length === 0) return '다시 돌림 0번(마지막 전체 돌려 보기 기록 없음)';
  return `다시 돌림 ${String(돌림.횟수)}번(${돌림.기기.map(([k, n]) => `${기기이름[k] ?? k} ${String(n)}`).join(' · ')})`;
}

const 요약상한 = 500;

/**
 * 자식 결과 요약의 `테스트 고침: BTS <키> · … · 고친 곳 <한 줄>`(게임 자동 수정은 `테스트 고침: 게임 · …` · 남은 Fail 수정은 `테스트 고침: 남은 Fail · <tcId> · …`) 들에서 고친 곳만 — 이슈 댓글 · 자동 수정 기록에 실린다(tpx-author apply.md §7).
 * 목록 기호 · 들여쓰기로 적어도 읽는다
 */
export function 고친곳읽기(자식출력: string): string {
  const 곳들 = [...자식출력.matchAll(/^[\s>*-]*테스트 고침: (?:BTS|게임|남은 Fail) .*?· 고친 곳:?\s*(.+)$/gm)].map((m) => m[1]!.trim()).filter((t) => t !== '');
  return 곳들.join(' · ').slice(0, 요약상한);
}

/**
 * 묶음의 케이스마다 고친 곳 — 자식 줄 `테스트 고침: BTS <이슈 키> · RUN <runId> · <tcId> · 고친 곳: …` 에서 읽는다. tcId 가 없는 줄은 그 이슈의 케이스에 단다.
 * 서버가 이슈 댓글에 그 이슈 케이스 것만 싣는다 — 한 줄로 이어 보내면 다른 이슈의 고친 곳까지 실렸다(2026-12-11 MDI 묶음 #16607). 비밀번호가 섞인 줄은 뺀다
 */
export function 케이스고친곳읽기(자식출력: string, cases: readonly { tcId: string; issueKey?: string }[], 비밀: readonly string[]): Map<string, string> {
  const 곳 = new Map<string, string[]>();
  for (const m of 자식출력.matchAll(/^[\s>*-]*테스트 고침: (?:BTS|남은 Fail) (.*?)· 고친 곳:?\s*(.+)$/gm)) {
    const 글 = m[2]!.trim();
    if (글 === '' || 사유거르기(글, 비밀) !== 글) continue;
    const 조각 = new Set(m[1]!.split(/[\s·`*,]+/)); // 자식이 `MDA-FN-001` · **MDA-FN-001** 로 감싸 적기도 한다
    const 맞은 = cases.filter((c) => 조각.has(c.tcId));
    // 한 케이스에 줄이 여럿이면 이어 붙인다 — 덮어쓰면 앞 줄의 수정 내용이 사라진다
    for (const c of 맞은.length > 0 ? 맞은 : cases.filter((c) => c.issueKey !== undefined && 조각.has(c.issueKey))) 곳.set(c.tcId, [...new Set([...(곳.get(c.tcId) ?? []), 글])]);
  }
  return new Map([...곳].map(([t, 글들]) => [t, 글들.join(' · ').slice(0, 300)]));
}

const 끝들 = ['FIXED', 'FLAKY', 'NOT_FOUND'] as const;

/**
 * 게임 자동 수정 자식 결과 요약의 `테스트 고침 끝: <tcId> · FIXED|FLAKY|NOT_FOUND · <본 것 한 줄>` — 맡은 케이스만, 같은 케이스가 여럿이면 마지막 줄(tpx-author apply.md §7 게임 부분).
 * 본 것은 자식이 쓴 글이라 계정 비밀번호가 섞였으면 뺀다. 형태의 정본은 서버의 케이스끝틀(apps/admin/src/bts/gameFixShared.ts)
 */
export function 케이스끝들읽기(자식출력: string, tcIds: readonly string[], 비밀: readonly string[] = []): 케이스끝[] {
  const 끝 = new Map<string, 케이스끝>();
  const 맡은 = new Set(tcIds);
  for (const m of 자식출력.matchAll(/^[\s>*-]*테스트 고침 끝:\s*(\S+)\s*·\s*([A-Z_]+)(?:\s*·\s*(.+))?$/gm)) {
    const outcome = 끝들.find((x) => x === m[2]);
    const tcId = m[1]!.replace(/^[`*]+|[`*]+$/g, ''); // 자식이 `ARG-FN-031` · **ARG-FN-031** 로 감싸 적기도 한다
    if (!맡은.has(tcId) || outcome === undefined) continue;
    const 본것 = (m[3] ?? '').trim().slice(0, 300);
    const note = 본것 === '' || 사유거르기(본것, 비밀) !== 본것 ? undefined : 본것;
    끝.set(tcId, { tcId, outcome, ...(note === undefined ? {} : { note }) });
  }
  return 케이스끝틀.parse([...끝.values()]);
}

/**
 * 재고 셀 케이스 — 게임 자동 수정은 케이스마다 끝이 있어 고친(FIXED) 것만, 끝 줄이 하나도 없거나 이슈로 온 고침이면 맡은 케이스 전부.
 * 막혀서 못 고친 케이스까지 세면 다시 돌린 횟수가 0번이 된다
 */
export function 잴케이스들(고침: 테스트고침요청, 자식출력: string): string[] {
  const tcIds = [...new Set(고침.cases.map((x) => x.tcId))];
  const 끝들 = 고침.auto === true ? 케이스끝들읽기(자식출력, tcIds) : [];
  return 끝들.length === 0 ? tcIds : 끝들.filter((x) => x.outcome === 'FIXED').map((x) => x.tcId);
}

/**
 * 「테스트 수정」 고침 줄이 DONE 으로 끝나면 result.testFix { summary, reruns, autoMerge, held } 를 싣는다. 다른 줄 · 다른 끝은 그대로다.
 * 고친 곳은 자식이 쓴 글이라 테스트 계정 비밀번호가 섞였으면 싣지 않는다 — 서버가 실패 실행의 비밀값으로 한 번 더 가린다
 */
export function 테스트고침싣는손(
  손: 보고손,
  것: { params?: unknown },
  재료: () => {
    자식출력: string;
    결과폴더: string;
    비밀: readonly string[];
    /** 작업 트리 — 게임 돌려 보기 횟수를 케이스를 고친 뒤 것만 센다 */
    트리?: string;
    파일: (tcId: string) => Omit<잴건, 'tcId'>;
    바뀐: () => readonly string[] | null;
    /** 묶음(Issue Bunker 묶음 · 게임 자동 수정)이면 올리기 전에 낸 파일마다 판정과 이 PR 의 기획서 변경 번호 */
    묶음?: { 판정: 묶음판정; 기획서변경: readonly string[] };
  },
): 보고손 {
  return {
    ...손,
    끝내기: (몸) => {
      const 고침 = 테스트고침읽기(것);
      if (몸.status !== 'DONE' || 고침 === null || 고침 === undefined) return 손.끝내기(몸);
      const { 자식출력, 결과폴더, 비밀, 파일, 바뀐, 트리, 묶음 } = 재료();
      const 곳 = 고친곳읽기(자식출력);
      const summary = 사유거르기(곳, 비밀) === 곳 ? 곳 : '';
      const 결과 = typeof 몸.result === 'object' && 몸.result !== null ? (몸.result as Record<string, unknown>) : {};
      if (묶음인가(고침) && 묶음 !== undefined) {
        const 고친곳 = 케이스고친곳읽기(자식출력, 고침.cases, 비밀);
        const 판정 = { ...묶음.판정, cases: 묶음.판정.cases.map((c) => (고친곳.has(c.tcId) ? { ...c, fix: 고친곳.get(c.tcId) } : c)) };
        return 손.끝내기({ ...몸, result: { ...결과, testFix: { summary, ...묶음결과(판정, 묶음.기획서변경, 결과폴더, 트리) } } });
      }
      const tcIds = [...new Set(고침.cases.map((x) => x.tcId))];
      // 게임 자동 수정은 케이스마다 끝이 있다 — 고친(FIXED) 케이스만 PR 에 들어 반영을 기다리니 그것만 잰다.
      // 끝 줄이 하나도 없으면 칸을 안 싣는다 — 빈 목록이면 서버가 모든 케이스를 「결과에 없음」으로 그만두고 연 PR 째 폐기한다. 칸이 없으면 PR 이 연 고침을 다 반영 대기로 둔다(gameFix.ts)
      const 끝들 = 고침.auto === true ? 케이스끝들읽기(자식출력, tcIds, 비밀) : [];
      const cases = 끝들.length > 0 ? 끝들 : undefined;
      const 잴것 = 잴케이스들(고침, 자식출력);
      const reruns = 다시돌림세기(결과폴더, 잴것, 트리).횟수;
      // 고친 케이스가 없으면 잴 것이 없다 — 빈 판정이 「자동 반영」으로 읽히지 않게 「재지 못함」
      const held = 잴것.length === 0 ? (['NOT_MEASURED'] as 걸린이유[]) : 자동병합재기(잴것.map((tcId) => ({ tcId, ...파일(tcId) })), 자식출력, 바뀐());
      return 손.끝내기({ ...몸, result: { ...결과, testFix: { summary, reruns, autoMerge: held.length === 0, held, ...(cases === undefined ? {} : { cases }) } } });
    },
  };
}

/**
 * 묶음의 result.testFix — 파일마다 판정 · 기획서 변경 · 케이스 끝. autoMerge · held 는 PR 에 든 파일이 있을 때만 싣는다(PR 없이 끝나면 판정할 PR 이 없다).
 * held 는 PR 에 든 파일의 이유 모음이고 autoMerge 는 그것과 기획서 변경이 다 빌 때만 true 다 — 서버 결과틀과 같은 규칙 (도메인/BTS §7 "테스트 수정 묶음")
 */
function 묶음결과(판정: 묶음판정, 기획서변경: readonly string[], 결과폴더: string, 트리?: string): Record<string, unknown> {
  const 든 = 판정.files.filter((f) => f.outcome === 'IN_PR');
  const held = [...new Set(든.flatMap((f) => (f.why === undefined ? [] : [f.why as 걸린이유])))].sort();
  return {
    reruns: 다시돌림세기(결과폴더, 판정.든케이스, 트리).횟수,
    ...(든.length === 0 ? {} : { autoMerge: held.length === 0 && 기획서변경.length === 0, held }),
    files: 판정.files,
    prdChanged: [...기획서변경],
    cases: 판정.cases,
  };
}

/** 되물을 때 막는 도구 — 파일 고치기 · 명령 실행 · 보조 AI · 스킬 · 바깥 부르기 · QA Hub 조회. 검사가 끝난 케이스를 요약 받는 사이에 바꾸지 못하게 */
const 되묻기막을것 = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Bash', 'Task', 'Agent', 'Skill', 'WebFetch', 'WebSearch', 'mcp__qa-hub'];

/** 같은 자식 세션을 이어 부르는 claude 인자 — `--resume` 과 막을 도구를 `--disallowedTools` 자리에 끼운다(가변 인자라 그 자리가 아니면 뒤 것을 삼킨다) */
export function 되묻기인자(인자: readonly string[], 세션: string): string[] {
  const 자리 = 인자.indexOf('--disallowedTools');
  if (자리 < 0) throw new Error('클로드인자에 --disallowedTools 가 없어 되물을 깃발을 끼울 자리가 없다');
  return [...인자.slice(0, 자리), '--resume', 세션, '--disallowedTools', ...되묻기막을것, ...인자.slice(자리 + 1)];
}

/** 빠진 케이스를 짚어 결과 요약만 다시 달라는 말 — 다시 하지 말고 이미 한 일로 적게 한다. 안 했으면 고장 0 이라 「못 잡은 고장」(묶음은 BUDGET)으로 사람에게 간다. 게임 자동 수정은 끝 줄도 짚는다 */
export function 되묻기글(빠진: readonly string[], 게임 = false): string {
  return [
    `결과 요약 없이 끝났거나 \`테스트 고침 고장 내 보기\`${게임 ? ' · `테스트 고침 끝`' : ''} 줄이 빠졌어요. 파일을 고치거나 명령을 다시 돌리지 말고, 이미 한 일로 결과 요약만 처음부터 다시 적어 주세요.`,
    ...(게임 ? ['맡은 케이스마다 `테스트 고침 끝: <tcId> · FIXED|FLAKY|NOT_FOUND · <본 것 한 줄>` 한 줄을 꼭 넣어요(고쳤으면 FIXED · 그대로 돌리니 통과했으면 FLAKY · 고칠 곳을 못 찾았으면 NOT_FOUND). 완료하지 못한 케이스는 본 것 자리에 무엇을 해 봤고 왜 못 했는지 적어요.'] : []),
    `고친 케이스마다 \`테스트 고침 고장 내 보기: <tcId> · 고장 <N> · 그 자리 빨강 <M>\` 한 줄을 꼭 넣어요(빠진 케이스: ${빠진.join(' · ')}). 고장 내 보기를 하지 않았으면 고장 0 으로 적어요.`,
    ...(게임 ? [] : ['기획서는 그대로 두고 기대 결과만 맞춘 케이스가 있으면 `테스트 고침 기획서 그대로: <tcId> · <요구사항 번호>` 줄도 빠뜨리지 말고 다시 적어요.']),
  ].join('\n');
}

/**
 * 테스트 고침 자식이 결과 요약을 빠뜨리고 끝났으면(고장 내 보기 줄이 없는 케이스가 있으면) 같은 세션을 한 번 이어 불러 요약만 다시 받는다 —
 * BTS-F10-09 시험(MQA-169 · PR #732)에서 자식이 「[단계] 결과 요약」 표지만 찍고 끝나 자동 반영이 「재지 못함」이었다 (도메인/BTS §3.12 「테스트 수정 바퀴」 3).
 * 돌려준 글은 새 결과 요약이다(처음부터 다시 적게 한다 — 붙이면 두 벌). 되묻지 않았으면 빈 글. 그래도 줄이 없으면 판정이 「재지 못함」 그대로다.
 * 고장 내 보기 단계(`[단계] 일부러 고장 내 보기` 표지)에 들어가지 않은 자식은 되묻지 않는다 — 안 한 고장 숫자를 지어 적으면 자동 반영이 된다.
 * 게임 자동 수정은 끝 줄만은 그 단계 없이도 되묻고, 그때 받은 고장 줄은 버린다
 */
export async function 요약되받기(
  것: { params?: unknown },
  자식글: string,
  세션: string | undefined,
  고장단계: boolean,
  부르기: (인자고치기: (인자: readonly string[]) => string[], 글: string) => Promise<string>,
): Promise<string> {
  const 고침 = 테스트고침읽기(것);
  // 끝 줄은 묶음(Issue Bunker 묶음 · 게임 자동 수정)이 케이스마다 싣는다 — 없으면 파일 판정이 그 케이스를 수정을 시도한 것으로 본다
  const 게임 = 고침 !== null && 고침 !== undefined && 묶음인가(고침);
  if (고침 === null || 고침 === undefined || 세션 === undefined || (!고장단계 && !게임)) return '';
  const tcIds = [...new Set(고침.cases.map((x) => x.tcId))];
  // 게임 자동 수정은 끝 줄이 없는 케이스를(단계와 상관없이 — 없으면 서버가 「다시 돌리니 통과」도 그만둠으로 끝낸다), 고장 내 보기에 들어갔으면 고쳤다면서(FIXED) 고장 줄이 없는 케이스도 짚는다
  const 끝 = 게임 ? new Map(케이스끝들읽기(자식글, tcIds).map((x) => [x.tcId, x.outcome])) : undefined;
  // 남은 Fail 수정은 held 만 뗀 FLAKY 도 고장 내 보기를 한다(authoring-test-fix-files 파일판정하기)
  const 고장볼끝 = 고침.held === true ? ['FIXED', 'FLAKY'] : ['FIXED'];
  const 빠진 = tcIds.filter((tcId) => (끝 !== undefined && !끝.has(tcId)) || (고장단계 && 고장볼끝.includes(끝?.get(tcId) ?? 'FIXED') && 고장줄읽기(자식글, tcId) === undefined));
  if (빠진.length === 0) return '';
  const 글 = 흐름풀기(await 부르기((인자) => 되묻기인자(인자, 세션), 되묻기글(빠진, 게임))).글;
  // 고장 내 보기를 안 한 자식이 되물음에 고장 숫자를 지어 적으면 자동 반영이 된다 — 그 줄은 버린다
  // 생략 줄은 남긴다. 숫자가 없고 에이전트가 그 확인 문장의 verify 부르기를 다시 확인한다. 케이스 번호 바로 뒤가 생략일 때만 생략 줄이다(고장줄읽기와 같은 형태). 숫자 뒤에 붙인 생략은 숫자로 읽힌다
  return 고장단계 ? 글 : 글.split('\n').filter((줄) => !/^[\s>*-]*테스트 고침 고장 내 보기:(?!\s*\S+\s*·\s*생략(?:\s|·|$))/.test(줄)).join('\n');
}
