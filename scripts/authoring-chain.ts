// 맥이 git·gh 를 어떻게 부를지 정하는 순수 함수. 껍데기(authoring-agent)는 여기서 받은 인자를 셸 없이 그대로 친다
//
// **셸 문자열이 아니라 인자 배열이다.** 요약·제목에 따옴표나 `$` 가 섞여도 해석될 자리가 없다.

import { 펀QA인가 } from '../apps/admin/src/authoring/funQa.js';
import type { 펀QA담당 } from './authoring-copy.js';
import { main만적용거슬러, merge커밋인가 } from './authoring-main-only.js';

export interface 명령 {
  명령: string;
  인자: string[];
}

/**
 * 자식 `claude -p` 의 환경. 자식은 셸 전체를 가지므로 `Bash(git:*)` 같은 이름 막기는 `/usr/bin/git`·`sh -c` 로
 * 비껴간다. **막는 것은 이 환경이다** — GitHub 자격증명이 없으면 push·PR·병합을 못 한다.
 * gh 는 `GH_TOKEN` 이 있으면 keychain 을 안 보므로 무효값으로 덮는다. `credential.helper` 를 빈 값으로 두면
 * 시스템 설정의 osxkeychain 까지 목록에서 지워진다.
 */
export function 자식환경(
  부모: Record<string, string | undefined>,
  빈gh설정폴더: string,
  피그마토큰?: string,
): Record<string, string | undefined> {
  // PARAMETERS 는 COUNT 보다 우선해 빈 credential.helper 를 덮을 수 있다
  // 에이전트 토큰도 뺀다 — 자식이 들면 남의 줄을 집고 끝낼 수 있다. Claude 구독 토큰은 자식 claude 가 써야 해서 둔다
  const { SSH_AUTH_SOCK: _소켓, GIT_CONFIG_PARAMETERS: _설정, AUTHORING_AGENT_TOKEN: _토큰, ...나머지 } = 부모;
  const 숫자 = /^\d+$/.test(부모.GIT_CONFIG_COUNT ?? '');
  // 셀 수 없으면 부모 것을 다 지우고 0 부터 — 남겨 두면 어느 번호가 살아 있는지 알 수 없다
  if (!숫자) for (const 키 of Object.keys(나머지)) if (/^GIT_CONFIG_(KEY|VALUE)_/.test(키)) delete 나머지[키];
  const 번째 = 숫자 ? Number(부모.GIT_CONFIG_COUNT) : 0;
  return {
    ...나머지,
    GH_TOKEN: 'authoring-child-has-no-github',
    GITHUB_TOKEN: 'authoring-child-has-no-github',
    GH_CONFIG_DIR: 빈gh설정폴더,
    GIT_CONFIG_COUNT: String(번째 + 1),
    [`GIT_CONFIG_KEY_${번째}`]: 'credential.helper',
    [`GIT_CONFIG_VALUE_${번째}`]: '',
    GIT_TERMINAL_PROMPT: '0',
    GIT_ASKPASS: '/usr/bin/false',
    SSH_ASKPASS: '/usr/bin/false',
    // 탐색 도구(playwright cli)는 기본이 Google Chrome 인데 작성 컨테이너엔 Chromium 뿐이다 — 데스크톱 케이스와 같은 브라우저로 연다.
    // 운영자가 정해 둔 값이 있으면 그것을 쓴다 (PRD-F14-01)
    PLAYWRIGHT_MCP_BROWSER: 나머지.PLAYWRIGHT_MCP_BROWSER ?? 'chromium',
    ...(피그마토큰 === undefined ? {} : { FIGMA_TOKEN: 피그마토큰 }),
  };
}

export function 올릴브랜치(번호: number): string {
  return `author-${번호}`;
}

/**
 * 진짜 main 을 GitHub 에 묻는다. `refs/remotes/origin/main` 은 맥의 로컬 참조라 자식이 옮겨 놓으면
 * 판정·커밋수의 기준이 속는다. 껍데기는 이 SHA 를 `git fetch origin <sha>` 로 받아 두고 쓴다.
 */
export const 진짜main인자 = ['ls-remote', 'origin', 'refs/heads/main'];

/** ls-remote 출력에서 main SHA 를 뽑는다. 정확히 한 줄이 아니면 `null` — 지어내지 않는다 */
export function 진짜main풀기(낸것: string): string | null {
  const 줄들 = 낸것.split('\n').filter((줄) => 줄 !== '');
  if (줄들.length !== 1) return null;
  return /^([0-9a-f]{40})\trefs\/heads\/main$/.exec(줄들[0]!)?.[1] ?? null;
}

/**
 * 요청 하나에 브랜치 하나(`author-<뿌리>`) — 이어서 작성 · 다시 작성은 앞 실행의 커밋을 새 커밋 하나로 갈아 끼운다.
 * 덮어쓰기는 **에이전트가 자기 브랜치에만** 한다(CLAUDE.md §5 예외, 2026-09-29 사용자). 사람이 올린 커밋이 머리에 있으면
 * `덮어쓸수없는이유` 가 먼저 막는다
 */
export function 푸시인자(번호: number): string[] {
  return ['push', '--force', 'origin', `HEAD:refs/heads/${올릴브랜치(번호)}`];
}

type 치기 = (명령: string, 인자: string[]) => { ok: boolean; 낸것: string; 이유?: string };

/**
 * 덮어써도 되나 — 원격 머리 커밋이 **이 요청 번호로** 에이전트가 올린 모양(`커밋메시지`)일 때만 (2026-09-29 계획 검토 · 검사).
 * `그만` 은 다시 해도 같은 것(사람 커밋 · 이상한 머리) — 못 읽은 것은 네트워크일 수 있어 `다시하며` 가 다시 해 본다
 */
export function 덮어쓸수없는이유(친다: 치기, 번호: number): { 이유: string; 그만: boolean } | null {
  const 브랜치 = 올릴브랜치(번호);
  const 원격 = 친다('git', ['ls-remote', 'origin', `refs/heads/${브랜치}`]);
  if (!원격.ok) return { 이유: `원격 ${브랜치} 를 못 읽었다: ${원격.이유 ?? ''}`, 그만: false };
  const 머리 = 원격.낸것.split('\t')[0]?.trim() ?? '';
  if (머리 === '') return null;
  // 인자로 넘기기 전에 모양을 본다 — `-` 로 시작하면 옵션으로 읽힌다
  if (!/^[0-9a-f]{40}$/.test(머리)) return { 이유: `원격 ${브랜치} 헤드가 커밋 번호 형태가 아니다`, 그만: true };
  const 받음 = 친다('git', ['fetch', '--quiet', 'origin', 머리]);
  if (!받음.ok) return { 이유: `원격 ${브랜치} 헤드를 못 받았다: ${받음.이유 ?? ''}`, 그만: false };
  const 제목 = 친다('git', ['log', '-1', '--format=%s', 머리]);
  if (!제목.ok) return { 이유: `원격 ${브랜치} 헤드 커밋을 못 읽었다: ${제목.이유 ?? ''}`, 그만: false };
  const 에이전트것 = (글: string) => new RegExp(`^\\[WS-작성\\] \\S+ 작성 요청 ${String(번호)}번 케이스$`).test(글.trim());
  if (에이전트것(제목.낸것)) return null;
  const 사람것 = { 이유: `${브랜치} 의 마지막 커밋이 에이전트 것이 아니다(사람이 푸시한 커밋) — 대체하지 않는다. 사람이 그 커밋을 PR 에 포함시키거나 브랜치에서 뺀 뒤 다시 이어서 작성한다`, 그만: true };
  // main 을 적용하기만 한 merge 커밋([Update branch])은 첫째 부모로 거슬러 가 에이전트 커밋이면 덮어쓴다 (작성-케이스.md "main 을 먼저 적용" · ARL D11)
  if (!merge커밋인가(친다, 머리)) return 사람것;
  const 메인 = 친다('git', 진짜main인자);
  const mainSha = 메인.ok ? 진짜main풀기(메인.낸것) : null;
  if (mainSha === null || !친다('git', ['fetch', '--quiet', 'origin', mainSha]).ok) return { 이유: `main 을 못 받아 ${브랜치} 헤드의 merge 커밋을 확인하지 못했다`, 그만: false };
  const 결과 = main만적용거슬러(친다, 머리, mainSha, (c) => 에이전트것(친다('git', ['log', '-1', '--format=%s', c]).낸것));
  return 결과 === true ? null : 결과 === false ? 사람것 : { 이유: 결과.이유, 그만: false };
}

/** 이미 열린 PR 을 이어 쓸 때 본문(요구사항 표 · 작성 요약)을 이번 실행 것으로 바꾼다 */
export function PR본문고치기인자(prUrl: string, 본문: string): string[] {
  return ['pr', 'edit', prUrl, '--body', 본문];
}

export function 커밋메시지(번호: number, 서비스: string): string {
  return `[WS-작성] ${서비스} 작성 요청 ${번호}번 케이스`;
}

/**
 * PR 제목 — 「테스트 수정」 고침(params.testFix)이면 이슈 키(게임 자동 수정은 실행 번호) · 고친 tcId 가 보이게 (도메인/BTS 「테스트 수정 바퀴」 2). 그 밖은 커밋 메시지와 같다.
 * 커밋 메시지는 덮어써도 되나 판정(덮어쓸수없는이유)이 읽어 그대로 둔다
 */
export function PR제목(번호: number, 서비스: string, params: unknown): string {
  const 고침 = (params as { testFix?: { issueKey?: unknown; issues?: unknown; auto?: unknown; held?: unknown; cases?: unknown } } | null | undefined)?.testFix;
  const 건들 = Array.isArray(고침?.cases) ? (고침.cases as { tcId?: unknown; runId?: unknown; issueKey?: unknown }[]).filter((c) => typeof c?.tcId === 'string') : [];
  const tcIds = 건들.map((c) => c.tcId as string);
  if (tcIds.length === 0) return 커밋메시지(번호, 서비스);
  // 남은 Fail 수정은 이슈도 실행 번호도 없다 — 케이스만 보인다 (작성-케이스 "남은 Fail 수정")
  if (고침?.held === true) return `[Test Commander] 남은 Fail 수정 · ${tcIds.join(', ')}`;
  // 게임 실패 자동 수정은 이슈가 없다 — 처음 실행 번호를 보인다 (도메인/게임 §3.10 「실패 자동 수정」)
  if (고침?.auto === true) return `[Test Commander] 게임 자동 수정 · RUN ${[...new Set(건들.map((c) => String(c.runId)))].join(', ')} · ${tcIds.join(', ')}`;
  // 묶음은 이슈가 여럿이면 첫 이슈(가장 이른 대기 줄 — 서버가 cases 를 그 차례로 싣는다) 외 N건 (도메인/BTS §3.12 "테스트 수정 묶음" 2)
  const 첫키 = Array.isArray(고침?.issues) ? 건들.find((c) => typeof c.issueKey === 'string')?.issueKey : 고침?.issueKey;
  if (typeof 첫키 !== 'string') return 커밋메시지(번호, 서비스);
  const 이슈수 = Array.isArray(고침?.issues) ? 고침.issues.length : 1;
  return `[Test Commander] 테스트 수정 · ${첫키}${이슈수 > 1 ? ` 외 ${String(이슈수 - 1)}건` : ` · ${tcIds.join(', ')}`}`;
}

export function PR만들기인자(번호: number, 제목: string, 본문: string): string[] {
  return ['pr', 'create', '--draft', '--base', 'main', '--head', 올릴브랜치(번호), '--title', 제목, '--body', 본문];
}

export function PR준비인자(prUrl: string): string[] {
  return ['pr', 'ready', prUrl];
}

/**
 * `gh pr merge` 에 거는 인자.
 *
 * **강제 깃발을 절대 안 붙인다** (CLAUDE.md §5 · `guard.mjs` 의 `isBanned()`).
 * 관리자 우회(`--admin`)도 안 쓴다 — main 보호가 `enforce_admins: false` 라 Fail 한 PR 병합을
 * 막는 것은 **맥의 CI 판정과 이 인자뿐**이다. GitHub 이 대신 막아 주지 않는다.
 *
 * `--match-head-commit` 으로 CI 를 판정한 그 커밋에 고정한다. 판정 뒤 누가 브랜치에 얹으면 GitHub 이 거부한다.
 */
export function 머지인자(prUrl: string, headSha: string): string[] {
  return ['pr', 'merge', prUrl, '--merge', '--delete-branch', '--match-head-commit', headSha];
}

/**
 * `CI판정` 이 읽는 칸과 **같은 목록**을 받는다. 한쪽만 바뀌면 판정이 늘 「아직」이 된다.
 * 브랜치는 PR 이 실제로 쓰는 이름(`headRefName`)이다 — 요청 번호로 지어 내면 PR 과 어긋날 때 남의 실행을 본다.
 */
export function 실행목록인자(브랜치: string): string[] {
  return [
    'run',
    'list',
    '--branch',
    브랜치,
    '--workflow',
    'ci',
    '--json',
    'headSha,status,conclusion,databaseId',
  ];
}

export interface CI실행 {
  headSha: string;
  status: string;
  conclusion: string | null;
  databaseId: number;
}

export type CI결과 =
  | { 판정: '아직' }
  | { 판정: '도는중'; 번호: number }
  | { 판정: '초록'; 번호: number }
  | { 판정: '빨강'; 번호: number; 이유: string };

/**
 * PR head SHA 의 **최신 `ci` 실행**으로 판정한다. `ci` 만 고르는 것은 `실행목록인자` 의 `--workflow ci` 한 곳이다.
 * 「실행 번호가 바뀌었나」로 보면 이미 Ready 인 PR 은 새 실행이 안 떠서 영원히 실패한다 (리뷰 BLOCKER 2). `success` 만 Pass — `cancelled`·`skipped`·
 * `timed_out`·null 을 Pass 로 치면 안 돈 검사로 병합한다.
 *
 * `이후번호` 이하는 안 본다. 초안일 때 뜬 실행은 잡이 건너뛰어진 채 끝나 있어서, ready 직후 새 실행이
 * 뜨기 전에 읽으면 검사 없이 병합하거나 바로 실패로 닫는다.
 */
export function CI판정(headSha: string, 실행들: CI실행[], 이후번호 = 0): CI결과 {
  const 최신 = 실행들
    .filter((r) => r.headSha === headSha && r.databaseId > 이후번호)
    .reduce<CI실행 | null>((가장, r) => (가장 === null || r.databaseId > 가장.databaseId ? r : 가장), null);
  if (최신 === null) return { 판정: '아직' };
  if (최신.status !== 'completed') return { 판정: '도는중', 번호: 최신.databaseId };
  if (최신.conclusion === 'success') return { 판정: '초록', 번호: 최신.databaseId };
  return { 판정: '빨강', 번호: 최신.databaseId, 이유: String(최신.conclusion) };
}

/** 이미 Ready 인 PR 에 머지를 또 누르면 `pr ready` 가 새 실행을 안 만든다 — Fail 한 그 실행을 다시 돌린다 */
export function 다시돌릴인자(이미준비됨: boolean, 결과: CI결과): string[] | null {
  if (!이미준비됨 || 결과.판정 !== '빨강') return null;
  return ['run', 'rerun', String(결과.번호)];
}

/**
 * 맥은 **테스트만 바뀐** 것만 올린다. 판정 규칙은 `.claude/scripts/cases-only.mjs` 가 정본이고
 * 껍데기가 그걸 명령줄로 불러 결과만 넘긴다 — 규칙을 여기 복사하면 둘이 어긋난다.
 */
export function 푸시거부사유(테스트만인가: boolean, 바뀐파일: string[]): string | null {
  if (바뀐파일.length === 0) return '바뀐 파일이 없다. 올릴 것이 없다.';
  if (테스트만인가) return null;
  return `테스트만 바뀐 것이 아니다 — 맥은 케이스 spec(tests/<폴더>/<번호>.spec.ts) · Page Object(tests/<폴더>/pages/*.page.ts · components/*.component.ts · helpers/*.helper.ts) · docs/cases/*.md · docs/cases/*.design.json 만 올린다: ${바뀐파일.join(' · ')}`;
}

/**
 * 맥이 커밋한 **뒤에** 다시 본다. push 는 `HEAD` 라 `status` 로 본 것 말고 **자식이 몰래 만든 커밋**까지 올라간다.
 * 그래서 진짜 main SHA 와의 차이 전체를 판정하고, 커밋이 맥의 것 하나가 아니면 거부한다.
 */
// 바꿔치기 기록(refs/replace)을 끈다 — 맥에서는 자식이 저장소 .git 에 써서 diff 가 다른 커밋을 보게 할 수 있다
export function 올린파일인자(기준: string, 머리 = 'HEAD'): string[] {
  return ['--no-replace-objects', '-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', `${기준}...${머리}`];
}
export function 커밋수인자(기준: string): string[] {
  return ['rev-list', '--count', `${기준}..HEAD`];
}

export function 커밋뒤거부사유(테스트만인가: boolean, 파일들: string[], 커밋수: number): string | null {
  if (커밋수 !== 1) {
    return `작업방의 커밋이 맥의 것 하나가 아니다 (${커밋수}개) — 자식이 커밋했다. 맥은 올리지 않는다.`;
  }
  return 푸시거부사유(테스트만인가, 파일들);
}

/**
 * 올릴 파일·PR 본문에 피그마 토큰이 들어갔나. 자식 환경에 토큰이 있어 케이스에 그대로 박을 수 있다.
 * 8자 미만은 안 본다 — 짧은 값은 아무 글에나 우연히 걸려 멀쩡한 것을 막는다.
 */
export function 비밀섞였나(글들: string[], 비밀: string | undefined): boolean {
  if (비밀 === undefined || 비밀.length < 8) return false;
  return 글들.some((글) => 글.includes(비밀));
}

export function 머지거부사유(테스트만인가: boolean, 파일들: string[]): string | null {
  return 테스트만인가 && 파일들.length > 0 ? null : '이 PR 은 케이스만 바꾼 것이 아니다 — 맥은 병합하지 않는다';
}

/** 한 건 처리 중 튄 예외를 실패 보고 한 줄로. 안 닫으면 그 요청이 영원히 RUNNING 이다 */
export function 한줄(err: unknown): string {
  const 글 = err instanceof Error ? err.message : String(err);
  return `예상 못 한 오류: ${글.split('\n')[0]}`;
}

/** 훅이 막은 push 인가. 막힌 이유는 다시 해도 같다 — 간격 두고 다시 하면 사람만 기다린다 */
export function 차단됐나(이유: string): boolean {
  return 이유.includes('[차단]');
}

/** push 실패를 `다시하며` 의 한 번 결과로. 시간 초과는 원격에 이미 닿았을 수 있어 다시 하면 겹친다 */
export function push실패(r: { 시간초과: boolean; 이유: string; 오류: string }): { 이유: string; 그만: boolean } {
  if (r.시간초과) return { 이유: `${r.이유} — 원격에 닿았을 수 있다 — PR 목록을 확인하라`, 그만: true };
  const 이유 = 실패이유(r.오류) || r.이유;
  return { 이유, 그만: 차단됐나(이유) };
}

/** push 가 왜 실패했나. 첫 줄은 훅의 머리말이라 쓸모없다 — 훅의 `[차단]` 줄이 먼저, 없으면 git 의 마지막 두 줄 */
export function 실패이유(stderr: string): string {
  const 줄들 = stderr.split('\n').filter((줄) => 줄.trim() !== '');
  const 차단 = 줄들.filter((줄) => 줄.includes('[차단]'));
  return (차단.length > 0 ? 차단 : 줄들.slice(-2)).join(' / ');
}

/**
 * 켤 때 닫을 것과 끝낼 몸. 남이 잡은 것은 그쪽이 아직 돌고 있을 수 있다.
 * fun QA 전용 에이전트와 계정이 같아 이름만으로는 안 갈린다 — `몫` 밖의 것도 남의 것이다. 전용 에이전트(`only`)는 PC 에서 플레이하는 탐색도 맡는다 (도메인/탐색적테스트 §3.18 결정 15)
 * 작성·재실행은 다시 하면 이어질 수 있어 STOPPED, 머지(멈추는 통로가 없다)와 고치기 실행(params.edits — 이어갈 폴더가 없다)은 FAILED 다 (작성 §7 · §3.6 「★ 케이스 고치기」)
 */
export function 닫을RUNNING(
  목록: { id: number; status: string; claimedBy?: string | null; kind?: string; stopRequestedAt?: string | null; params?: { edits?: unknown; funQa?: unknown } | null }[],
  나: string,
  몫: 펀QA담당 = '',
): { id: number; 몸: Record<string, unknown> }[] {
  return 목록
    .filter((r) => r.status === 'RUNNING' && r.claimedBy === 나 && (몫 === '' || (펀QA인가(r.params) || r.kind === 'EXPLORE') === (몫 === 'only')))
    .map((r) => ({
      id: r.id,
      몸: r.kind === 'MERGE' || r.kind === 'EDIT' || Array.isArray(r.params?.edits)
          ? { status: 'FAILED', error: `작성 에이전트가 꺼져 중단됐다 — ${r.kind === 'MERGE' ? '다시 넣어라' : '다시 적용하라'}` }
          : { status: 'STOPPED', stopReason: r.stopRequestedAt ? 'USER' : 'AGENT_RESTART' },
    }));
}

/** push 는 됐는데 PR 만들기가 실패했다 다시 도는 경우. 또 만들면 같은 브랜치에 PR 이 둘이 된다 */
export function PR찾기인자(번호: number): string[] {
  return ['pr', 'list', '--head', 올릴브랜치(번호), '--json', 'url'];
}

/** Fail 한 CI 를 사람이 바로 열어 보게 실패 사유에 싣는 주소 */
export function CI실행주소(prUrl: string, 실행번호: number): string {
  const 저장소 = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/\d+/.exec(prUrl)?.[1];
  return 저장소 === undefined ? `CI 실행 ${실행번호}번` : `https://github.com/${저장소}/actions/runs/${실행번호}`;
}
