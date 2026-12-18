// 멈춘 작성의 작업 폴더 보관 — 보관 표시 · 훑기 판정 · 이어받을 폴더 · 넘겨받기/잠그기 명령 (SPEC 도메인/작성 §7 「이어하기」)
// 여기는 순수 함수만. 폴더를 옮기고 지우는 I/O 는 authoring-run · authoring-child 에 있다

import type { 명령 } from './authoring-chain.js';
import type { 계정, 사본 } from './authoring-copy.js';

/** 사본 뿌리에 두는 보관 표시. 사본을 만들 때 쓴다 — 꺼지며 끊긴 건도 이것으로 서비스와 기준을 안다 */
export const 보관이름 = '보관.json';

export interface 보관 {
  /** 켤 때 서버에 물을 서비스 접두사 — 폴더 이름에는 번호뿐이다 */
  서비스: string;
  /** 올리기가 커밋하는 기준 main SHA. 이어받을 때 그때의 최신 main 으로 올리고 여기도 고친다(기준올리기명령 · 2026-11-27) */
  기준: string;
  /** 처음 사본에 있던 케이스 파일 — 「테스트 N개」를 이어받아도 누적으로 센다 */
  옛케이스: string[];
  /** 자식을 거두고 잠갔다. 거짓이면 아직 도는 중이거나 꺼지며 끊긴 것이다 */
  끝: boolean;
}

export function 보관글(값: 보관): string {
  return `${JSON.stringify(값)}\n`;
}

/** 모양이 틀리면 null — 그 폴더는 누구 것인지 몰라 지운다 */
export function 보관읽기(글: string): 보관 | null {
  let 값: unknown;
  try {
    값 = JSON.parse(글);
  } catch {
    return null;
  }
  if (typeof 값 !== 'object' || 값 === null || Array.isArray(값)) return null;
  const { 서비스, 기준, 옛케이스, 끝 } = 값 as Record<string, unknown>;
  // 서비스는 주소에 끼워 서버에 묻는다 — 접두사 모양만 받는다
  if (typeof 서비스 !== 'string' || !/^[A-Z][A-Z0-9]{0,11}$/.test(서비스)) return null;
  if (typeof 기준 !== 'string' || !/^[0-9a-f]{40}$/.test(기준)) return null;
  if (!Array.isArray(옛케이스) || !옛케이스.every((p) => typeof p === 'string')) return null;
  if (typeof 끝 !== 'boolean') return null;
  return { 서비스, 기준, 옛케이스: 옛케이스 as string[], 끝 };
}

/** 서버 상세의 답. 못 물었으면 UNKNOWN — 모르는 채 지우지 않는다 */
export type 서버답 = { keepWorkspace?: unknown; status?: unknown } | 'NOT_FOUND' | 'UNKNOWN';

/**
 * 남은 폴더 하나를 어떻게 하나. 남길지는 **서버가 정한다**(보관일은 서버 한 곳에만 있다).
 * 잠근다 = 남기되 아직 보관 끝이 아니다 — 꺼지며 끊겨 finally 가 안 돈 건이다
 */
export function 훑기판정(
  번호: number,
  표시: 보관 | null,
  도는번호: ReadonlySet<number>,
  답: 서버답,
): '둔다' | '지운다' | '잠근다' {
  if (도는번호.has(번호)) return '둔다';
  if (표시 === null) return '지운다';
  if (답 === 'UNKNOWN') return '둔다';
  // 처리가 끝났는데 아직 RUNNING 이면 거절로 빠진 건이다 — 줄이 다시 열릴 때 중단으로 닫히고 이어서 작성할 수 있다
  if (답 !== 'NOT_FOUND' && 답.status === 'RUNNING') return '둔다';
  if (답 === 'NOT_FOUND' || 답.keepWorkspace !== true) return '지운다';
  return 표시.끝 ? '둔다' : '잠근다';
}

/**
 * 끝낸 건의 폴더를 남기나 — 중단은 7일 남긴다. fun QA 측정은 실패도 남긴다(몇 시간 돈 맵 결과를 이어서 측정에 쓴다 · #16824).
 * 끝내기 없이 거절로 빠지면(끝낸 상태 없음 · 멈추는 중) 다시 켜질 때 AGENT_RESTART 중단으로 닫히니 남긴다. 판정 정본은 서버 store.ts 보관중
 */
export function 폴더남기나(끝낸상태: unknown, 펀QA: boolean, 멈추는중: boolean): boolean {
  return 끝낸상태 === 'STOPPED' || (펀QA && 끝낸상태 === 'FAILED') || (끝낸상태 === null && 멈추는중);
}

/** 이어받은 사슬(가까운 것부터)에서 처음 찾은, 보관이 끝난 폴더의 번호 */
export function 이어받을폴더(사슬: number[], 폴더들: ReadonlyMap<number, 보관 | null>): number | null {
  return 사슬.find((번호) => 폴더들.get(번호)?.끝 === true) ?? null;
}

const 앞거절상한 = 5;
const 거절글상한 = 2_000;

/**
 * 이어하기 절의 멈춘 까닭 다음에 싣는 줄. 사슬은 가까운 중단 요청부터다. 바로 앞 요청의 까닭만 넘기면 그 요청이 사용자 중단일 때
 * 더 앞 요청의 업로드 거절 글이 자식에게 안 갔다(BRA 16249 → 16253 이 같은 21곳으로 다시 거절). 같은 글은 묶고 서로 다른 글 5건 · 건당 2,000자까지 싣는다
 */
export function 앞거절줄(사슬: readonly { 번호: number; 이유: string | null; 까닭: string | null }[]): string[] {
  const [멈춘, ...앞] = 사슬;
  const 묶음: { 번호들: number[]; 까닭: string }[] = [];
  for (const c of 앞) {
    if (c.이유 !== 'REJECTED' || c.까닭 === null || c.까닭.trim() === '') continue;
    const 같은 = 묶음.find((x) => x.까닭 === c.까닭);
    if (같은 === undefined) 묶음.push({ 번호들: [c.번호], 까닭: c.까닭 });
    else 같은.번호들.push(c.번호);
  }
  const 멈춘거절 = 멈춘?.이유 === 'REJECTED';
  const 번호말 = (x: { 번호들: number[] }): string => x.번호들.join(' · ');
  const 같은것 = 묶음.filter((x) => 멈춘거절 && x.까닭 === 멈춘?.까닭);
  const 다른것 = 묶음.filter((x) => !같은것.includes(x));
  const 줄들 = 같은것.map((x) => `- 같은 이유로 작성 요청 ${번호말(x)} 에서도 업로드가 거절됐다.`);
  for (const [i, x] of 다른것.slice(0, 앞거절상한).entries()) {
    const 글 = x.까닭.length > 거절글상한 ? `${x.까닭.slice(0, 거절글상한)} … ${String(x.까닭.length - 거절글상한)}자 생략` : x.까닭;
    // 가장 가까운 거절 뒤의 요청은 업로드를 마치지 못했다(마쳤으면 DONE 이라 이어받을 수 없다). 더 앞의 거절은 이미 수정했을 수 있다
    줄들.push(
      i === 0 && !멈춘거절
        ? `- 작성 요청 ${번호말(x)} 에서 업로드가 거절됐고, 그 뒤 요청들은 업로드를 마치지 못하고 멈췄다. 이 이유부터 수정한다: ${글}`
        : `- 더 앞서 작성 요청 ${번호말(x)} 에서 업로드가 거절된 이유다. 이미 수정했을 수 있으니 다시 생기지 않았는지만 본다: ${글}`,
    );
  }
  const 남은 = 다른것.slice(앞거절상한);
  if (남은.length > 0) 줄들.push(`- 그보다 앞서 다른 이유로 업로드가 거절된 요청도 있다(작성 요청 ${남은.map(번호말).join(' · ')}). 거절 글은 싣지 않았다.`);
  return 줄들;
}

const 자식폴더 = (자리: 사본) => [자리.트리, 자리.집, 자리.자료, 자리.gh, 자리.임시];

const 소유바꾸기 = (자리: 사본, 누구: string): 명령[] =>
  자식폴더(자리).map((폴더) => ({ 명령: 'chown', 인자: ['-hR', 누구, 폴더] }));

/**
 * 옮겨 온 폴더를 새 실행에 넘긴다. 앞 실행이 올리다 멈췄으면 커밋이 남아 있어 그대로면 반드시 다시 거절된다 —
 * 기준으로 되감되 파일은 둔다(`--hard` 아님). 그다음 새 자리 uid 로 넘긴다
 */
export function 넘겨받기명령(자리: 사본, 기준: string, 자식: 계정 | null): 명령[] {
  return [
    {
      명령: 'git',
      인자: [`--git-dir=${자리.git}`, `--work-tree=${자리.트리}`, '-c', 'core.hooksPath=/dev/null', 'reset', '-q', 기준],
    },
    ...(자식 === null ? [] : 소유바꾸기(자리, `${자식.uid}:${자식.gid}`)),
  ];
}

/**
 * 넘겨받은 사본의 기준을 최신 main 으로 올린다(2026-11-27 사용자). 앞 기준 위에 계속 올리면 그 뒤 고친 조작 도우미 · kit 이
 * 이어 거는 작성에 안 실렸다(16060 이 #1023 시점 코드로 돌아 칸없음이 안 붙었다). 자식이 쓴 것(앞 기준과 다른 파일)을
 * 임시 커밋으로 묶어 새 기준 위로 옮긴다. 뒤이어 넘겨받기명령(새 기준)이 그 커밋을 풀어 바뀐 파일로 둔다.
 * 중간에 실패하면 기준올리기되돌리기 → 넘겨받기명령(앞 기준)으로 처음 상태로 돌아간다
 */
export function 기준올리기명령(자리: 사본, 앞기준: string, 새기준: string): 명령[] {
  const g = [`--git-dir=${자리.git}`, `--work-tree=${자리.트리}`, '-c', 'core.hooksPath=/dev/null', '-c', 'user.name=작성 에이전트', '-c', 'user.email=author@localhost'];
  return [
    { 명령: 'git', 인자: [...g, 'fetch', '-q', 'origin', 새기준] },
    { 명령: 'git', 인자: [...g, 'reset', '-q', 앞기준] },
    { 명령: 'git', 인자: [...g, 'add', '-A'] },
    { 명령: 'git', 인자: [...g, 'commit', '-q', '--allow-empty', '--no-verify', '-m', '이어받기 임시'] },
    { 명령: 'git', 인자: [...g, 'rebase', '-q', '--onto', 새기준, 앞기준] },
  ];
}

/** 옮기다 멈춘 rebase 를 거둔다 — 안 돌던 중이면 실패해도 된다 */
export function 기준올리기되돌리기(자리: 사본): 명령[] {
  return [{ 명령: 'git', 인자: [`--git-dir=${자리.git}`, `--work-tree=${자리.트리}`, '-c', 'core.hooksPath=/dev/null', 'rebase', '--abort'] }];
}

/** 보관하는 동안 root 만 읽게 잠근다 — 자리 uid 는 자리 번호에 고정이라 같은 자리의 다음 건(다른 서비스)이 읽는다 */
export function 잠그기명령(자리: 사본, 자식: 계정 | null): 명령[] {
  return 자식 === null ? [] : 소유바꾸기(자리, '0:0');
}
