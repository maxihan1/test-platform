// 돌려 본 결과 기록을 에이전트가 직접 판정한다 — 자식의 말이 아니라 Playwright json 결과로 (SPEC 도메인/작성 §3.6)

import { 사라진문구만못읽음 } from './authoring-vanishing.js';
import { lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

import { UNREAD } from '@platform/kit/protocol';

import { 다름이름, 비교다름이름 } from './authoring-app-differs.js';
import { type 구간, 내용기록, 내용때표 } from './authoring-file-times.js';
import { 보류남음 } from './authoring-held-apply.js';
import { type Fail재료, 값꼬리떼기, 값붙이기, 절차들, 절차확인들, 첫Fail } from './authoring-fail-step.js';
import { type 오류자리말, 도우미자리, 오류자리 } from './authoring-helper-rewrite.js';
import { type 끊긴판, type 케이스판, 첫줄, 케이스판읽기 } from './authoring-proc-run.js';
import { type 파일글, 품질숫자, 품질줄 } from './authoring-quality.js';
import { 살필케이스 } from './authoring-reach.js';
import { 웹멈춘것들 } from './authoring-run3-web-fail.js';
import { 계정Fail } from './authoring-web-account-diff.js';

export { 닿는파일, 살필케이스 } from './authoring-reach.js';

const 결과상한 = 50 * 1024 * 1024;
const 케이스글상한 = 1024 * 1024;
const 깊이상한 = 20;

/** 마지막 전체 돌려 보기 기록 이름. 보조 AI 가 맡은 화면들을 한 판(1번) 돌린 기록은 `gate3-part-<묶음>-<번호>.json` 이다 */
export const 끝기록형태 = /^gate3-final.*\.json$/;
export const 돌린기록형태 = /^gate3-(final|part-).*\.json$/;

/** 자식이 둔 링크 · 하드링크로 남의 파일을 읽지 않게 일반 파일 · nlink 1 · 폴더 안만 본다(산출물읽기와 같은 검사) */
export function 안전한바이트(파일: string, 자리: string, 상한: number): Buffer | null {
  const 정보 = lstatSync(파일, { throwIfNoEntry: false });
  if (정보 === undefined || !정보.isFile() || 정보.nlink !== 1 || 정보.size > 상한) return null;
  return realpathSync(파일) === join(realpathSync(자리), relative(자리, 파일)) ? readFileSync(파일) : null;
}

const 안전한글 = (파일: string, 자리: string, 상한: number): string | null => 안전한바이트(파일, 자리, 상한)?.toString('utf8') ?? null;

function 이름들(자리: string): string[] {
  try {
    return readdirSync(자리);
  } catch {
    return []; // 폴더가 없으면 기록이 없는 것이다 — 판정이 그렇게 적는다
  }
}

export interface 돌린기록 {
  이름: string;
  글: string;
}

/** `AUTHORING_GATE3_DIR` 의 돌려 본 기록. 못 읽은 파일은 깨진 글로 넘겨 판정이 「못 읽었다」로 적게 한다. `형태` 는 돌려 보기 명령의 1번 기록(`once-`)을 읽을 때만 바꾼다 */
export function 돌린기록들(결과폴더: string, 형태: { test: (이름: string) => boolean } = 돌린기록형태): 돌린기록[] {
  return 이름들(결과폴더)
    .filter((이름) => 형태.test(이름) && 이름.endsWith('.json'))
    .sort()
    .map((이름) => ({ 이름, 글: 안전한글(join(결과폴더, 이름), 결과폴더, 결과상한) ?? '{깨짐' }));
}

/**
 * 끊긴 자리부터 다시 시작할 때 임시 자리를 새로 만들면서 앞 실행의 돌려 본 기록과 서브에이전트 보고만 남긴다 (도메인/작성 §7 「이어하기」 · 2026-10-19).
 * #303 은 보고를 잃고 기록을 못 믿어 서브에이전트 넷을 다시 띄워 80분을 썼다. 그 밖의 임시 파일은 지운다 — 앞 자식이 심은 캐시를 다음 자식이 돌리지 않게.
 * 일반 파일만 옮긴다(링크 · 하드링크 · 상한 넘는 것은 버린다). 돌려준 값은 옮긴 수
 */
export function 기록남기며비우기(임시: string, 비우기: () => void): number {
  const 남길 = [
    // 1번 기록(once-)도 남긴다. 웹 준비 도우미 검사가 표본 실행 Pass 근거로 읽는다(authoring-check-web-prep · PRP-F4-01)
    // 기획서와 다름 표시도 남긴다. 없으면 이어하기 뒤 같은 케이스를 다시 실행하고 다시 판정한다(MDA #16183 → #16190).
    // Fail 을 누적으로 세는 줄(빨강.jsonl · 웹 · API 는 gate3-web)도 남긴다. 안 남겨 이어하기마다 0 부터 셌고 MDA 는 6번 초기화됐다(2026-12-07 사용자 · ARL D5)
    // 차수 기록(차수.jsonl)도 남긴다. 안 남기면 이어하기마다 1차부터 다시 세어 3차 상한이 없는 것과 같다(2026-12-09 사용자 E1)
    // 나누기 사건(phone-plan-notes.txt · authoring-phone-plan 사건적기)도 남긴다. 안 남기면 이어하기 전 부름의 한 대 이유 · 계획 틀림이 결과 요약에서 누락된다(AHI-F1-07).
    // 이름을 가져오면 phone-plan → phone-split 을 거쳐 이 파일로 도는 import 가 생겨 글자로 적는다
    // 보류 등록 기록(held-added.jsonl · authoring-held-evidence 등록기록이름)도 남긴다. 안 남기면 이어하기 뒤 빠른 검사가 앞서 등록한 보류를 막는다
    ...이름들(임시).filter((n) => 돌린기록형태.test(n) || /^gate3-(game|app)-.*\.json$/.test(n) || /^gate3-(game|app|web)-(빨강|차수)\.jsonl$/.test(n) || /^once-.*\.json$/.test(n) || /^summary-[^/]+\.md$/.test(n) || n === 내용때표 || n === 다름이름 || n === 비교다름이름 || n === 'phone-plan-notes.txt' || n === 'held-added.jsonl'), // 게임 · 앱 폰 기록(authoring-run3-game 게임기록형태 · 앱기록형태)도
    ...이름들(join(임시, 'glossary'))
      .filter((n) => n.endsWith('.md'))
      .map((n) => join('glossary', n)),
  ].flatMap((상대) => {
    const 글 = 안전한글(join(임시, 상대), 임시, 결과상한);
    return 글 === null ? [] : [{ 상대, 글 }];
  });
  비우기();
  for (const { 상대, 글 } of 남길) {
    mkdirSync(dirname(join(임시, 상대)), { recursive: true, mode: 0o700 });
    writeFileSync(join(임시, 상대), 글, { mode: 0o600 });
  }
  return 남길.length;
}

/**
 * `tests/<폴더>` 아래 .ts 파일과 고친 때(testDir 기준 경로). 링크 폴더는 lstat 이라 따라가지 않고 깊이도 묶는다 — 아주 깊은 폴더를 두면 재귀가 죽는다.
 * `기록폴더`(결과 폴더)를 주면 고친 때는 내용이 바뀐 때다(`내용때`) — 안 주면 수정 시각. 그때 `옛` 은 지금과 같은 내용이던 지난 구간이다(`내용기록`)
 */
export function 케이스파일읽기(트리: string, 폴더: string, 기록폴더?: string): (파일글 & { 때: number; 옛?: 구간[] })[] {
  const 테스트 = join(트리, 'tests');
  const 파일들: (파일글 & { 때: number })[] = [];
  const 훑기 = (자리: string, 깊이: number) => {
    if (깊이 > 깊이상한) return;
    for (const 이름 of 이름들(자리)) {
      const 길 = join(자리, 이름);
      const 정보 = lstatSync(길, { throwIfNoEntry: false });
      if (정보?.isDirectory()) 훑기(길, 깊이 + 1);
      else if (정보 !== undefined && 이름.endsWith('.ts')) {
        const 글 = 안전한글(길, 트리, 케이스글상한);
        if (글 !== null) 파일들.push({ 경로: relative(테스트, 길), 글, 때: 정보.mtimeMs });
      }
    }
  };
  훑기(join(테스트, 폴더), 0);
  if (기록폴더 === undefined) return 파일들;
  const 기록 = 내용기록(기록폴더, 파일들);
  return 파일들.map((f) => ({ ...f, ...기록.get(f.경로)! }));
}

/**
 * 작성 요약 머리에 싣는 줄 — 마지막 전체 돌려 보기 경고(있으면)와 품질 숫자. 자식이 끝난 뒤 root 가 읽는다.
 * `결과폴더` 는 자식의 `AUTHORING_GATE3_DIR` — 실행마다 새로 만들고, 끊긴 자리부터 다시 시작하면 앞 실행의 기록만 옮겨 온다(authoring-keeping).
 * `바뀐` 은 커밋한 뒤 기준과의 차이(저장소 기준 경로) — 그 파일에 닿는 케이스만 본다(살필케이스).
 * 부르는 쪽은 예외를 잡아 「끝 검사를 못 했다」로 적는다 — 이 검사로 올리기가 죽으면 안 된다
 */
export function 끝검사줄들(결과폴더: string, 트리: string, 폴더: string, 바뀐: readonly string[], 테스트수정 = false): string[] {
  const 파일들 = 케이스파일읽기(트리, 폴더, 결과폴더);
  const 바뀐테스트 = new Set([...바뀐].filter((p) => p.startsWith('tests/')).map((p) => p.slice('tests/'.length)));
  // 게임 · 앱 케이스는 잡은 폰에서 1번씩 돈다 — 그 줄은 폰끝검사(authoring-run3-game)가 쓴다
  const { 나머지 } = 앱케이스나누기(파일들, 살필케이스(파일들, 바뀐테스트));
  // held 가 달린 파일은 뺀다 — held 줄만 단 것은 다시 실행하지 않아(authoring-file-times) 앞 기록의 Fail 이 남아 있다. 사람이 값을 채울 케이스다 (2026-12-06)
  const 보류파일 = new Set(파일들.filter((f) => 보류남음(f.글)).map((f) => f.경로));
  // Fail 누적 3번으로 제외한 파일은 마지막에 다시 안 돌아 경고에 "빠진 파일"로 섞인다 — 따로 한 줄로 싣는다 (작성-에이전트.md "웹 · API 도 Fail 이 누적 3번이면")
  const 멈춘 = new Set(웹멈춘것들(결과폴더, 나머지, 보류파일).map((m) => m.파일));
  // 테스트 수정 묶음은 마지막을 1번만 실행해 3번 경고를 싣지 않는다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
  const 경고 = 테스트수정 ? null : 끝돌려보기경고(돌린기록들(결과폴더), Object.fromEntries(Object.entries(나머지).filter(([f]) => !보류파일.has(f) && !멈춘.has(f))));
  const 멈춘줄 = 멈춘.size === 0 ? null : `⚠️ 3번 Fail 로 제외해 더 수정하지 않은 웹 · API 케이스 ${멈춘.size}건 — ${[...멈춘].slice(0, 10).join(' · ')}${멈춘.size > 10 ? ` · 외 ${멈춘.size - 10}건` : ''}`;
  const 임시 = 남은임시도우미(파일들.map((f) => f.경로));
  return [...[경고, 멈춘줄, 임시].filter((줄) => 줄 !== null), 품질줄(품질숫자(파일들))];
}

/**
 * 앱 케이스 선언. 작성 컨테이너에는 폰이 없어 PC 프로젝트에서 「선언하지 않은 환경」으로 건너뛰는데,
 * 그 건너뜀에도 보류처럼 skip 표시가 붙어 3번 다 Pass 로 세졌다 — 따로 빼서 잡은 폰에서 돈 기록으로 본다 (작성 §3.6 「앱 화면」 · APP-F1-09 · PRD-F16-02)
 */
// PC 게임 케이스(윈도우 값 — 버튼 그림 케이스는 패드 값 여럿)도 웹 프로젝트에서는 「선언하지 않은 환경」으로 건너뛰어 Pass 로 세진다. android · 윈도우 값은 다른 값과 안 섞인다(K5)
const 앱케이스형태 = /platforms:\s*\[\s*(?:['"`]android['"`]\s*,?\s*\]|['"`]windows)/;

/** 볼 케이스에서 앱 케이스를 뺀다 — 돌려 보기 명령과 끝 검사가 같이 써야 한쪽은 「다 돌았다」, 한쪽은 「안 돌림」으로 엇갈리지 않는다 */
export function 앱케이스나누기(파일들: 파일글[], 볼것: Record<string, number>): { 앱: string[]; 나머지: Record<string, number> } {
  const 앱 = 파일들.filter((f) => f.경로 in 볼것 && 앱케이스형태.test(f.글)).map((f) => f.경로);
  return { 앱, 나머지: Object.fromEntries(Object.entries(볼것).filter(([f]) => !앱.includes(f))) };
}

/** 보조가 모자란 도우미를 적어 둔 `helpers/draft-<묶음>.helper.ts` 가 남았나 — 자식이 합칠 때 공용으로 옮기고 지운다 (작성 §3.6 팬아웃, 2026-10-04). 옛 자리 `components/draft-*` 도 잡는다 — 진행 중인 작업이 거기 쓸 수 있다 */
export function 남은임시도우미(경로들: string[]): string | null {
  const 남은것 = 경로들.filter((p) => /(^|\/)(components|helpers)\/draft-[^/]*\.ts$/.test(p));
  return 남은것.length === 0 ? null : `⚠️ 공용으로 옮기지 않은 임시 도우미 ${남은것.length}개 — ${남은것.join(' · ')}`;
}

/** 올리기가 부르는 문 — 끝 검사가 예외를 던져도 올리기는 간다. 경고만 하고 막지 않는 장치다 (작성 §3.6) */
export function 끝검사(결과폴더: string, 트리: string, 폴더: string, 바뀐: readonly string[], 테스트수정 = false): string[] {
  try {
    return 끝검사줄들(결과폴더, 트리, 폴더, 바뀐, 테스트수정);
  } catch (e) {
    return [`⚠️ 끝 검사를 못 했다 — ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`];
  }
}

interface 표시글 {
  type?: unknown;
  description?: unknown;
}
interface 시험글 {
  projectName?: unknown;
  status?: unknown;
  annotations?: 표시글[];
  results?: { duration?: unknown; startTime?: unknown; error?: { message?: unknown; stack?: unknown }; annotations?: 표시글[]; attachments?: { name?: unknown; body?: unknown }[] }[];
}

/**
 * 끝까지 돈 회차인가. 전체 시간 상한(`--global-timeout`)에 걸려 못 돈 회차도 `skipped` 로 적힌다(회차 기록 0개, 또는 표시 없는 1개 — 2026-10-19 실측).
 * 보류(held)의 `skipped` 는 kit 이 `test.skip` 으로 달아 `skip` 표시가 붙는다 — 그것만 돈 것으로 센다
 */
function 돌았나(t: 시험글): boolean {
  const 회차들 = t.results ?? [];
  if (회차들.length === 0) return false;
  return t.status !== 'skipped' || [...(t.annotations ?? []), ...회차들.flatMap((r) => r.annotations ?? [])].some((a) => a.type === 'skip');
}
interface 묶음글 {
  file?: unknown;
  specs?: { tests?: 시험글[] }[];
  suites?: 묶음글[];
}
interface 결과글 {
  config?: { workers?: unknown; metadata?: { slowApi?: unknown } };
  stats?: { startTime?: unknown };
  suites?: 묶음글[];
}

/** 한 파일 · 한 기기를 한 기록에서 돌린 것. 3번 돌렸으면 상태가 셋이다 */
export interface 돌린판 {
  기록: string;
  시작: number;
  느림: boolean;
  끝: boolean;
  상태들: unknown[];
  /** 돌린 회차마다 걸린 시간(ms) — 돌려 보기 명령이 다음 차례 길이를 어림한다 */
  시간들: number[];
  /** 돌린 회차마다 [시작, 끝](epoch ms) — 같이 돌다 실패한 케이스와 그때 다른 디바이스에서 돈 줄을 맞춘다 (작성 §3.6 "★ 멀티 디바이스" "검증" 2) */
  구간들?: [number, number][];
  /** 첫 Fail 한 시험의 Fail 한 회차 구간 — 한 파일에 시험이 여럿이면 구간들의 마지막이 Fail 한 회차가 아닐 수 있다 */
  빨간구간?: [number, number];
  /** Fail 한 회차의 첫 오류 줄 */
  오류: string | null;
  /** 그 오류가 난 자리가 도우미 파일이면 그 경로 — 옛 형태 · 웹 · API 케이스(authoring-helper-rewrite) */
  도우미?: string;
  /** 그 오류의 첫 Fail 확인 원본 · 단계 사진 · 오류가 난 함수 — 케이스판의 재료와 같다. 프로시저가 판정을 못 남기고 죽은 케이스도 이것을 쓴다 */
  재료?: Fail재료 & { 자리?: 오류자리말 };
  /** 옛 형태 파일만 — 사라지는 문구 확인만 못 읽어 Fail 로 안 센 그 문장(5-stable-app.md "기다림" 3) */
  사라진문구?: string;
  /** 프로시저 파일만 — kit 이 남긴 케이스마다 판정 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기」) */
  케이스들?: 케이스판[];
}

/**
 * 기록들을 `파일\0기기` 마다 돌린 판으로 모은다. 하위 묶음(describe)은 위 파일 이름을 물려받는다. 끝까지 못 돈 회차는 뺀다(돌았나).
 * 못 읽는 기록이 있으면 null — `깨진것빼기` 면 그 기록만 빼고 본다(돌려 보기 명령은 그 파일을 다시 돌리면 된다)
 */
export function 판들읽기(기록들: 돌린기록[], 깨진것빼기 = false): { 판들: Map<string, 돌린판[]>; 동시: unknown; 끊긴: Map<string, 끊긴판[]> } | null {
  const 읽은것: (결과글 & { 이름: string })[] = [];
  for (const r of 기록들) {
    try {
      읽은것.push({ ...(JSON.parse(r.글) as 결과글), 이름: r.이름 });
    } catch {
      if (!깨진것빼기) return null;
    }
  }
  const 판들 = new Map<string, 돌린판[]>();
  // 회차 기록이 있는데 못 돈 것 — 시간 상한에 걸려 돌다 끊겼다. 끊긴 프로시저를 다음 부름에서 먼저 돌리려고 따로 모은다
  const 끊긴 = new Map<string, 끊긴판[]>();
  for (const r of 읽은것) {
    const 끝 = 끝기록형태.test(r.이름);
    const 머리 = { 기록: r.이름, 시작: Date.parse(String(r.stats?.startTime)), 느림: r.config?.metadata?.slowApi === true, 끝 };
    const 모으기 = (묶음: 묶음글, 담기: (t: 시험글) => void) => {
      for (const spec of 묶음.specs ?? []) for (const t of spec.tests ?? []) 담기(t);
      for (const 안 of 묶음.suites ?? []) 모으기(안, 담기);
    };
    for (const 묶음 of r.suites ?? []) {
      if (typeof 묶음.file !== 'string') continue;
      const 이번 = new Map<string, 돌린판>();
      모으기(묶음, (t) => {
        if (typeof t.projectName !== 'string') return;
        if (!돌았나(t)) {
          const 열쇠 = `${묶음.file as string}\0${t.projectName}`;
          if ((t.results ?? []).length > 0) 끊긴.set(열쇠, [...(끊긴.get(열쇠) ?? []), { 기록: r.이름, 시작: 머리.시작 }]);
          return;
        }
        const 판 = 이번.get(t.projectName) ?? { ...머리, 상태들: [], 시간들: [], 오류: null };
        // 값을 못 읽어 끝난 단일 케이스(verify.unread)는 kit 이 test.skip(UNREAD) 로 끝낸다. 보류의 skipped 와 달리 확인을 못 한 것이라 Fail(수정할 케이스)로 센다
        const 못읽음 = t.status === 'skipped' && [...(t.annotations ?? []), ...(t.results ?? []).flatMap((회) => 회.annotations ?? [])].some((a) => a.type === 'skip' && a.description === UNREAD);
        // 사라지는 문구 확인만 못 읽고 서버 확인은 Pass 면 보류의 skipped 처럼 Pass 로 본다(5-stable-app.md "기다림" 3)
        const 사라진 = 못읽음 ? 사라진문구만못읽음(절차확인들(t.results?.at(-1)?.attachments)) : null;
        판.상태들.push(못읽음 && 사라진 === null ? 'unexpected' : t.status);
        if (사라진 !== null) 판.사라진문구 = 사라진;
        if (못읽음 && 사라진 === null && 판.오류 === null) 판.오류 = '못 읽음: verify.unread 로 끝났다';
        for (const 회 of t.results ?? []) {
          if (typeof 회.duration !== 'number') continue;
          판.시간들.push(회.duration);
          const 시작 = Date.parse(String(회.startTime));
          if (!Number.isFinite(시작)) continue;
          판.구간들 = [...(판.구간들 ?? []), [시작, 시작 + 회.duration]];
          if (t.status === 'unexpected' && 판.빨간구간 === undefined && 회.error !== undefined) 판.빨간구간 = [시작, 시작 + 회.duration];
        }
        const 오류회 = t.results?.find((회) => typeof 회.error?.message === 'string');
        const 말 = 오류회?.error?.message;
        // 옛 형태 케이스는 절차마다 남긴 첨부(platform-step)에 확인 두 값이 있다 — 확인 문장 Fail 줄에 붙인다
        if (판.오류 === null && t.status === 'unexpected' && typeof 말 === 'string') {
          판.오류 = 값붙이기(첫줄(말), 절차확인들(오류회?.attachments));
          const 도우미 = 도우미자리(오류회?.error?.stack);
          if (도우미 !== undefined) 판.도우미 = 도우미;
          const 자리 = 오류자리(오류회?.error?.stack);
          // 게임 미션은 도중에 중단돼도 남은 확인을 끝에서 Fail 로 적는다("확인 못 함 — …"). 그 확인은 중단된 오류 뒤에 난 것이라 싣지 않는다
          const { 확인, ...나머지 } = 첫Fail(절차들(오류회?.attachments));
          판.재료 = { ...나머지, ...(확인 !== undefined && /^(Error: )?검증 실패:/.test(판.오류 ?? '') ? { 확인 } : {}), ...(자리 === undefined ? {} : { 자리 }) };
        }
        const 케이스들 = 케이스판읽기(t.results);
        if (케이스들 !== undefined) 판.케이스들 = 케이스들;
        이번.set(t.projectName, 판);
      });
      for (const [기기, 판] of 이번) 판들.set(`${묶음.file}\0${기기}`, [...(판들.get(`${묶음.file}\0${기기}`) ?? []), 판]);
    }
  }
  // 마지막 전체 돌려 보기 기록만 하나씩인지 본다 — 보조 AI 는 넷이 나란히 도는 것이 처음부터 정해진 분담이고, 사람이 직접 돌린 묶음 기록은 둘일 수 있다
  return { 판들, 동시: 읽은것.filter((r) => 끝기록형태.test(r.이름)).map((r) => r.config?.workers).find((w) => w !== 1), 끊긴 };
}

/** 한 파일 · 한 기기가 현재 버전(마지막 수정 뒤)으로 어디까지 확인됐나 */
export interface 파일상태 {
  /** 돌린 기록이 하나라도 있다 */
  있음: boolean;
  /** 마지막 수정 뒤에 돌린 기록이 있다 */
  새것: boolean;
  /** 마지막 수정 뒤 · 응답 늦추기로 돌린 기록이 있다(Fail 이어도 · 몇 번이든 · 보조 것이든 마지막 것이든) — 보조 AI 가 한 판을 다시 돌 필요가 있나 */
  느린판: boolean;
  /** 마지막 수정 뒤 · 응답 늦추기로 돈 마지막 전체 돌려 보기 기록들의 회차를 합쳐 3번 이상이고 다 Pass(보류의 skipped 포함)이다.
   *  기록 하나 안의 3번이 아니어도 된다. 웹은 1차 1번 뒤 2차에 나머지를 채운다(작성-에이전트.md "웹은 1차에 한 번씩" · 2026-12-19 AHI-F2-05).
   *  보조 AI 기록은 이어받은 옛 3번 기록이어도 안 센다 — 3번은 마지막에 한 번만 돈다(작성 §3.6 · 2026-10-26 PRD-F15-01) */
  셋: boolean;
  /** 마지막 수정 뒤 · 응답 늦추기로 3번 돌린 마지막 전체 돌려 보기 기록이 있다(Fail 이어도) */
  끝세번돌림: boolean;
  /** 마지막 수정 뒤 · 응답 늦추기로 돈 마지막 전체 돌려 보기 기록들의 회차 합. 웹 마지막은 그 차수 회수까지 모자란 만큼 실행한다 */
  끝느린회차: number;
  /** 그 회차 가운데 Fail 이 있다. 웹 마지막은 수정하기 전에는 다시 실행하지 않는다. 더 실행해도 합쳐 3번 Pass 가 될 수 없다 */
  끝느린빨강: boolean;
  /** 마지막 수정 뒤 응답 늦추기로 돈 마지막 기록이 1번짜리 하나이고 확인 문장으로 빨가며, 응답을 안 늦춘 마지막 기록은 아직 없다.
   *  웹 마지막이 그 파일을 응답을 안 늦추고 1번 먼저 실행한다. 보조 한 판 뒤에 이미 했으면 수정마다 한 번이라 하지 않는다 */
  끝먼저한번: boolean;
  /** 마지막 수정 뒤 마지막 전체 돌려 보기 기록을 모두 합친 Fail 한 회차 수. 끝 검사 경고의 실패 수다 */
  끝실패: number;
  /** 마지막 수정 뒤 가장 늦은 기록이 응답을 늦춘 보조 한 판이고 확인 문장으로 다 Fail 이다 — 마지막 전체 돌려 보기가 3번 대신 응답을 안 늦추고 1번 먼저 돌린다 */
  먼저한번: boolean;
  /** 마지막 수정 뒤 가장 늦은 기록 둘이 "응답을 늦춰 확인 문장으로 다 Fail 한 기록 → 응답을 안 늦춘 마지막 1번이 같은 문장으로 Fail"이다. 3번을 안 채워도 끝난 것으로 본다.
   *  사이나 뒤에 다른 기록이 끼면 아니다 — 가끔만 Fail 하는 케이스는 3번을 돌아야 가른다 */
  같은빨강끝: boolean;
  /** 마지막 수정 뒤 마지막 전체 돌려 보기 기록 가운데 가장 늦은 것 */
  끝판: 돌린판 | null;
}

/**
 * 확인 문장이 틀려 다 Fail 한 판인가 — kit 이 본문 끝에 던지는 「검증 실패: <첫 실패 문장>」이다(`packages/kit/src/runtime/test.ts`).
 * 본문이 던진 오류(누르기 시간 초과 · 요소 없음)는 아니다. 요소가 늦게 떠 확인이 틀린 것(기다림이 빠진 케이스)도 글자로는 여기 든다 —
 * 그래서 먼저 돌리는 1번은 응답을 안 늦춘다(안 늦추면 Pass 가 된다). 한 번이라도 Pass 가 섞인 판은 가끔만 Fail 한 것이라 아니다
 */
const 확인빨강 = (p: 돌린판): boolean => p.상태들.length > 0 && p.상태들.every((s) => s === 'unexpected') && /^(Error: )?검증 실패:/.test(p.오류 ?? '');

/**
 * 회차는 기록 안 상태 수로 센다 — 케이스 파일 하나에 테스트는 하나라서(`catalog/rules.ts` · `npm run check:tests` 가 막는다) `--repeat-each=3` 이면 셋이다.
 * 「3번」은 마지막 수정 뒤 응답을 늦춘 마지막 기록들을 합쳐 센다(2026-12-19 AHI-F2-05 · 이전 버전은 기록 하나 안의 3번).
 * 돌려 보기 명령과 에이전트 판정이 이 함수 하나를 같이 쓴다
 */
export function 파일상태보기(판들: readonly 돌린판[] | undefined, 수정: number): 파일상태 {
  // 일반 회원 N 으로 회차가 다 Fail 한 결과는 판정에 넣지 않는다. 그 파일은 원래 계정으로 다시 실행해 판정한다 (작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다")
  const 쓸판들 = (판들 ?? []).filter((p) => !계정Fail(p));
  const 새것들 = 쓸판들.filter((p) => Number.isFinite(p.시작) && p.시작 >= 수정);
  const 느린것들 = 새것들.filter((p) => p.느림);
  const 끝세번들 = 느린것들.filter((p) => p.끝 && p.상태들.length >= 3);
  const 끝들 = 새것들.filter((p) => p.끝);
  const 끝느린들 = 끝들.filter((p) => p.느림);
  const 빨강수 = (p: 돌린판) => p.상태들.filter((s) => s === 'unexpected').length;
  const 끝느린회차 = 끝느린들.reduce((합, p) => 합 + p.상태들.length, 0);
  const 끝느린빨강 = 끝느린들.some((p) => 빨강수(p) > 0);
  // 응답을 안 늦춘 1번은 그 뒤에 늦춘 마지막 기록이 없을 때만 Fail 을 센다. 뒤에 늦춘 회차가 돌았으면 먼저 본 1번일 뿐이다(API 의 보조 Fail 뒤 1번 → 3번 · code-review)
  const 늦춘끝 = 끝느린들.reduce((늦음, p) => Math.max(늦음, p.시작), -Infinity);
  // 기획서와 화면이 달라 늘 Fail 한 케이스가 3번을 다 돌았다(MTW #15386 — 다 Pass 가 아닌 파일 55개 · 실패 165회).
  // 보조 한 판이 확인 문장으로 Fail 했던 파일은 마지막에 응답을 안 늦추고 1번 먼저 돌린다. 안 늦춰도 같은 문장으로 Fail 하면 타이밍과 상관없이 늘 틀리는 것이라 끝내고,
  // Pass 면(기다림이 빠졌거나 묶음 넷이 같이 돌아 Fail 했다) 응답을 늦춰 3번으로 돈다. 판정에 드는 기록은 응답을 늦춘 것과 마지막 것뿐이다
  const [늦은, 그앞] = 새것들.filter((p) => p.느림 || p.끝).sort((a, b) => b.시작 - a.시작);
  return {
    있음: 쓸판들.length > 0,
    새것: 새것들.length > 0,
    느린판: 느린것들.length > 0,
    셋: 끝느린회차 >= 3 && !끝느린빨강,
    끝세번돌림: 끝세번들.length > 0,
    끝느린회차,
    끝느린빨강,
    // 웹 1차의 느린 망 1번이 확인 문장으로 Fail 하면 보조 한 판과 같게 응답을 안 늦추고 1번 먼저 본다(작성-에이전트.md "웹 1차의 1회도 같다")
    끝먼저한번: 끝느린들.length === 1 && 끝느린들.every((p) => p.상태들.length === 1 && 확인빨강(p)) && 끝들.every((p) => p.느림),
    끝실패: 끝들.filter((p) => p.느림 || p.시작 > 늦춘끝).reduce((합, p) => 합 + 빨강수(p), 0),
    먼저한번: 늦은 !== undefined && 늦은.느림 && !늦은.끝 && 확인빨강(늦은),
    같은빨강끝:
      늦은 !== undefined && 그앞 !== undefined && 늦은.끝 && !늦은.느림 && 늦은.상태들.length === 1 && 확인빨강(늦은) && 그앞.느림 && 확인빨강(그앞) && 값꼬리떼기(그앞.오류) === 값꼬리떼기(늦은.오류),
    끝판: 끝들.length === 0 ? null : 끝들.reduce((a, b) => (b.시작 > a.시작 ? b : a)),
  };
}

/**
 * 마지막 전체 돌려 보기가 규칙대로 돌았는지 — 아니면 PR 본문 머리에 실을 경고 한 줄, 맞으면 null.
 * 올리기는 막지 않는다(막으면 다 만든 케이스를 통째로 못 쓴다 · 2026-10-03 게이트 0). 사람이 반영 전에 본다.
 *
 * - `기록들` — 마지막 전체 돌려 보기(`gate3-final*`) · 보조 AI(`gate3-part-*`) 기록. 명령 하나가 최대 10분이라 차례로 나눠 돈다
 * - `케이스수정` — 이번 작성이 닿은 케이스 파일(testDir 기준 `mkt/MKT-UI-001.spec.ts` — 결과의 최상위 `suites[].file` 과 같은 형태 · 살필케이스)마다
 *   그 파일과 그것이 쓰는 Page Object 의 가장 늦은 수정 시각. `specs[].file` 은 kit 런타임 파일이라 쓰지 않는다(2026-10-03 실측)
 *
 * 파일마다 PC 만 본다(휴대폰 Fail 은 자식이 고치거나 요약에 적는다). 마지막 수정 뒤에
 * ① 마지막 전체 돌려 보기 기록들의 응답 늦추기 회차를 합쳐 3번 이상이고 다 Pass 이고 ② 마지막 전체 돌려 보기 기록이 있어야 한다(2026-12-19 AHI-F2-05 · 이전 버전은 기록 하나 안의 3번).
 * 보조 AI 기록은 ①의 근거가 아니다 — 보조는 한 판(1번)이고, 바꾸기 전 실행을 이어받아 남은 보조 3번 기록도 안 센다.
 * 합치기가 파일을 고치면 보조 기록은 어차피 무효라 3번은 마지막 한 자리에서만 돈다(#14675 · 2026-10-26 사용자 · PRD-F15-01).
 * 실패 수는 ②의 기록을 합쳐 센다. 응답을 안 늦춘 1번은 그 뒤에 늦춘 기록이 없을 때만 든다(웹 1차 뒤의 1번은 들고, 뒤에 늦춘 3번이 돈 1번은 먼저 본 것이라 안 든다). 케이스 하나 = 테스트 하나(`catalog/rules.ts`) · 보류의 skipped 도 센다.
 * 기록은 자식이 쓴다 — 고의로 꾸미면 못 잡는다. 품질 사고를 막는 장치이지 보안 장치가 아니다.
 */
export function 끝돌려보기경고(기록들: 돌린기록[], 케이스수정: Record<string, number>): string | null {
  const 경고 = (이유: string) => `⚠️ 마지막 전체 돌려 보기가 규칙대로 돌지 않았다 — ${이유}`;
  // 바꾼 케이스 · 부품이 없으면(표만 고친 작성) 돌릴 것이 없다
  if (Object.keys(케이스수정).length === 0) return null;
  if (기록들.length === 0) return 경고('돌려 본 기록이 없다');
  const 읽음 = 판들읽기(기록들);
  if (읽음 === null) return 경고('기록을 못 읽었다');

  const 이유들: string[] = [];
  if (읽음.동시 !== undefined) 이유들.push(`동시 ${String(읽음.동시)}개로 돌렸다`);
  const 셈 = { 빠진: 0, 낡은: 0, 셋없음: 0, 끝없음: 0, 실패: 0, 빠른: 0, 두번: 0 };
  for (const [파일, 수정] of Object.entries(케이스수정)) {
    const 상태 = 파일상태보기(읽음.판들.get(`${파일}\0desktop`), 수정);
    if (!상태.있음) 셈.빠진 += 1;
    else if (!상태.새것) 셈.낡은 += 1;
    else {
      if (!상태.셋) 셈.셋없음 += 1;
      if (상태.같은빨강끝) 셈.두번 += 1;
      if (상태.끝판 === null) 셈.끝없음 += 1;
      else {
        셈.실패 += 상태.끝실패;
        // 응답을 늦춘 회차가 하나도 없는 파일만 센다. 2회로 끝낸 파일 · 웹 1차 뒤의 마지막 1번은 일부러 안 늦춘 것이다
        if (상태.끝느린회차 === 0 && !상태.같은빨강끝) 셈.빠른 += 1;
      }
    }
  }
  if (셈.빠진 > 0) 이유들.push(`돌려 보지 않은 파일 ${셈.빠진}개`);
  if (셈.낡은 > 0) 이유들.push(`마지막으로 돌린 뒤에 고친 파일 ${셈.낡은}개`);
  if (셈.셋없음 > 0) 이유들.push(`마지막 수정 뒤 합쳐 3번 Pass 하지 못한 파일 ${셈.셋없음}개`);
  if (셈.끝없음 > 0) 이유들.push(`마지막 전체 돌려 보기에서 빠진 파일 ${셈.끝없음}개`);
  if (셈.실패 > 0) 이유들.push(`실패 ${셈.실패}회`);
  // 실패 수가 준 이유가 회수를 줄여서인지 케이스가 나아져서인지 사람이 가를 수 있게
  if (셈.두번 > 0) 이유들.push(`같은 확인 문장으로 두 번 Fail 해 3번을 안 채운 파일 ${셈.두번}개`);
  if (셈.빠른 > 0) 이유들.push(`서버 응답을 늦추지 않고 돈 파일 ${셈.빠른}개`);
  return 이유들.length === 0 ? null : 경고(이유들.join(' · '));
}
