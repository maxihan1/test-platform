// 작성 모니터링 — 자식 흐름 줄과 에이전트 알림으로 진척의 세션 · 컨텍스트 · 마지막 말 · 대기 칸과 AI 작업 기록 줄을 모은다 (도메인/작성 §7 「작성 모니터링」)
// 16129 → 16131 동안 화면에 단계 한 줄과 파일 수만 보여 무엇을 하는지 알 수 없었다(2026-12-01 사용자). 요구사항 · 실행 확인 집계는 authoring-monitor-count

import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { 표주인 } from './authoring-slot.js';

import { 글자자르기, 컨텍스트크기 } from './authoring-usage.js';

export type 기록종류 = 'SAID' | 'WAIT' | 'RESULT' | 'SESSION' | 'STOP' | 'SILENT';
/** 서버 authoring_log 한 줄 — 모양은 서버가 가둔다(text 1~300자 · until 은 SILENT 만) */
export interface 기록줄 {
  at: string;
  kind: 기록종류;
  text: string;
  until?: string;
}

/** 메인 AI 컨텍스트 창 — 교대 판정(authoring-learn 학습값)과 같은 수 */
const 창 = 1_000_000;
const 말없음_ms = 5 * 60_000;
const 한번에 = 50;
/** 신호를 오래 못 보내도 메모리가 끝없이 늘지 않게 — 넘으면 오래된 줄부터 버린다 */
const 쌓기상한 = 2_000;

/** 이모지 같은 두 칸 글자를 반으로 자르거나 NUL 을 남기면 Postgres jsonb 가 거절해 신호가 500 으로 끊긴다 — 글자 단위로 자르고 NUL 을 뺀다 */
const 자름 = (글: string, n: number): string => {
  const 깨끗 = 글.split('\u0000').join('');
  return 깨끗.length > n ? `${글자자르기(깨끗, n - 1)}…` : 깨끗;
};
const 때글 = (ms: number): string => new Date(ms).toISOString();
const 백분 = (토큰: number): number => Math.min(100, Math.max(0, Math.round((토큰 / 창) * 100)));
/** 단계 표지만인 줄 — 기록에 「[단계] 빠른 검사」가 말처럼 남지 않게. 따옴표로 감싼 표지도 같다(authoring-progress 표지 읽기) */
const 표지줄 = (줄: string): boolean => /^\s*[`"'「]?\s*\[단계\]/.test(줄);

type 쪽 = { type?: string; text?: string };
type 흐름 = { type?: unknown; subtype?: unknown; is_error?: unknown; parent_tool_use_id?: unknown; message?: { content?: unknown } };

interface 세션 {
  시작: number;
  끝: number;
  /** result 이벤트를 받았다 — 스스로 끝났다 */
  결과: boolean;
  컨텍스트: number;
}

/**
 * 브라우저 자리 대기열에 이 작업 트리 줄이 섰나 — 돌려 보기 명령이 자리를 기다린다(authoring-slot 줄서기 · authoring-run3 줄열쇠).
 * 주인이 없는 표(마감으로 돌아와 다시 부르기 전 · 죽은 주인)는 아무도 기다리지 않는 것이라 안 센다. 테스트 수정 예산이 이 대기를 빼고 센다(도메인/BTS §3.12 "테스트 수정 묶음" 4)
 */
export function 자리대기(트리: string, 폴더: string): { since: string } | null {
  const 지문 = createHash('sha1').update(resolve(트리)).digest('hex').slice(0, 8);
  const 지금 = Date.now();
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더);
  } catch {
    return null; // 자리 폴더가 없으면 아무도 기다리지 않는다
  }
  const 때들 = 이름들
    .map((이름) => /^\.줄-(\d+)-([0-9a-f]{8})-/.exec(이름))
    .filter((m): m is RegExpExecArray => m !== null && m[2] === 지문 && 표주인(join(폴더, m.input), 지금) !== null)
    .map((m) => Number(m[1]));
  return 때들.length === 0 ? null : { since: 때글(Math.min(...때들)) };
}

/** `처음이유` — 첫 세션 줄에 붙일 이유(이어서 작성이면 그것). 그다음 세션 이유는 에이전트 알림 글에서 읽는다 */
export function 모니터(o: { 가리기: (글: string) => string; 지금?: () => number; 자리대기?: () => { since: string } | null; 처음이유?: string }) {
  const 지금 = o.지금 ?? Date.now;
  const 세션들: 세션[] = [];
  let 줄들: 기록줄[] = [];
  let 마지막말: { 글: string; 때: string } | null = null;
  let 앞말 = '';
  let 마지막출력: number | null = null;
  let 도구중 = false;
  // 마지막 도구 결과가 온 때 — 결과는 다음 말보다 먼저 와서, 말이 다시 나올 때 도구중은 이미 거짓이다
  let 도구끝: number | null = null;
  let 대기: { what: string; since: string } | null = null;
  let 다음이유: string | null = o.처음이유 ?? null;

  const 쌓기 = (kind: 기록종류, text: string, at = 지금(), until?: number): void => {
    const 글 = 자름(o.가리기(text).replace(/\s+/g, ' ').trim(), 300);
    if (글 === '') return; // 서버는 빈 글을 BAD_LOG 로 거절하고 그 신호의 줄을 다 버린다
    줄들.push({ at: 때글(at), kind, text: 글, ...(until === undefined ? {} : { until: 때글(until) }) });
    if (줄들.length > 쌓기상한) 줄들 = 줄들.slice(-쌓기상한);
  };
  /** 스스로 끝나지 않은(result 가 없거나 오류 result 인) 마지막 세션을 STOP 으로 남긴다 — 한 번만 */
  const 중단적기 = (): void => {
    const 앞 = 세션들.at(-1);
    if (앞 === undefined || 앞.결과) return;
    앞.결과 = true;
    쌓기('STOP', `세션 ${String(세션들.length)} 중단 · 컨텍스트 사용량 ${String(백분(앞.컨텍스트))}%`, 앞.끝);
  };
  const 새세션 = (때: number): 세션 => {
    중단적기();
    const s = { 시작: 때, 끝: 때, 결과: false, 컨텍스트: 0 };
    세션들.push(s);
    // 비켜 준 PC 를 다시 받아 새 세션이 떴으면 기다림이 끝났다
    대기 = null;
    마지막출력 = null;
    도구중 = false;
    도구끝 = null;
    쌓기('SESSION', `세션 ${String(세션들.length)} 시작${다음이유 === null ? '' : ` · ${다음이유}`}`, 때);
    다음이유 = null;
    return s;
  };

  return {
    /** 자식 stdout 한 줄 — 흘림줄이 부른다 */
    먹기(줄: string): void {
      let e: 흐름 | null;
      try {
        e = JSON.parse(줄) as 흐름;
      } catch {
        return; // 경고 글 · 잘린 줄은 이벤트가 아니다
      }
      if (typeof e !== 'object' || e === null) return;
      const 때 = 지금();
      const 보조 = typeof e.parent_tool_use_id === 'string';
      if (e.type === 'system' && e.subtype === 'init' && !보조) return void 새세션(때);
      const 세 = 세션들.at(-1) ?? 새세션(때);
      세.끝 = 때;
      if (보조) return;
      // 크레딧 바닥 · API 오류로 끝난 세션은 오류 result 를 낸다 — 스스로 끝낸 것이 아니라 중단으로 본다
      if (e.type === 'result') return void (세.결과 = e.is_error !== true);
      const 쪽들 = Array.isArray(e.message?.content) ? (e.message.content as 쪽[]) : [];
      if (e.type === 'user') {
        if (쪽들.some((c) => c.type === 'tool_result')) [도구중, 도구끝] = [false, 때];
        return;
      }
      if (e.type !== 'assistant') return;
      const 크기 = 컨텍스트크기(줄);
      if (크기 !== null) 세.컨텍스트 = 크기;
      // 메인 AI 가 한참 말이 없다가 다시 나오면 그 구간을 한 줄로 남긴다
      if (마지막출력 !== null && 때 - 마지막출력 >= 말없음_ms) {
        // 그 구간 대부분을 명령이 돌았으면(결과가 말없음 기준보다 늦게 왔으면) 명령을 기다린 것이다
        const 명령 = 도구중 || (도구끝 !== null && 도구끝 - 마지막출력 >= 말없음_ms);
        쌓기('SILENT', `${String(Math.round((때 - 마지막출력) / 60_000))}분간 AI 출력 없음${명령 ? ' · 실행 명령 진행 중' : ''}`, 마지막출력, 때);
      }
      마지막출력 = 때;
      for (const c of 쪽들) {
        if (c.type === 'tool_use') 도구중 = true;
        if (c.type !== 'text' || typeof c.text !== 'string') continue;
        const 말줄 = c.text.split('\n').map((x) => x.trim()).filter((x) => x !== '' && !표지줄(x));
        if (말줄.length === 0) continue;
        const 말 = 말줄.join(' ');
        if (말 === 앞말) continue;
        앞말 = 말;
        const 첫줄 = 자름(o.가리기(말줄[0]!), 160);
        if (첫줄 !== '') 마지막말 = { 글: 첫줄, 때: 때글(때) };
        쌓기('SAID', 말, 때);
      }
    },
    /** 에이전트 알림 한 줄 — 기다림과 새 세션 이유만 골라 기록에 남긴다. 알림 글이 정본이라 여기서 글을 본다(authoring-billing · authoring-main-handoff · authoring-explore · authoring-learn) */
    알림(글: string): void {
      if (/API 크레딧/.test(글)) {
        다음이유 = 'API 크레딧 부족으로 구독 계정';
        쌓기('WAIT', 'API 크레딧 부족으로 구독 계정으로 다시 시작');
      } else if (/컨텍스트가 60% 를 넘어/.test(글)) 다음이유 = '컨텍스트 교대'; // 뒤 문구는 단어 정리로 바뀐 적이 있어(#1125) 앞만 본다 — authoring-main-handoff.test.ts 가 실제 알림 글로 확인한다
      else if (/체크포인트를 지났다/.test(글)) 다음이유 = '케이스 작성';
      else if (/PC 를 기다리는 정식 실행이 있어 비켜 준다/.test(글)) {
        대기 = { what: '정식 실행이 PC 를 쓰는 동안 대기', since: 때글(지금()) };
        쌓기('WAIT', 대기.what);
      }
    },
    /** 실행 확인 집계가 새 결과를 낼 때 */
    결과(글: string): void {
      쌓기('RESULT', 글);
    },
    /** 메인 AI 가 부른 명령이 결과를 받았나 — 돌려 보기 명령 도중의 반쪽 기록을 RESULT 로 남기지 않게 (authoring-monitor-count) */
    한가함: (): boolean => !도구중,
    /** 진척에 얹을 칸 — 세션 · 컨텍스트 · 마지막 말 · 대기 */
    진척(): { sessions?: number[]; contextPct?: number; lastSaid?: string; lastSaidAt?: string; waiting?: { what: string; since: string } } {
      const 끝 = 지금();
      const 자리 = 대기 ?? (() => {
        const w = o.자리대기?.() ?? null;
        return w === null ? null : { what: '브라우저 실행 자리 대기', since: w.since };
      })();
      const 세 = 세션들.at(-1);
      return {
        // 세션 시간은 다음 세션이 뜰 때까지다(세션 사이 대기 포함) — 화면이 단계 시간(벽시계)과 비교해 어느 세션에서 이어받았는지 셈한다
        ...(세션들.length === 0 ? {} : { sessions: 세션들.map((s, i, 다) => Math.max(0, Math.round(((다[i + 1]?.시작 ?? 끝) - s.시작) / 1000))).slice(-50) }),
        ...(세 === undefined ? {} : { contextPct: 백분(세.컨텍스트) }),
        ...(마지막말 === null ? {} : { lastSaid: 마지막말.글, lastSaidAt: 마지막말.때 }),
        ...(자리 === null ? {} : { waiting: { what: 자름(자리.what, 80), since: 자리.since } }),
      };
    },
    /** 행을 닫기 직전 — 사람 중단 · 시간 초과 · 끊김으로 끝난 마지막 세션도 STOP 을 남긴다 */
    마감: 중단적기,
    /** 신호에 실을 줄 — 50줄까지 꺼낸다. 못 보냈으면 `되돌리기` */
    꺼내기(): 기록줄[] {
      return 줄들.splice(0, 한번에);
    },
    되돌리기(앞줄: 기록줄[]): void {
      줄들 = [...앞줄, ...줄들].slice(-쌓기상한);
    },
  };
}
export type 모니터손 = ReturnType<typeof 모니터>;
