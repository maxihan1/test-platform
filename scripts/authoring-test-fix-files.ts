// 테스트 수정 묶음의 파일마다 판정 — 맡은 케이스가 든 파일마다 자동 반영 조건을 재고, 못 지킨 파일 · 시간 안에 못 끝낸 파일은 PR 에서 제외한다 (도메인/BTS §3.12 "테스트 수정 묶음" 6 · §7)
// 이전 버전은 PR 하나를 통째로 쟀다(authoring-test-fix.ts 자동병합재기). 재는 조건은 그대로이고 단위만 파일이다

import { rmSync } from 'node:fs';
import { basename, join } from 'node:path';

import { type 걸린이유, type 케이스끝, type 파일끝, 이유글 } from '../apps/admin/src/bts/gameFixShared.js';
import { type 잴건, 고장줄읽기, 고치기전후, 기대변경인가, 자동병합재기, 케이스경로 } from './authoring-fix-measure.js';
import type { 기준프로시저 } from './authoring-apply-proc.js';
import { 사본으로복원 } from './authoring-fix-snapshot.js';
import { 케이스조각들 } from './authoring-proc-pieces.js';
import { type 테스트고침요청, 테스트고침줄 } from './authoring-test-fix-request.js';
import { 고친뒤안돌았나, 다시돌림글, 다시돌림세기, 케이스고친곳읽기, 케이스끝들읽기 } from './authoring-test-fix.js';
import { type 돌려보기결과, 돌려보기읽기, 케이스목록읽기 } from './authoring-trials.js';

export interface 묶음판정 {
  /** result.testFix.files — 수정을 시도한 케이스(FLAKY · NOT_FOUND 밖)가 든 파일마다 한 줄. 그런 케이스가 없는 파일은 cases 로만 싣는다 */
  files: 파일끝[];
  /** result.testFix.cases — 맡은 케이스마다. 제외한 파일의 케이스는 NOT_FOUND 다. note 는 Issue Bunker 묶음이면 자식이 해 본 것이고, 그 밖의 묶음은 제외 이유 글이다 */
  cases: 케이스끝[];
  /** PR 에 든 케이스 — 다시 돌린 횟수를 이것만 센다 */
  든케이스: string[];
  /** PR 에 든 파일에서 기대 결과가 변경됐는데 기획서 근거(이번 변경 · `기획서 그대로` 줄)가 없는 맡은 케이스 — PR 머리에 이름을 적어 사람이 본다 */
  근거없음: string[];
  /** 기준 버전으로 복원할 tests 아래 파일 — 변경됐는데 PR 에 들지 않는 것 */
  복원: string[];
  /** PR 헤더 · result.testFix.prdChanged · 기획서 업로드에 쓰는 요구사항 번호 — PR 에 든 케이스가 커버하는 것만 */
  기획서변경: string[];
  /** 기획서 변경에서 뺀 번호 — PR 에서 제외한 파일의 케이스가 커버하고 PR 에 든 케이스는 커버하지 않는다 */
  업로드제외: string[];
  /** 번호를 뺐는데 PR 에 남은 맡은 파일 밖 테스트 파일 — 뺀 번호로 다시 쓴 것일 수 있어 사람이 반영할 때 본다 */
  확인할파일: string[];
}

/** 자동 반영에 걸린 이유 가운데 파일을 뺄 이유 하나 — 기대 결과 변경은 기획서 변경과 함께면 PR 에 남아 따로 본다 */
const 뺄이유 = (걸림: readonly 걸린이유[]): 걸린이유 | undefined => 걸림.find((k) => k !== 'EXPECTED_CHANGED');

/**
 * 자식 결과 요약의 `테스트 고침 기획서 그대로: <tcId> · <요구사항 번호>` — 앞 작성이 기획서를 이미 변경해 이번에는 테스트만 맞춘 케이스다.
 * 그 케이스가 커버하는 번호일 때만 근거로 본다. 글이 맞는지는 사람이 반영할 때 본다(기대 결과가 변경된 PR 은 자동 반영하지 않는다)
 */
function 기획서그대로(자식출력: string, 요구: (tcId: string) => readonly string[]): Set<string> {
  const 줄들 = [...자식출력.matchAll(/^[\s>*-]*테스트 고침 기획서 그대로:\s*[`*]*([A-Za-z0-9-]+)(.*)$/gm)].map((m) => ({ tcId: m[1]!, 번호들: m[2]!.match(/[A-Za-z0-9-]+/g) ?? [] }));
  return new Set(줄들.filter((x) => x.번호들.some((r) => 요구(x.tcId).includes(r))).map((x) => x.tcId));
}

/**
 * 받아들이는 기준에서 세지 않을 맡지 않은 케이스. 같은 프로시저라 같이 실행됐을 뿐이고 이번 작성에서 한 번도 Pass 하지 못했으면 수정 전부터 Fail 이다(MDA #16848).
 * Pass 했다가 Fail 로 변한 케이스는 이번 수정 탓일 수 있어 넣지 않는다. `셀` 은 맡은 케이스와 이번에 다시 쓴 케이스다.
 * `변경파일케이스`(PR 에 드는 변경된 파일의 케이스)는 Fail 기록이 두 번은 있어야 한다 — 하나뿐이면 수정 전 기록이 없어 이번 수정 탓인지 모른다.
 * `정식막힘` 은 수정 전 실행 없이 바로 수정한 앱 케이스 뒤에서 정식 실행 때 막힌 케이스다. 그 막힘을 수정 전 기록 한 번으로 센다(authoring-fix-first.ts 뒤막힘)
 */
export const 맡지않은실패 = (시도: 돌려보기결과, 셀: ReadonlySet<string>, 변경파일케이스: ReadonlySet<string> = new Set(), 정식막힘: ReadonlySet<string> = new Set()): string[] =>
  Object.entries(시도.cases).flatMap(([t, c]) => (셀.has(t) || c.pass > 0 || (변경파일케이스.has(t) && c.fail + c.blocked + (정식막힘.has(t) ? 1 : 0) < 2) ? [] : [t]));

/** 파일의 케이스 가운데 글이 변경된 것 */
const 변경된케이스 = (앞: string | null, 뒤: string | null): string[] => {
  const 앞글 = new Map((앞 === null ? [] : 케이스조각들(앞)).map((c) => [c.tcId, c.글]));
  return (뒤 === null ? [] : 케이스조각들(뒤)).flatMap((c) => (앞글.get(c.tcId) === c.글 ? [] : [c.tcId]));
};

/**
 * 파일마다 판정. 고장 내 보기까지 못 간 케이스(고장 0 · 예산을 넘겨 끊긴 묶음이면 고장 줄이 없는 것도)가 든 파일을 "시간 안에 수정하지 못했어요"로 뺀다.
 * 자식이 예산에 맞춰 스스로 끝내며 고장 0 으로 적은 것을 "찾지 못한 고장"이라고 하면 사람이 확인 문장을 의심한다(2026-12-11 MDA 47건).
 * 맡은 케이스 파일 밖의 테스트 파일이 변경됐으면(못 읽었으면) 맡은 파일이 그 변경에 기댈 수 있어 모든 파일을 "재지 못함"으로 뺀다.
 * 단 기획서를 변경한 묶음은 같은 요구사항을 커버하는 다른 케이스도 다시 쓰므로(명세 3) 그 파일은 PR 에 그대로 두고 막지 않는다 — 기획서 변경이 든 PR 은 사람이 반영한다.
 * 기대 결과가 변경된 파일은 그 파일 케이스의 요구사항이 이번 기획서 변경에 들 때만 PR 에 남긴다 — 사람 판정이 근거다.
 * 앞 작성이 기획서를 이미 변경했으면 그 파일 케이스의 `기획서 그대로` 줄이 있을 때 남긴다 (2026-12-16 사용자).
 * 요구사항이 현재 버전에 없는(서버가 실은 reqIds 가 빈) 케이스는 [화면이 맞음]이거나 기대 결과가 변경됐으면 "기획서에 그 요구사항이 없어요"로 뺀다 (명세 3 · 8)
 * PR 에서 제외한 파일의 케이스가 커버하고 PR 에 든 케이스는 커버하지 않는 기획서 변경 번호는 업로드에서 빼고, 줄어든 번호로 다시 판정한다 — 테스트는 복원되는데 기획서만 변경되면 서로 어긋난다 (명세 6 · 2026-12-14 사용자 LEFT-F1-83).
 * 수정을 시도하지 않은 케이스(FLAKY · NOT_FOUND)만 커버하는 번호는 그대로 둔다 — 제외한 파일이 아니다.
 * 번호가 모두 빠지면 기획서 변경이 없는 묶음의 규칙(맡은 파일 밖 변경이면 모두 재지 못함)을 따른다. 일부만 빠지면 판정은 그대로다
 */
export function 파일판정하기(o: {
  고침: 테스트고침요청;
  자식출력: string;
  비밀: readonly string[];
  예산넘음: boolean;
  /** 케이스가 든 파일(저장소 기준 경로)과 고치기 전 · 뒤 글 */
  재기: (tcId: string) => Omit<잴건, 'tcId'> & { 경로: string };
  /** 기준과 비교해 변경된 tests 아래 파일 — 못 읽었으면 null */
  바뀐: readonly string[] | null;
  기획서변경: readonly string[];
  /** 마지막으로 변경된 뒤 실행한 기록이 없는 파일 — 일부러 낸 고장이 남았거나 한 번도 안 돌린 수정이라 뺀다. 이유는 시간을 넘겨 끊겼으면 시간 부족, 아니면 재지 못함이다 */
  실행안됨?: (경로: string) => boolean;
}): 묶음판정 {
  const tcIds = [...new Set(o.고침.cases.map((x) => x.tcId))];
  const 끝 = new Map(케이스끝들읽기(o.자식출력, tcIds, o.비밀).map((x) => [x.tcId, x]));
  const 잼 = new Map(tcIds.map((t) => [t, o.재기(t)]));
  const 맡은파일 = new Set([...잼.values()].map((x) => x.경로));
  const 딴파일 = o.바뀐 === null || (o.기획서변경.length === 0 && o.바뀐.some((f) => !맡은파일.has(f)));
  // 남은 Fail 수정의 FLAKY 는 held 줄만 뗀 파일이다 — 수정한 케이스처럼 판정해 PR 에 넣는다(고장 내 보기도 한다 · 작성-케이스 "남은 Fail 수정")
  const 안든끝 = o.고침.held === true ? ['NOT_FOUND'] : ['FLAKY', 'NOT_FOUND'];
  const 시도 = tcIds.filter((t) => !안든끝.includes(끝.get(t)?.outcome ?? 'FIXED'));
  const 파일별 = new Map<string, string[]>();
  for (const t of 시도) 파일별.set(잼.get(t)!.경로, [...(파일별.get(잼.get(t)!.경로) ?? []), t]);
  const 요구 = (t: string) => o.고침.cases.find((x) => x.tcId === t)?.reqIds ?? [];
  const 화면이맞음 = (t: string) => o.고침.issues?.find((i) => i.issueKey === o.고침.cases.find((x) => x.tcId === t)?.issueKey)?.from === 'SCREEN_RIGHT';
  const 요구없음 = (t: string) => o.고침.issues !== undefined && 요구(t).length === 0;

  const 그대로 = 기획서그대로(o.자식출력, 요구);
  const 근거 = (t: string) => 그대로.has(t) || 요구(t).some((r) => o.기획서변경.includes(r));

  const 하나 = (path: string, cs: string[]): 파일끝 => {
    const 뺌 = (why: 파일끝['why']): 파일끝 => ({ path, tcIds: cs, outcome: 'DROPPED', why });
    if (딴파일) return 뺌('NOT_MEASURED');
    const 고장수 = (t: string): number => {
      const 줄 = 고장줄읽기(o.자식출력, t);
      return 줄 === undefined ? (o.예산넘음 ? 0 : 1) : '생략' in 줄 ? 1 : 줄.고장;
    };
    if (cs.some((t) => 고장수(t) < 1)) return 뺌('BUDGET');
    if (o.실행안됨?.(path) === true) return 뺌(o.예산넘음 ? 'BUDGET' : 'NOT_MEASURED');
    if (cs.some((t) => 화면이맞음(t) && 요구없음(t))) return 뺌('NO_REQ');
    const 걸림 = 자동병합재기(
      cs.map((t) => ({ tcId: t, ...잼.get(t)! })),
      o.자식출력,
      (o.바뀐 ?? []).filter((f) => f === path),
      o.고침.held === true,
      new Map(o.고침.cases.flatMap((x) => (x.생략 === undefined ? [] : [[x.tcId, x.생략] as const]))),
    );
    const 이유 = 뺄이유(걸림);
    if (이유 !== undefined) return 뺌(이유);
    if (!걸림.includes('EXPECTED_CHANGED')) return { path, tcIds: cs, outcome: 'IN_PR' };
    if (cs.some(근거)) return { path, tcIds: cs, outcome: 'IN_PR', why: 'EXPECTED_CHANGED' };
    return 뺌(cs.every(요구없음) ? 'NO_REQ' : 'EXPECTED_CHANGED');
  };
  const files = [...파일별].map(([path, cs]) => 하나(path, cs));

  const 파일끝 = new Map(files.flatMap((f) => f.tcIds.map((t) => [t, f] as const)));
  // Issue Bunker 묶음은 PR 에서 뺀 파일의 케이스에 해 본 것(고친 곳 · 본 것)을 싣는다. 서버가 제외 이유 뒤에 붙여 두고 다음 묶음에 prior 로 넘긴다 (도메인/BTS §3.12 "테스트 수정 묶음" 2 · 6)
  const 고친곳 = o.고침.issues === undefined ? undefined : 케이스고친곳읽기(o.자식출력, o.고침.cases, o.비밀);
  const 해본것 = (t: string, 본것: string | undefined): string =>
    [...new Set([고친곳?.get(t), 본것].filter((x): x is string => x !== undefined && x !== ''))].join(' · ').slice(0, 300);
  const cases = tcIds.map((t): 케이스끝 => {
    const 적은 = 끝.get(t);
    const f = 파일끝.get(t);
    if (f === undefined) return 적은!; // 시도하지 않은 케이스는 자식이 FLAKY · NOT_FOUND 로 적은 것이다
    if (f.outcome === 'DROPPED' && 고친곳 === undefined) return { tcId: t, outcome: 'NOT_FOUND', note: 이유글[f.why!] };
    if (f.outcome === 'DROPPED') {
      const 해본 = 해본것(t, 적은?.note);
      return { tcId: t, outcome: 'NOT_FOUND', ...(해본 === '' ? {} : { note: 해본 }) };
    }
    return { tcId: t, outcome: 적은?.outcome === 'FLAKY' ? 'FLAKY' : 'FIXED', ...(적은?.note === undefined ? {} : { note: 적은.note }) };
  });
  const 든파일 = new Set(files.filter((f) => f.outcome === 'IN_PR').map((f) => f.path));
  const 든케이스 = files.filter((f) => f.outcome === 'IN_PR').flatMap((f) => f.tcIds);
  const 커버 = (tcIds: readonly string[], r: string) => tcIds.some((t) => 요구(t).includes(r));
  const 뺀케이스 = files.filter((f) => f.outcome === 'DROPPED').flatMap((f) => f.tcIds);
  const 남길 = o.기획서변경.filter((r) => !커버(뺀케이스, r) || 커버(든케이스, r));
  if (남길.length < o.기획서변경.length) {
    const 다시 = 파일판정하기({ ...o, 기획서변경: 남길 });
    return { ...다시, 업로드제외: o.기획서변경.filter((r) => !남길.includes(r)), 확인할파일: (o.바뀐 ?? []).filter((f) => !맡은파일.has(f)) };
  }
  return {
    files,
    cases,
    든케이스,
    근거없음: files.filter((f) => f.outcome === 'IN_PR' && f.why === 'EXPECTED_CHANGED').flatMap((f) => f.tcIds.filter((t) => !근거(t) && 기대변경인가(잼.get(t)!.앞, 잼.get(t)!.뒤, t))),
    // 기획서를 변경한 묶음의 맡지 않은 파일(같은 요구사항의 다른 케이스)은 PR 에 남긴다 — 그 밖에는 위에서 모든 파일을 뺐다
    복원: (o.바뀐 ?? []).filter((f) => 맡은파일.has(f) && !든파일.has(f)),
    기획서변경: [...o.기획서변경],
    업로드제외: [],
    확인할파일: [],
  };
}

/**
 * 기대 결과가 그대로인 파일을 먼저 반영하려고 사람이 반영할 파일을 PR 에서 뗀다 (도메인/BTS §3.12 "테스트 수정 묶음" 6 "먼저 반영" · 결정 31).
 * 사람이 반영할 파일은 기대 결과가 변경된 파일, 맡은 케이스가 이번 기획서 변경 번호를 커버하는 파일, 기획서 변경 때문에 같이 다시 쓴 맡지 않은 파일이다.
 * 뗀 파일은 복원하고 기획서도 업로드하지 않는다. 서버가 뗀 케이스의 줄을 대기열에 다시 넣고 다음 정각에 그 줄만 묶는다(personMerge).
 * Issue Bunker 묶음만 나눈다. personMerge 묶음은 다시 나누지 않고, 남는 파일이 없거나 뗄 파일이 없으면 그대로다
 */
export function 먼저반영나누기(판정: 묶음판정, 고침: 테스트고침요청, 바뀐: readonly string[] | null): 묶음판정 {
  if (고침.issues === undefined || 고침.personMerge === true) return 판정;
  const 요구 = (t: string) => 고침.cases.find((x) => x.tcId === t)?.reqIds ?? [];
  const 사람 = (f: 파일끝) => f.outcome === 'IN_PR' && (f.why === 'EXPECTED_CHANGED' || f.tcIds.some((t) => 요구(t).some((r) => 판정.기획서변경.includes(r))));
  const 뗄 = 판정.files.filter(사람);
  const 밖 = (바뀐 ?? []).filter((f) => !판정.복원.includes(f) && !판정.files.some((x) => x.path === f));
  if (!판정.files.some((f) => f.outcome === 'IN_PR' && !사람(f)) || (뗄.length === 0 && 밖.length === 0)) return 판정;
  const 뗀케이스 = new Set(뗄.flatMap((f) => f.tcIds));
  return {
    files: 판정.files.map((f) => (사람(f) ? { ...f, outcome: 'DROPPED', why: 'PRD_WAIT' } : f)),
    cases: 판정.cases.map((c) => (뗀케이스.has(c.tcId) ? { tcId: c.tcId, outcome: 'NOT_FOUND', ...(c.note === undefined ? {} : { note: c.note }) } : c)),
    든케이스: 판정.든케이스.filter((t) => !뗀케이스.has(t)),
    근거없음: [],
    복원: [...판정.복원, ...뗄.map((f) => f.path), ...밖],
    기획서변경: [],
    업로드제외: [],
    확인할파일: [],
  };
}

/** PR 본문 머리의 파일 판정 줄 — 뺀 파일과 이유가 보이게 */
export function 파일판정줄(판정: 묶음판정): string[] {
  const 볼파일 = 판정.확인할파일.length === 0 ? '' : ` 맡은 파일 밖에서 변경된 ${판정.확인할파일.join(' · ')} 가 이 번호로 다시 쓴 것이면 반영하기 전에 빼 주세요`;
  const 제외줄 = 판정.업로드제외.length === 0 ? [] : [`기획서 업로드에서 뺀 요구사항: ${판정.업로드제외.join(' · ')}. PR 에서 제외한 파일의 케이스만 커버해요.${볼파일}`];
  const 근거줄 = 판정.근거없음.length === 0 ? [] : [`기대 결과가 변경됐는데 기획서 근거 줄이 없는 케이스: ${판정.근거없음.join(' · ')}. 반영하기 전에 기획서와 비교해 주세요`];
  return [...제외줄, ...근거줄, ...판정.files.map((f) => `파일 판정: ${f.path} · ${f.tcIds.join(', ')} · ${f.outcome === 'IN_PR' ? `PR 에 넣음${f.why === undefined ? '' : `(${이유글[f.why]})`}` : `제외 — ${이유글[f.why!]}`}`)];
}

type 깃 = (인자: string[]) => { ok: boolean; 낸것: string; 이유?: string };

/**
 * 묶음 자식이 끝난 뒤 · 올리기 전 — 파일마다 판정하고 PR 에 들지 않을 파일을 기준 버전으로 복원한 뒤 PR 머리 줄(테스트 고침 · 파일 판정)을 짓는다.
 * `뺄케이스` 는 받아들이는 기준에서 세지 않을 케이스다(PR 에서 뺀 케이스 · 맡지 않았고 수정 전부터 Fail 인 케이스).
 * PR 에 든 파일이 없으면 복원하지 않는다 — PR 을 열지 않고 완료로 보고한다(authoring-run). 복원에 실패하면 이유를 돌려준다(뺀 파일이 PR 에 실리면 안 된다)
 */
export function 묶음마무리(o: {
  고침: 테스트고침요청;
  자식출력: string;
  비밀: readonly string[];
  예산넘음: boolean;
  기획서변경: readonly string[];
  /** 작업 트리 · 그 안의 git · 기준 SHA · 기준 tests 목록(`git ls-tree -r -z`) · 케이스 폴더 · 기준 프로시저 · 돌려 본 기록 자리 */
  트리: string;
  깃: 깃;
  기준: string;
  기준목록글: string;
  폴더: string;
  프로시저들?: readonly 기준프로시저[];
  결과폴더: string;
  바뀐: () => readonly string[] | null;
}): { 판정: 묶음판정; 줄: string[]; 뺄케이스: Set<string> } | { 이유: string } {
  // 마지막 보통 실행 뒤에 변경되고 실행되지 않은 파일은 그 실행 때 내용으로 복원한 뒤 판정한다. 끊긴 고장 내 보기가 남긴 고장도 여기서 복원된다
  const 복원한 = 사본으로복원(o.결과폴더, o.트리);
  if (복원한.length > 0) console.log(`[테스트 고침] 마지막 보통 실행 뒤에 변경된 파일 ${복원한.length}건을 그 실행 때 내용으로 복원했다: ${복원한.join(' · ')}`);
  const 바뀐 = o.바뀐();
  const 맡은파일 = new Map<string, string[]>();
  const 판정 = 먼저반영나누기(
    파일판정하기({
      ...o,
      재기: (tcId) => {
        const r = 고치기전후(o.기준목록글, o.트리, o.깃, tcId, o.프로시저들);
        const 경로 = 케이스경로(o.기준목록글, tcId, o.프로시저들) ?? r.파일 ?? `tests/${o.폴더}/${tcId}.spec.ts`;
        맡은파일.set(경로, 변경된케이스(r.앞, r.뒤));
        return { ...r, 경로 };
      },
      바뀐,
      실행안됨: (경로) => 고친뒤안돌았나(o.결과폴더, o.트리, 경로),
    }),
    o.고침,
    바뀐,
  );
  if (판정.든케이스.length > 0) {
    const 기준에있나 = new Set(o.기준목록글.split('\0').map((x) => x.split('\t')[1]));
    for (const f of 판정.복원) {
      if (!기준에있나.has(f)) {
        rmSync(join(o.트리, f), { force: true });
        continue;
      }
      const r = o.깃(['checkout', o.기준, '--', f]);
      if (!r.ok) return { 이유: `PR 에서 제외할 파일을 기준 버전으로 복원하지 못했다(${f}): ${r.이유 ?? ''}` };
    }
  }
  const 맡은 = [...new Set(o.고침.cases.map((x) => x.tcId))];
  const 목록 = 케이스목록읽기(o.트리);
  const 파일케이스 = (f: string) => 목록(f.replace(/^tests\//, '')) ?? [basename(f, '.spec.ts')];
  const 든변경 = (바뀐 ?? []).filter((f) => f.endsWith('.spec.ts') && !판정.복원.includes(f));
  // 맡은 프로시저 파일 안에서 기획서 변경으로 같이 다시 쓴 케이스도 센다. 파일은 여럿이 같이 쓰므로 글이 변경된 케이스만 본다
  const 다시쓴 = 든변경.flatMap((f) => 맡은파일.get(f) ?? 파일케이스(f));
  const 시도 = 돌려보기읽기(o.결과폴더, o.트리);
  const 뺄케이스 = new Set([...맡은.filter((t) => !판정.든케이스.includes(t)), ...('이유' in 시도 ? [] : 맡지않은실패(시도, new Set([...맡은, ...다시쓴]), new Set(든변경.flatMap(파일케이스)), new Set(o.고침.cases.flatMap((x) => x.뒤막힘 ?? []))))]);
  return { 판정, 뺄케이스, 줄: [테스트고침줄(o.고침, 다시돌림글(다시돌림세기(o.결과폴더, 판정.든케이스, o.트리)), 판정.기획서변경), ...파일판정줄(판정)] };
}
