// 자식이 도는 동안의 진척 — 흐름 줄 누적 · 파일 세기 · 끝낼 상태 판정 (30초 신호는 authoring-heartbeat) (도메인/작성 §7 「중단 · 폐기 · 진척」)
// 5871 이 「케이스를 만드는 중」 한 줄로 45분을 보냈고 멈출 길이 없었다. 신호의 응답이 사람의 멈춤을 싣고 온다

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import type { 돌린결과 } from './authoring-spawn.js';
import { 사유거르기 } from './authoring-reverse.js';
import { 글자자르기, 읽기, 흘릴줄 } from './authoring-usage.js';

/** 서버가 가두는 progress 모양 그대로다 — 모르는 칸을 더하면 400 BAD_PROGRESS */
export interface 진척 {
  childRunning: boolean;
  elapsedSec: number;
  limitSec: number;
  caseFiles: number;
  tokens: number;
  screens?: number;
  lastAction?: string;
  lastActionAt?: string;
  // 아래는 작성 모니터링 칸 (작성 §7 「작성 모니터링」) — authoring-monitor · authoring-monitor-count 가 채운다
  sessions?: number[];
  steps?: { name: string; sec: number }[];
  contextPct?: number;
  lastSaid?: string;
  lastSaidAt?: string;
  requirements?: { target: number; done: number; total: number; covered: number; excluded: number };
  run?: { round: number; pass: number; fail: number; total: number };
  waiting?: { what: string; since: string };
  /** 지금까지의 기획서와 다름 — 진행 중에도 [결함 판정] 카드가 선다. authoring-spec-differs 진행다름잇기가 채운다 (작성-결정.md "기획서와 다름 카드") */
  specDiffers?: { tcId: string; statement: string; reqs: string[] }[];
}

/**
 * 자식의 응답 없음 제한 — 출력이 이만큼 없으면 멈춘다. 전체 시간 상한은 없다 (작성 §7 TIMEOUT · 2026-10-03 사용자).
 * 120분 전체 제한이던 때 MKT 자식이 마감에 쫓겨 끝의 전체 3회를 나눠 동시에 돌렸다. 헛도는 실행은 「같은 실패 3번」 규칙과 「작성 중단」이 막는다.
 * 작성 쪽 명령 하나가 최대 10분 출력 없이 돌 수 있어 그보다 길게 둔다
 */
export const 자식제한 = 20 * 60_000;

const 수 = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

/** 진척·로그로 나가기 전에 가릴 원문. 자식은 둘 다 환경에 들고 있어 글에 그대로 적을 수 있다. 비밀번호는 역할 계정까지 전부(`비밀번호들`) */
export interface 가릴것 {
  비밀번호들?: readonly string[];
  figmaToken?: string;
  /** 자식 환경의 팜 토큰(PLATFORM_APPIUM_TOKEN — 서버가 넘긴 대신 PAT 나 컨테이너 값). 화면의 lastAction 에 실린다 */
  팜토큰?: string;
  /** 도는 동안 에이전트가 갈아 끼운 팜 토큰들 — 자식이 늘 최신 것을 쓰므로 가릴 때마다 지금 것을 본다 */
  팜토큰들?: ReadonlySet<string>;
}

export function 가리기(글: string, 비밀: 가릴것): string {
  // 짧은 값은 아무 글에나 걸린다 — 올릴 것 검사(비밀섞였나)와 같은 8자 하한
  const 토큰뺀 = [비밀.figmaToken, 비밀.팜토큰, ...(비밀.팜토큰들 ?? [])].reduce<string>((g, 토큰) => (토큰 !== undefined && 토큰.length >= 8 ? g.split(토큰).join('***') : g), 글);
  return 사유거르기(토큰뺀, 비밀.비밀번호들 ?? []);
}

/** 시간을 `분:초` 로 — 한 시간이 넘어도 분으로 센다(96:23) */
const 분초 = (ms: number) => {
  const 초 = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(초 / 60)}:${String(초 % 60).padStart(2, '0')}`;
};

// 0점(지금())은 누적기를 만든 때 — 자식을 띄우기 직전이다
export function 진척누적기(limitSec: number, 비밀: 가릴것 = {}, 지금: () => number = Date.now) {
  // 같은 메시지가 콘텐츠 블록마다 되풀이되고 앞 사본의 출력은 중간값이다 — 흐름풀기 와 같은 까닭으로 마지막 사본만
  const 턴 = new Map<string, number>();
  let 마지막: { 글: string; 때: string } | null = null;
  // 단계 표지 — 어느 단계가 가장 긴지 재려고 에이전트 시계로 찍는다 (AUT-F3-21 · tpx-author 「단계 표지」)
  const 시작 = 지금();
  // 기억은 메인 AI(자식) 턴이 읽은 기억 크기의 단계 최댓값 — 메인 AI 를 어느 단계에서 바꿀지 재려고 (AUT-F4-13). 0번은 첫 표지 전
  type 단계 = { 이름: string; 때: number; 기억: number };
  const 단계들: 단계[] = [{ 이름: '(첫 표지 전)', 때: 시작, 기억: 0 }];
  // 한 메시지가 블록마다 여러 줄로 오므로 처음 본 줄의 단계에 묶는다 — 표지를 말한 턴의 뒤 사본이 새 단계로 새지 않게
  const 기억자리 = new Map<string, 단계>();
  return {
    /** 줄 하나를 먹고, 로그에 흘릴 글을 돌려준다. 새 단계 표지면 그 줄을 — lastAction 은 늘 흘릴줄이 고른 줄이다(작성 §7) */
    먹기(줄: string): string | null {
      const e = 읽기(줄);
      const m = e?.type === 'assistant' ? e.message : undefined;
      if (m?.id !== undefined && m.usage !== undefined)
        턴.set(m.id, 수(m.usage.input_tokens) + 수(m.usage.output_tokens) + 수(m.usage.cache_read_input_tokens));
      // 자식 줄도 parent_tool_use_id: null 을 단다 — 칸이 있는지로 거르면 다 버린다. 서브에이전트 줄은 값이 문자열이다
      const 보조줄 = typeof (e as { parent_tool_use_id?: unknown } | null)?.parent_tool_use_id === 'string';
      // 그 턴이 읽은 기억 = 입력 + 캐시 만들기 + 캐시 읽기. 출력은 다음 턴 입력에 든다. 표지를 말한 턴은 앞 단계가 쌓은 기억이라 표지보다 먼저 센다
      if (m?.usage !== undefined && !보조줄) {
        const 자리 = (m.id === undefined ? undefined : 기억자리.get(m.id)) ?? 단계들.at(-1)!;
        if (m.id !== undefined) 기억자리.set(m.id, 자리);
        자리.기억 = Math.max(자리.기억, 수(m.usage.input_tokens) + 수(m.usage.cache_creation_input_tokens) + 수(m.usage.cache_read_input_tokens));
      }
      const 날글 = 흘릴줄(줄);
      if (날글 === null) return null;
      const 글 = 가리기(날글, 비밀);
      마지막 = { 글: 글자자르기(글, 160), 때: new Date().toISOString() };
      if (보조줄) return 글;
      // 로그 줄은 글 첫 줄을 지키고 새 표지를 뒤에 붙인다 — 첫 줄이 곧 표지면 두 번 싣지 않는다
      let 로그 = 글;
      const 단계적기 = (이름: string) => {
        if (단계들.at(-1)?.이름 === 이름) return;
        단계들.push({ 이름, 때: 지금(), 기억: 0 });
        if (!로그.endsWith(`[단계] ${이름}`)) 로그 += ` [단계] ${이름}`;
      };
      for (const c of m?.content ?? []) {
        // 자식이 표지를 말하지 않고 돌려 보기 명령만 부르면 그 시간이 앞 단계에 섞인다(#725 합치기 126분 · #745 빠른 검사 240분) — 명령을 보고 스스로 적는다
        const 명령 = c.type === 'tool_use' && typeof c.input?.command === 'string' ? c.input.command : '';
        // `npm run` 부터 본다 — 스킬 글에서 명령을 찾는 grep 같은 줄은 단계가 아니다. 모드 이름의 정본은 authoring-run3
        const 돌림 = /npm run\s+(?:-\S+\s+)*authoring:run\s+(?:-\S+\s+)*--\s+(마지막|앱|게임)(?=\s|;|$)/.exec(명령);
        if (돌림 !== null) 단계적기(돌림[1] === '마지막' ? '마지막 전체 돌려 보기' : '폰에서 돌려 보기');
        for (const 한줄 of c.type === 'text' && c.text ? c.text.split('\n') : []) {
          // 자식이 표지를 따옴표로 감싸 말하기도 한다(11201) — 짝이 맞는 따옴표 하나만 벗긴다.
          // 줄 가운데 표지 · 따옴표 뒤에 글이 더 붙은 줄은 설명 글이라 안 잡는다. 안내문을 그대로 옮긴 <이름> 도 안 잡는다
          const 벗김 = /^\s*(?:`(.*)`|"(.*)"|'(.*)'|「(.*)」)\s*$/.exec(한줄);
          const 속 = 벗김 === null ? 한줄 : (벗김.slice(1).find((g) => g !== undefined) ?? '');
          const 찾음 = /^\s*\[단계\]\s*(.+?)\s*$/.exec(속);
          if (찾음 === null || /^<.*>$/.test(찾음[1]!)) continue;
          // 가림 안내문이 이름 자리에 들어가 표에 엉뚱한 단계로 남지 않게 — 가린 이름은 짧게
          const 이름 = 가리기(찾음[1]!, 비밀) === 찾음[1] ? 글자자르기(찾음[1]!, 60) : '(가림)';
          단계적기(이름);
        }
      }
      return 로그;
    },
    /** 자식 없이 코드가 하는 단계(fun QA 시뮬 · 리포트)의 표지 — 자식 줄의 [단계] 와 같은 표에 든다 (결정 47) */
    표지(이름: string): void {
      if (단계들.at(-1)?.이름 !== 이름) 단계들.push({ 이름, 때: 지금(), 기억: 0 });
    },
    /** 표지 이름 차례대로 — 마지막이 지금 단계. 메인 AI 교대의 인수인계가 싣는다 (작성 §7 「메인 AI 교대」) */
    단계이름들: (): string[] => 단계들.slice(1).map((s) => s.이름),
    /** 진척 steps 칸 — 단계마다 머문 초, 마지막은 지금까지. 첫 표지 전이 0초면 뺀다(단계표와 같다) · 서버 상한 100개라 최근 것만 (작성 §7 「작성 모니터링」) */
    단계초들(): { name: string; sec: number }[] {
      const 끝 = 지금();
      return 단계들
        .map((s, i, 다) => ({ name: s.이름, sec: Math.max(0, Math.round(((다[i + 1]?.때 ?? 끝) - s.때) / 1000)) }))
        .filter((s, i) => i > 0 || s.sec > 0)
        .slice(-100);
    },
    /** 단계마다 시작(자식 시작부터)과 걸린 시간. 마지막 단계는 지금 끝난 것으로 본다. 표지가 없으면 빈 글 */
    단계표(): string {
      if (단계들.length === 1) return '';
      const 끝 = 지금();
      // 첫 표지를 바로 말했으면 첫 표지 전 줄은 0:00 이라 안 싣는다 — 그 기억은 시작 지침뿐이다
      const 줄들 = 단계들.map((s, i, 다) => ({ ...s, 걸림: (다[i + 1]?.때 ?? 끝) - s.때 })).filter((s, i) => i > 0 || s.걸림 > 0);
      const 가장 = 줄들.reduce((a, b) => (b.걸림 > a.걸림 ? b : a));
      const 가장큰기억 = 줄들.reduce((a, b) => (b.기억 > a.기억 ? b : a));
      const 토큰 = (n: number) => (n > 0 ? n.toLocaleString('en-US') : '—');
      return [
        '| 단계 | 시작 | 걸린 시간 | 메인 AI 기억 최대 |',
        '|---|---|---|---|',
        ...줄들.map((s) => `| ${s.이름.replaceAll('|', '\\|')} | ${분초(s.때 - 시작)} | ${분초(s.걸림)} | ${토큰(s.기억)} |`),
        '',
        `가장 긴 단계: ${가장.이름} — ${분초(가장.걸림)}`,
        ...(가장큰기억.기억 > 0 ? [`메인 AI 기억 최대: ${토큰(가장큰기억.기억)} 토큰 — ${가장큰기억.이름}`] : []),
      ].join('\n');
    },
    스냅샷(잰것: { elapsedSec: number; caseFiles: number; screens?: number }): 진척 {
      let tokens = 0;
      for (const n of 턴.values()) tokens += n;
      return {
        childRunning: true,
        ...잰것,
        limitSec,
        tokens,
        ...(마지막 === null ? {} : { lastAction: 마지막.글, lastActionAt: 마지막.때 }),
      };
    },
  };
}

/** 폴더 아래 .spec.ts 전부(상대 경로). 새 서비스면 폴더가 아직 없다 */
export function 케이스파일들(폴더: string): Set<string> {
  if (!existsSync(폴더)) return new Set();
  return new Set(readdirSync(폴더, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.spec.ts')));
}

/** 자식 시작 때 본 목록에 없던 것 — 고친 옛 케이스는 안 센다 */
export function 새케이스들(폴더: string, 전: ReadonlySet<string>): string[] {
  return [...케이스파일들(폴더)].filter((p) => !전.has(p)).sort();
}

export const 새케이스수 = (폴더: string, 전: ReadonlySet<string>): number => 새케이스들(폴더, 전).length;

/** 역방향이 본 화면 수 — 자식이 화면마다 .md 하나를 적는다 (authoring-reverse 의 프롬프트) */
export function 화면수(폴더: string): number {
  return existsSync(폴더) ? readdirSync(폴더).filter((p) => p.endsWith('.md')).length : 0;
}

/** 자식을 띄우기 직전에 부른다 — 이때 본 케이스는 옛것이고 이때부터 시간을 잰다. 화면 폴더는 역방향만 준다.
 * 케이스는 자식이 쓰는 `tests/<폴더>` 에서 센다 — 트리 바로 아래를 세서 늘 0 이었다 */
export function 진척재기(
  누적: ReturnType<typeof 진척누적기>,
  트리: string,
  폴더: string,
  화면폴더?: string,
  // 처음 사본에 있던 케이스. 이어받은 실행도 앞 실행이 만든 것까지 누적으로 센다 (작성 §7 「이어하기」)
  옛것?: ReadonlySet<string>,
): () => 진척 {
  const 케이스폴더 = join(트리, 'tests', 폴더);
  const 전 = 옛것 ?? 케이스파일들(케이스폴더);
  const 시작 = Date.now();
  return () =>
    누적.스냅샷({
      elapsedSec: Math.floor((Date.now() - 시작) / 1000),
      caseFiles: 새케이스수(케이스폴더, 전),
      ...(화면폴더 === undefined ? {} : { screens: 화면수(화면폴더) }),
    });
}

/** 자식이 끝난 모양으로 끝낼 몸을 고른다. null 이면 올린다. 못 띄운 것(안떴다)은 부르는 쪽이 먼저 거른다 */
export function 끝낼상태(
  r: Pick<돌린결과, '코드' | '시간초과' | '멈춤으로죽음'>,
  한도: boolean,
): Record<string, unknown> | null {
  if (r.멈춤으로죽음) return { status: 'STOPPED', stopReason: 'USER' };
  if (r.시간초과) return { status: 'STOPPED', stopReason: 'TIMEOUT' };
  if (r.코드 === 0) return null;
  if (한도) return { status: 'STOPPED', stopReason: 'LIMIT' };
  // 일하다 끊긴 것이라 만든 것이 남는다 — 다시 해도 같은 결과(FAILED)가 아니라 이어갈 수 있는 중단이다 (작성 §7)
  return {
    status: 'STOPPED',
    stopReason: 'CRASH',
    error: '케이스를 만들다 끊겼다. 에이전트 기록을 봐라.',
  };
}

/** 올리기에서 막힌 것 — 다 만든 케이스가 남아 거절 까닭만 고치면 이어간다 (작성 §7 REJECTED) */
export function 거절로(까닭: string): Record<string, unknown> {
  return { status: 'STOPPED', stopReason: 'REJECTED', error: 까닭 };
}

/** stage 응답(`부른다` 의 답)에 멈추라는 말이 있나 */
export function 멈추라했나(답: unknown): boolean {
  if (typeof 답 !== 'object' || 답 === null) return false;
  const 몸 = (답 as { 몸?: unknown }).몸;
  return typeof 몸 === 'object' && 몸 !== null && (몸 as { stop?: unknown }).stop === true;
}
