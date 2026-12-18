// 작업마다 따로 만드는 사본 — 자식은 트리에만 쓰고 `.git` 은 자식 밖(에이전트만 쓰는 자리)에 둔다 (SPEC 도메인/작성 §3.6)
//
// **왜 worktree 가 아닌가** — `/repo` 의 worktree 는 `.git` 을 서버 저장소와 나눠 써서 자식이 훅·설정을 심을 수 있고,
// 두 건이 동시에 `worktree add`·`fetch` 하면 `/repo/.git` 잠금이 겹친다 (2026-09-24 게이트 0).

import { join } from 'node:path';

import type { 명령 } from './authoring-chain.js';

export interface 사본 {
  뿌리: string;
  /** bare. 컨테이너(root)에서는 에이전트만 쓴다 — 자식이 설정·훅을 못 심는다. 맥은 같은 uid 라 자식도 쓸 수 있다(훅은 끈다) */
  git: string;
  /** 자식이 쓰는 자리. `.git` 이 없다 */
  트리: string;
  /** 자식의 HOME. 작업마다 새로 — 앞 건이 남긴 전역 설정을 물려주지 않는다 */
  집: string;
  자료: string;
  gh: string;
  /**
   * 자식의 TMPDIR. 공용 /tmp 에 두면 같은 자리 uid 를 물려받은 **다음 건(다른 서비스)** 이
   * 앞 건이 심어 둔 캐시(playwright·tsx 변환 캐시)를 돌린다 (2026-09-24 보안 검토)
   */
  임시: string;
}

export function 사본자리(번호: number, 바탕: string): 사본 {
  const 뿌리 = join(바탕, `author-${번호}`);
  return {
    뿌리,
    git: join(뿌리, 'git'),
    트리: join(뿌리, 'tree'),
    집: join(뿌리, 'home'),
    자료: join(뿌리, 'assets'),
    gh: join(뿌리, 'gh'),
    임시: join(뿌리, 'tmp'),
  };
}

/** 워크스페이스 자기 패키지. 원천 것을 가리키면 사본이 아니라 서버 저장소(또는 맥 체크아웃)의 kit 으로 관문을 돈다 */
const 자기패키지 = [
  ['kit', '../../packages/kit'],
  ['admin', '../../apps/admin'],
  ['runner', '../../apps/runner'],
] as const;

/**
 * 사본의 `node_modules` 에 걸 링크 `[대상, 자리]`. 바깥 부품은 원천의 것을 하나씩 가리키고
 * `@platform` 셋만 사본 안을 가리킨다 — 폴더째 링크하면 `@platform/kit` 이 원천의 packages 로 풀린다 (2026-09-24 코드 검토)
 */
export function 부품링크(이름들: string[], 원천부품: string, 트리: string): [string, string][] {
  const 자리 = join(트리, 'node_modules');
  return [
    ...이름들.filter((이름) => 이름 !== '@platform').map((이름): [string, string] => [join(원천부품, 이름), join(자리, 이름)]),
    ...자기패키지.map(([이름, 대상]): [string, string] => [대상, join(자리, '@platform', 이름)]),
  ];
}

/**
 * root 로 켰는데 사본 바탕이 공용 임시 아래면 거부한다. 거두기가 그 uid 의 공용 임시 파일을 지우는데
 * 사본 트리도 그 uid 것이라 **검사 전에 만든 케이스까지 지운다** (2026-09-24 재검사)
 */
export function 바탕거부사유(바탕: string, root인가: boolean): string | null {
  if (!root인가) return null;
  const 공용 = ['/tmp', '/var/tmp', '/dev/shm'].find((자리) => 바탕 === 자리 || 바탕.startsWith(`${자리}/`));
  return 공용 === undefined ? null : `사본 바탕(${바탕})이 ${공용} 아래다 — AUTHORING_WORK_DIR 를 /work 처럼 공용 임시 밖으로 둬라`;
}

/** 죽은 채 남은 사본. 켤 때 지운다 — 도중에 꺼지면 `finally` 가 안 돈다 */
export function 남은사본(이름들: string[]): string[] {
  return 이름들.filter((이름) => /^author-\d+$/.test(이름));
}

/**
 * 원천(서버 저장소)에서 bare 로 받아 원격을 GitHub 로 돌리고, 진짜 main SHA 를 받아 트리에 푼다.
 * 원천에서 받는 것은 빨라서다(42MB) — 기준은 원천의 main 이 아니라 **GitHub 이 말하는 SHA** 다.
 */
export function 사본준비(자리: 사본, 원천: string, 원격주소: string, sha: string): 명령[] {
  const g = `--git-dir=${자리.git}`;
  return [
    { 명령: 'git', 인자: ['clone', '-q', '--bare', '--no-hardlinks', 원천, 자리.git] },
    { 명령: 'git', 인자: [g, 'remote', 'set-url', 'origin', 원격주소] },
    { 명령: 'git', 인자: [g, 'fetch', '-q', 'origin', sha] },
    {
      명령: 'git',
      인자: [g, `--work-tree=${자리.트리}`, '-c', 'core.hooksPath=/dev/null', 'checkout', '-q', '--detach', '-f', sha],
    },
  ];
}

/** 트리의 `node_modules` 는 원천 것을 가리키는 링크다. `.gitignore` 의 `node_modules/` 는 링크에 안 맞아 여기 적는다 */
export const 사본제외 = '/node_modules\n';

/**
 * 자식이 끝난 뒤 에이전트가 트리에서 치는 git·gh·판정의 환경.
 * **트리의 `.git` 을 절대 안 본다** — 자식이 만들어 두면 그 설정(fsmonitor·훅)이 에이전트 권한으로 돈다.
 * 그래서 push 때 pre-push 훅도 안 돈다. 같은 검사(타입·K 규칙)는 CI 의 가벼운 길이 한다
 */
export function 사본환경(자리: 사본): Record<string, string> {
  return {
    GIT_DIR: 자리.git,
    GIT_WORK_TREE: 자리.트리,
    GIT_CONFIG_COUNT: '2',
    GIT_CONFIG_KEY_0: 'core.hooksPath',
    GIT_CONFIG_VALUE_0: '/dev/null',
    GIT_CONFIG_KEY_1: 'core.fsmonitor',
    GIT_CONFIG_VALUE_1: 'false',
  };
}

export function 저장소이름(원격주소: string): string | null {
  return /github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(원격주소)?.[1] ?? null;
}

/** 동시에 도는 작업 수. 한 건이 claude + Chromium 3회라 메모리(compose mem_limit)와 구독 한도가 이 수에 곱해진다 */
export function 동시상한(env: Record<string, string | undefined>): number | { 까닭: string } {
  const 값 = env.AUTHORING_MAX_PARALLEL || '2';
  const 수 = /^\d+$/.test(값) ? Number(값) : NaN;
  return 수 >= 1 && 수 <= 8 ? 수 : { 까닭: `AUTHORING_MAX_PARALLEL(${값}) 은 1~8 이다` };
}

/** Scout 챗봇 자리 수 (도메인/챗봇 §3.14 「돌리는 곳」). 자리마다 claude 하나라 메모리(compose mem_limit 1g)와 구독 속도 제한이 이 수에 곱해진다 */
export function 챗봇상한(env: Record<string, string | undefined>): number | { 까닭: string } {
  const 값 = env.CHAT_MAX_PARALLEL || '2';
  const 수 = /^\d+$/.test(값) ? Number(값) : NaN;
  return 수 >= 1 && 수 <= 8 ? 수 : { 까닭: `CHAT_MAX_PARALLEL(${값}) 은 1~8 이다` };
}

/** 이 에이전트가 맡는 요청 — `only` 는 fun QA 측정만, `none` 은 그 밖 전부, 비면 전부(맥 · 에이전트가 하나인 서버) */
export type 펀QA몫 = '' | 'only' | 'none';

/**
 * fun QA 전용 에이전트를 따로 띄웠나 (도메인/작성-에이전트 결정 1). 두 에이전트가 같은 계정이라 서버는 누가 맡았는지 이 값으로만 가린다.
 * 틀린 값을 빈 값으로 읽으면 서로의 실행을 끊으므로 켜지 않는다
 */
export function 펀QA몫읽기(env: Record<string, string | undefined>): 펀QA몫 | { 까닭: string } {
  const 값 = env.AUTHORING_FUNQA ?? '';
  return 값 === '' || 값 === 'only' || 값 === 'none' ? 값 : { 까닭: `AUTHORING_FUNQA(${값}) 는 only · none 중 하나이거나 비워 둔다` };
}

export interface 계정 {
  uid: number;
  gid: number;
}

const 숫자 = (값: string | undefined): number | null => (값 !== undefined && /^\d+$/.test(값) ? Number(값) : null);

/**
 * root 로 켠 컨테이너에서 자식과 서버 저장소 일을 누구로 돌리나. **root 가 아니면(맥) `null`** — uid 를 바꿀 권한이 없다.
 *
 * 자리 k 의 자식은 `AUTHORING_CHILD_UID + k` 다 — 같은 uid 면 동시에 도는 다른 서비스 자식의
 * `/proc/<pid>/environ`(피그마 토큰)·자료·트리를 읽고 쓴다 (2026-09-24 계획 검토 BLOCKER).
 * 칸이 비었는데 그냥 돌면 자식이 root 가 되어 **지금보다 나빠진다** — 그래서 거부한다.
 * Scout 챗봇 자리 j 는 그 뒤 번호(`AUTHORING_CHILD_UID + 상한 + j`)다 — 같은 uid 면 작성 자식을 거둘 때 챗봇 자식까지 죽고
 * 서로의 environ · 0600 MCP 설정(mcj_ · mcq_)을 읽는다 (도메인/챗봇 §3.14 「돌리는 곳」). 성능 AI 일은 도구 없이 에이전트 uid 로 돌아 번호를 안 쓴다
 */
export function 계정들(
  env: Record<string, string | undefined>,
  상한: number,
  지금uid: number,
  챗봇수 = 0,
): { 자식: 계정[]; 챗봇: 계정[]; 호스트: 계정 } | null | { 까닭: string } {
  if (지금uid !== 0) return null;
  const 기본 = 숫자(env.AUTHORING_CHILD_UID);
  if (기본 === null) return { 까닭: 'root 로 켰는데 AUTHORING_CHILD_UID 가 없다 — 자식이 root 로 돈다' };
  const 호스트uid = 숫자(env.HOST_UID);
  if (호스트uid === null) return { 까닭: 'root 로 켰는데 HOST_UID 가 없다 — 서버 저장소에 root 소유 파일이 남는다' };
  const 호스트 = { uid: 호스트uid, gid: 숫자(env.HOST_GID) ?? 호스트uid };
  const 자식 = Array.from({ length: 상한 }, (_, k) => ({ uid: 기본 + k, gid: 기본 + k }));
  const 챗봇 = Array.from({ length: 챗봇수 }, (_, j) => ({ uid: 기본 + 상한 + j, gid: 기본 + 상한 + j }));
  const 겹침 = [...자식, ...챗봇].find((c) => c.uid === 0 || c.uid === 호스트.uid);
  if (겹침 !== undefined) {
    return { 까닭: `자식 uid(${겹침.uid})가 root(0) 나 HOST_UID(${호스트.uid}) 와 겹친다 — AUTHORING_CHILD_UID 를 변경해라` };
  }
  const 그룹겹침 = [...자식, ...챗봇].find((c) => c.gid === 0 || c.gid === 호스트.gid);
  if (그룹겹침 !== undefined) {
    return { 까닭: `자식 gid(${그룹겹침.gid})가 root(0) 나 HOST_GID(${호스트.gid}) 와 겹친다 — 서버 저장소의 그룹 쓰기 파일에 쓴다` };
  }
  return { 자식, 챗봇, 호스트 };
}

/**
 * 호스트 uid 로 치는 git(기준 받기·병합 뒤 당기기)의 환경. fetch·pull 에 필요한 GitHub 자격증명만 넘기고
 * 에이전트·Claude 토큰은 뺀다 — 도커 호스트의 같은 uid 프로세스가 environ 을 읽을 수 있다 (2026-09-24 보안 검토)
 */
export function 호스트환경(env: Record<string, string | undefined>): Record<string, string | undefined> {
  return { PATH: env.PATH, HOME: env.HOST_HOME || '/tmp/author-host-home', GH_TOKEN: env.GH_TOKEN };
}

export interface 파일모양 {
  경로: string;
  종류: '파일' | '링크' | '그밖' | '없음';
  /** realpath. 지워진 파일이면 null */
  실제: string | null;
}

/**
 * 에이전트(root)가 자식이 만든 파일을 읽기 전에 본다. 읽기는 링크를 따라간다 —
 * 자식이 `docs/cases/X.md` 를 `/proc/1/environ` 으로 링크하면 토큰이 PR 본문에 실린다 (2026-09-24 계획).
 * 마지막 이름만 보면 중간 폴더 링크가 새므로 실제 자리가 트리 안인지도 본다. FIFO 는 읽는 순간 멈춘다
 */
export function 파일거부사유(파일들: 파일모양[], 트리실제: string): string | null {
  const 나쁜것 = 파일들.filter(
    (f) => f.종류 !== '없음' && (f.종류 !== '파일' || f.실제 === null || !f.실제.startsWith(`${트리실제}/`)),
  );
  if (나쁜것.length === 0) return null;
  return `일반 파일이 아니거나 작업 트리 밖을 가리킨다 — 올리지 않는다: ${나쁜것.map((f) => f.경로).join(' · ')}`;
}
