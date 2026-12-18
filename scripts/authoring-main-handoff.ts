// 작성 메인 AI 교대 — 컨텍스트 55% 에 ※ 알림, 60% 를 넘으면 열린 도구 호출이 다 돌아온 뒤 새 세션으로 바꾸고 인수인계를 싣는다 (도메인/작성 §7 「이어하기」 「메인 AI 교대」)
// 값과 알림 방식은 게임 배우기(authoring-learn)와 같다. 보조 AI 는 그대로다. 빠른 검사 · 돌려 보기 명령이 이 파일의 알림을 찍으므로 무거운 모듈을 import 하지 않는다

import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 크롤도나 } from './authoring-app-crawl.js';
import { 뒤자리 } from './authoring-run3-bg.js';
import type { 돌린결과 } from './authoring-spawn.js';
import { 넘긴세션, 컨텍스트크기 } from './authoring-usage.js';

/** 임시 자리(AUTHORING_GATE3_DIR) 안의 파일 — 같은 요청의 세션들이 같은 임시 자리를 쓴다 */
export const 교대자리 = { 알림: 'main-wrap.txt', 쪽지: 'handoff-note.md' } as const;
const 쪽지상한 = 1_000;
const 결과상한 = 300;
const 파일상한 = 40;
const 보류상한 = 20;

export type 이어하기 = { 번호: number; 이유: string | null; 까닭: string | null; 인수?: readonly string[]; 앞거절?: readonly string[] };
export type 마지막결과 = Partial<Record<'빠른 검사' | '돌려 보기', string>>;

type 쪽 = { type?: string; id?: string; name?: string; input?: { command?: unknown; file_path?: unknown }; tool_use_id?: string; content?: unknown };

/** 케이스 · 요구사항 표를 고친 도구 호출 — 진행 메모 · 쪽지를 고쳐 쓰는 것은 읽기만 하는 세션도 해서 진척이 아니다 */
const 케이스고침 = (c: 쪽): boolean =>
  (c.name === 'Edit' || c.name === 'Write' || c.name === 'MultiEdit') && typeof c.input?.file_path === 'string' && /(^|\/)(tests|docs\/cases)\//.test(c.input.file_path);

/** 도구 결과의 끝 세 줄 — 명령이 맨 끝에 요약 줄을 찍는다 */
function 끝줄(내용: unknown): string {
  const 글 = typeof 내용 === 'string' ? 내용 : Array.isArray(내용) ? 내용.map((c: { text?: unknown }) => (typeof c?.text === 'string' ? c.text : '')).join('\n') : '';
  const 줄들 = 글.split('\n').map((x) => x.trim()).filter((x) => x !== '');
  const 끝 = 줄들.slice(-3).join(' / ');
  return 끝.length > 결과상한 ? `${끝.slice(0, 결과상한)}…` : 끝 || '(출력 없음)';
}

/**
 * 뒤에 띄운 폰 · PC 돌려 보기(authoring-run3-bg)나 앱 crawl(authoring-app-crawl)이 아직 도나 — 명령은 7분 30초마다 「아직 돈다」로 돌아오지만 뒤의 몸은 계속 돈다.
 * 교대 때 거두기가 crawl 을 끄면 다음 부름이 처음부터 다시 돈다 (AFX-F5-01)
 */
export function 뒤에도나(임시: string, 자료?: string): boolean {
  if (자료 !== undefined && 크롤도나(자료)) return true;
  if (!existsSync(임시)) return false;
  return readdirSync(임시)
    .filter((n) => n.startsWith('bg-'))
    .some((n) => {
      const 자리 = 뒤자리(임시, n.slice(3));
      return existsSync(자리.pid) && !existsSync(자리.끝);
    });
}

/**
 * 세션 하나의 컨텍스트 감시. 줄을 먹다가 55% 에 한 번 `알림` 을 부르고, 60% 를 넘은 뒤 끊을 때를 본다.
 * 끊는 것은 도구 결과 줄에서만이다 — 도구 결과 뒤에는 늘 다음 턴이 오고, 도구 없이 끝낸 마지막 턴은 스스로 끝나게 둔다(끝낸 일을 새 세션이 되풀이하지 않게).
 * 열린 도구 호출(보조 AI · 명령)이 남았거나 뒤에서 돌려 보기가 돌면 미룬다 — 보조가 한 일이 사라지고 돌려 보기 기록이 반쪽으로 남는다
 */
export function 교대감시(값: { 정리토큰: number; 교대토큰: number }, 알림: () => void, 뒤도나: () => boolean = () => false) {
  const 끊기 = new AbortController();
  const 열린 = new Set<string>();
  const 명령들 = new Map<string, keyof 마지막결과>();
  const 결과: 마지막결과 = {};
  let 알렸나 = false;
  let 넘음 = false;
  let 고침 = false;
  return {
    끊기: 끊기.signal,
    교대했나: (): boolean => 끊기.signal.aborted,
    결과: (): 마지막결과 => ({ ...결과 }),
    /** 케이스 · 요구사항 표를 고쳤나(보조 AI 가 고친 것도) — 헛교대 판정이 읽기만 한 세션과 가른다 */
    고쳤나: (): boolean => 고침,
    먹기(줄: string): void {
      let e: { type?: unknown; parent_tool_use_id?: unknown; message?: { content?: unknown } } | null;
      try {
        e = JSON.parse(줄) as typeof e;
      } catch {
        return; // 경고 글 · 잘린 줄은 이벤트가 아니다
      }
      if (typeof e !== 'object' || e === null) return;
      const 쪽들 = Array.isArray(e.message?.content) ? (e.message.content as 쪽[]) : [];
      // 메인이 Fail 케이스 고치기를 보조 AI 에게 맡기기도 한다 — 보조 줄은 고친 것만 보고 크기 · 열린 호출은 안 센다
      if (e.type === 'assistant' && 쪽들.some((c) => c.type === 'tool_use' && 케이스고침(c))) 고침 = true;
      if (typeof e.parent_tool_use_id === 'string') return;
      for (const c of 쪽들) {
        if (e.type === 'assistant' && c.type === 'tool_use' && typeof c.id === 'string') {
          열린.add(c.id);
          const 명령 = typeof c.input?.command === 'string' ? c.input.command : '';
          // 보조 AI 묶음을 메인이 대신 부른 것(`-- 보조`)은 마지막 검사 결과가 아니다
          const 종류 = /--\s+보조(?=\s|$)/.test(명령) ? undefined : /\bauthoring:check\b/.test(명령) ? '빠른 검사' : /\bauthoring:run\b/.test(명령) ? '돌려 보기' : undefined;
          if (종류 !== undefined) 명령들.set(c.id, 종류);
        } else if (e.type === 'user' && c.type === 'tool_result' && typeof c.tool_use_id === 'string') {
          열린.delete(c.tool_use_id);
          const 종류 = 명령들.get(c.tool_use_id);
          if (종류 !== undefined) 결과[종류] = 끝줄(c.content);
        }
      }
      const 크기 = 컨텍스트크기(줄);
      if (크기 !== null && 크기 >= 값.교대토큰) 넘음 = true;
      if (크기 !== null && 크기 >= 값.정리토큰 && !알렸나) {
        알렸나 = true;
        알림();
      }
      const 결과줄 = e.type === 'user' && 쪽들.some((c) => c.type === 'tool_result');
      if (넘음 && 결과줄 && 열린.size === 0 && !끊기.signal.aborted && !뒤도나()) 끊기.abort();
    },
  };
}
export type 감시 = ReturnType<typeof 교대감시>;

export interface 인수재료 {
  /** 단계 표지 이름 차례대로 — 마지막이 지금 단계 */
  단계들: readonly string[];
  새케이스: readonly string[];
  결과: 마지막결과;
  보류: readonly { tcId: string; reason: string }[] | { 사유: string };
  쪽지: string | null;
  /** 새로 띄우는 세션이 몇 번째인가 */
  차례: number;
}

/** 교대로 뜬 새 세션 프롬프트에 이어하기 절 대신 싣는 인수인계 절 — 진행 메모 줄은 프롬프트가 뒤에 붙인다(authoring-prompt 이어하기절) */
export function 인수인계줄(r: 인수재료): string[] {
  const 지금 = r.단계들.at(-1);
  const 끝낸 = r.단계들.slice(0, -1);
  const 파일 = r.새케이스.slice(0, 파일상한).join(' · ') + (r.새케이스.length > 파일상한 ? ` …외 ${String(r.새케이스.length - 파일상한)}개` : '');
  const 보류 = '사유' in r.보류
    ? `- 보류로 돌린 케이스: 못 읽었다 — ${r.보류.사유}`
    : `- 보류로 돌린 케이스 ${String(r.보류.length)}: ${r.보류.slice(0, 보류상한).map((h) => `${h.tcId}(${h.reason.replace(/\s+/g, ' ').slice(0, 80)})`).join(' · ') || '없음'}`;
  const 쪽지 = r.쪽지 === null ? [] : r.쪽지.trim().slice(0, 쪽지상한).split('\n').map((x) => `  > ${x}`);
  return [
    '',
    `--- 인수인계 (컨텍스트 60% 로 바뀐 ${String(r.차례)}번째 세션) ---`,
    '앞 세션은 멈추지 않았다. 대화만 새것이고 작업 폴더 · 임시 자리 · 돌려 본 기록은 그대로다. 결과 요약에 `이어받음:` 줄을 적지 않는다. 아래는 에이전트가 모은 것이다.',
    `- 끝낸 단계: ${끝낸.join(' · ') || '없음'}`,
    `- 지금 단계: ${지금 ?? '표지 없음'} — 이 단계부터 잇는다. 단계에 들어가며 그 표지를 다시 말한다`,
    `- 만든 케이스 파일 ${String(r.새케이스.length)}: ${파일 || '없음'}`,
    `- 마지막 빠른 검사: ${r.결과['빠른 검사'] ?? '안 돌림'}`,
    `- 마지막 돌려 보기: ${r.결과['돌려 보기'] ?? '안 돌림'}`,
    보류,
    ...(쪽지.length === 0 ? ['- 앞 AI 쪽지: 없음'] : ['- 앞 AI 쪽지(앞 AI 의 짐작이다 — 파일과 다르면 파일을 믿는다):', ...쪽지]),
  ];
}

/** 55% 알림 글 — 빠른 검사 · 돌려 보기 출력 맨 위에 ※ 로 찍힌다 */
export const 알림글 = (임시: string): string =>
  `메인 AI 에게: 컨텍스트를 곧 다 쓴다(60% 에서 새 세션으로 바뀐다). 하던 일은 그대로 하되, 다음 세션에 넘길 쪽지를 \`${join(임시, 교대자리.쪽지)}\` 에 ${String(쪽지상한)}자 안으로 남긴다. 단계 · 만든 파일 · 검사 결과 · 보류는 에이전트가 넘기니 적지 말고 짐작 · 믿지 말 것 · 바로 다음 할 일만 적는다. 보조 AI 는 이 줄을 무시하고 맡은 일을 끝낸다`;

/** 빠른 검사 · 돌려 보기가 출력 맨 위에 찍는다 — 메인 AI 는 자기 컨텍스트를 못 봐 명령 출력으로 안다 */
export function 교대알림찍기(env: NodeJS.ProcessEnv): void {
  const 자리 = env.AUTHORING_GATE3_DIR;
  if (!자리 || !existsSync(join(자리, 교대자리.알림))) return;
  const 글 = readFileSync(join(자리, 교대자리.알림), 'utf8').trim();
  if (글 !== '') console.log(`※ ${글}`);
}

/** 쪽지를 읽고 지운다 — 다음 교대에 낡은 쪽지가 안 가게 */
function 쪽지가져오기(임시: string): string | null {
  const 파일 = join(임시, 교대자리.쪽지);
  if (!existsSync(파일)) return null;
  const 글 = readFileSync(파일, 'utf8');
  rmSync(파일, { force: true });
  return 글.trim() === '' ? null : 글;
}

/** 단계 · 만든 케이스가 그대로이고 케이스 수정 · 새 실행 기록도 없는 교대가 이만큼 이어지면 그친다 — 읽기만 하다 60% 에 닿는 세션이 끝없이 바뀌며 한도를 쓴다 */
const 헛교대상한 = 2;

/** 임시 자리의 실행 기록 이름(`gate3-*.json` — 웹 마지막 · 보조 한 판 · 폰 · PC 돌려 보기), 이름 차례 */
const 실행기록들 = (임시: string): string[] =>
  existsSync(임시) ? readdirSync(임시).filter((n) => n.startsWith('gate3-') && n.endsWith('.json')).sort() : [];

/**
 * 메인 세션을 띄우고, 60% 로 끊겼으면 거둔 뒤 같은 폴더에서 새 세션을 이어하기(CONTEXT) · 인수인계 절로 띄운다.
 * 감시는 자식을 띄울 때마다 새로 만든다(`새감시`) — 크레딧이 떨어져 구독으로 이어 띄운 자식은 컨텍스트가 새것이다.
 * 멈춤 · 시간초과 · 스스로 끝냄은 그 결과를 그대로 낸다. 거두기 실패 · 헛교대는 끊김(코드 1)으로 낸다 — 폴더가 남아 이어하기가 잇는다. 앞 세션 출력은 `앞낸것` 에 모아 토큰을 다 더한다
 */
export async function 교대하며<R extends { 돌린것: 돌린결과; 앞낸것: string[] }>(o: {
  번호: number;
  임시: string;
  /** 자료 폴더 — 뒤에 띄운 앱 crawl 이 도나 본다 */
  자료?: string;
  처음: 이어하기 | undefined;
  값: { 정리토큰: number; 교대토큰: number };
  띄우기: (이어: 이어하기 | undefined, 새감시: () => 감시) => Promise<R>;
  /** 거둔 뒤 부른다 — 단계 · 새 케이스 · 보류 */
  재료: () => Promise<Pick<인수재료, '단계들' | '새케이스' | '보류'>>;
  거두기: () => Promise<boolean>;
  멈추라했다: () => boolean;
  알린다: (글: string) => void;
  /** 인수인계 글에 싣기 전에 비밀번호를 가린다 */
  가리기: (글: string) => string;
}): Promise<R> {
  const 알림파일 = join(o.임시, 교대자리.알림);
  const 앞: string[] = [];
  const 결과: 마지막결과 = {};
  let 이어 = o.처음;
  let 앞진도: string | null = null;
  let 헛교대 = 0;
  for (let 차례 = 1; ; 차례 += 1) {
    const 감시들: 감시[] = [];
    const 새감시 = (): 감시 => {
      rmSync(알림파일, { force: true });
      const 감 = 교대감시(
        o.값,
        () => {
          try {
            writeFileSync(알림파일, 알림글(o.임시));
          } catch (e) {
            o.알린다(`정리하라는 알림을 못 남겼다 — ${e instanceof Error ? e.message : String(e)}`);
          }
        },
        () => 뒤에도나(o.임시, o.자료),
      );
      감시들.push(감);
      return 감;
    };
    const r = await o.띄우기(이어, 새감시);
    rmSync(알림파일, { force: true });
    const 모은 = { ...r, 앞낸것: [...앞, ...r.앞낸것] };
    const 끊김 = (오류: string): R => ({ ...모은, 돌린것: { ...r.돌린것, 코드: 1, 오류 } });
    if (감시들.at(-1)?.교대했나() !== true || r.돌린것.멈춤으로죽음 || r.돌린것.시간초과) return 모은;
    if (o.멈추라했다()) return { ...모은, 돌린것: { ...r.돌린것, 멈춤으로죽음: true } };
    if (!(await o.거두기())) return 끊김('컨텍스트 교대 뒤 앞 세션의 프로세스를 거두지 못했다');
    for (const 감 of 감시들) Object.assign(결과, 감.결과());
    앞.push(...r.앞낸것, 넘긴세션(r.돌린것.낸것));
    const 재료 = await o.재료();
    // 돌려 보기 단계에서 Fail 케이스를 고치고 다시 돌리는 세션은 단계 · 새 케이스 수가 그대로다 — 케이스 수정과 새 실행 기록도 진척이다 (AFX-F5-01).
    // 돌려 보기 명령은 안 고친 케이스를 다시 돌리지 않아 고치지 않고 다시 부르기만 하면 새 기록이 안 생긴다 — 그 되풀이는 여전히 헛교대다
    const 진도 = `${재료.단계들.join('\n')}|${String(재료.새케이스.length)}|${실행기록들(o.임시).join('\n')}`;
    헛교대 = 진도 === 앞진도 && !감시들.some((감) => 감.고쳤나()) ? 헛교대 + 1 : 0;
    앞진도 = 진도;
    if (헛교대 >= 헛교대상한) {
      o.알린다(`메인 AI 교대를 그친다 — 이어 뜬 세션 ${String(헛교대상한)}개가 단계 · 만든 케이스 · 케이스 수정 · 새 실행 기록 없이 컨텍스트 60% 에 닿았다`);
      return 끊김(`컨텍스트 교대를 ${String(헛교대상한)}번 이어 했는데 단계와 만든 케이스가 그대로이고 케이스 수정 · 새 실행 기록도 없었다`);
    }
    const 인수 = 인수인계줄({ ...재료, 결과, 쪽지: 쪽지가져오기(o.임시), 차례: 차례 + 1 }).map(o.가리기);
    o.알린다(`메인 AI 컨텍스트가 60% 를 넘어 신규 세션으로 변경한다(${String(차례 + 1)}번째 세션)`);
    이어 = { 번호: o.번호, 이유: 'CONTEXT', 까닭: null, 인수 };
  }
}
