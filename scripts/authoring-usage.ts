// 자식 claude 의 stream-json 을 풀어 토큰 사용량·결과 글·로그 한 줄을 뽑고 서버에 알린다 (도메인/작성 §7 「토큰 사용량」)
// 다른 실행 도구(Codex CLI 등)를 붙이면 이 파일만 갈아 끼운다 — 에이전트의 나머지는 이 모양만 본다

import { 부른다 } from './authoring-io.js';

export interface 사용량 {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  /** 끊겨서 result 가 없었다 — 턴 이벤트로 센 하한값이다. 에이전트가 일부러 끊고 넘긴 세션(`넘긴세션`)은 끊김이 아니다 */
  partial: boolean;
  /** API 요금으로 친 참고값. 구독이라 청구액이 아니다. 끊기면 없다 */
  costUsd: number | null;
  model: string | null;
}

export interface 풀린흐름 {
  /** 결과 요약 — result 글, 없으면 assistant 글을 이은 것. 도구 결과는 싣지 않는다 */
  글: string;
  사용량: 사용량;
}

type 쪽 = { type?: string; text?: string; name?: string; input?: { command?: unknown } };
type 턴사용 = {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
};
type 모델사용 = {
  inputTokens?: number;
  outputTokens?: number;
  cacheReadInputTokens?: number;
  cacheCreationInputTokens?: number;
};
type 이벤트 = {
  type?: string;
  message?: { id?: string; model?: string; content?: 쪽[]; usage?: 턴사용 };
  result?: string;
  total_cost_usd?: number;
  modelUsage?: Record<string, 모델사용>;
  usage?: 턴사용;
  session_id?: string;
};

/** 자식 claude 세션 번호 — 같은 대화를 `--resume` 으로 이어 부를 때 쓴다(authoring-test-fix 요약되받기). 못 읽으면 undefined */
export function 세션번호(낸것: string): string | undefined {
  let 번호: string | undefined;
  for (const 줄 of 낸것.split('\n')) {
    const s = 읽기(줄)?.session_id;
    if (typeof s === 'string' && s !== '') 번호 = s;
  }
  return 번호;
}

export function 읽기(줄: string): 이벤트 | null {
  try {
    const 값: unknown = JSON.parse(줄);
    return typeof 값 === 'object' && 값 !== null ? (값 as 이벤트) : null;
  } catch {
    // 경고 글·잘린 마지막 줄(SIGKILL)은 이벤트가 아니다
    return null;
  }
}

/**
 * 메인 AI 턴 하나가 읽은 컨텍스트 크기 — 입력 + 캐시 만들기 + 캐시 읽기. 출력은 다음 턴 입력에 든다.
 * 보조 AI 줄(parent_tool_use_id 가 문자열)과 사용량이 없는 줄은 null (게임 학습 세션의 교대 판정)
 */
export function 컨텍스트크기(줄: string): number | null {
  const e = 읽기(줄);
  const u = e?.type === 'assistant' ? e.message?.usage : undefined;
  if (u === undefined || typeof (e as { parent_tool_use_id?: unknown }).parent_tool_use_id === 'string') return null;
  return 수(u.input_tokens) + 수(u.cache_creation_input_tokens) + 수(u.cache_read_input_tokens);
}

const 수 = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

function 가장많이쓴(출력: Map<string, number>): string | null {
  let 이름: string | null = null;
  let 최대 = -1;
  for (const [모델, n] of 출력) {
    if (n > 최대) {
      이름 = 모델;
      최대 = n;
    }
  }
  return 이름;
}

const 넘김표지 = 'handoff';

/**
 * 에이전트가 일부러 끊고 다음 세션으로 넘긴 자식의 출력(메인 AI 교대 · 게임 · 앱 배우기의 컨텍스트 60% · 마감)에 표지 줄을 붙인다.
 * result 가 없어도 끊김(partial)으로 세지 않는다. 교대가 한 번이라도 있으면 정상 완료가 대시보드에 "끊김"으로 보였다 (작성 §7 "토큰 사용량" · AFX-F5-01)
 */
export const 넘긴세션 = (낸것: string): string => `${낸것}\n${JSON.stringify({ type: 넘김표지 })}`;

export function 흐름풀기(낸것: string): 풀린흐름 {
  // 같은 메시지가 콘텐츠 블록마다 되풀이된다. 앞 사본의 출력은 스트리밍 중간값이라 마지막 사본을 쓴다
  const 턴들 = new Map<string, { model: string; usage: 턴사용 }>();
  const 글들: string[] = [];
  let 결과: 이벤트 | null = null;
  let 넘김 = false;

  for (const 줄 of 낸것.split('\n')) {
    const e = 읽기(줄);
    if (e === null) continue;
    if (e.type === 'result') {
      결과 = e;
      continue;
    }
    if (e.type === 넘김표지) {
      넘김 = true;
      continue;
    }
    if (e.type !== 'assistant' || e.message === undefined) continue;
    const { id, model, content, usage } = e.message;
    if (id !== undefined && usage !== undefined) 턴들.set(id, { model: model ?? '', usage });
    for (const c of content ?? []) if (c.type === 'text' && c.text) 글들.push(c.text);
  }

  // 턴 합 — 끊겼을 때의 하한값이자, result 에 사용량이 없을 때의 대신값이다
  const 턴출력 = new Map<string, number>();
  const 턴합 = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  for (const { model, usage } of 턴들.values()) {
    턴합.input += 수(usage.input_tokens);
    턴합.output += 수(usage.output_tokens);
    턴합.cacheRead += 수(usage.cache_read_input_tokens);
    턴합.cacheWrite += 수(usage.cache_creation_input_tokens);
    if (model !== '') 턴출력.set(model, (턴출력.get(model) ?? 0) + 수(usage.output_tokens));
  }
  const 턴모델 = 가장많이쓴(턴출력);

  if (결과 === null) {
    // 넘긴 세션도 비용은 모른다 — result 가 없다. 출력은 스트리밍 중간값이라 조금 적게 센다
    return { 글: 글들.join('\n'), 사용량: { ...턴합, partial: !넘김, costUsd: null, model: 턴모델 } };
  }

  // result 가 왔으면 끝까지 돈 것이다 — 사용량 칸이 판마다 달라도 끊김으로 세지 않는다
  let 합 = 턴합;
  let 모델 = 턴모델;
  if (결과.modelUsage !== undefined) {
    // 하위 에이전트·보조 호출까지 든 넓은 합이다 — 메인 루프의 usage 는 그보다 좁다 (2026-09-27 실측)
    const 출력 = new Map<string, number>();
    합 = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
    for (const [이름, m] of Object.entries(결과.modelUsage)) {
      합.input += 수(m.inputTokens);
      합.output += 수(m.outputTokens);
      합.cacheRead += 수(m.cacheReadInputTokens);
      합.cacheWrite += 수(m.cacheCreationInputTokens);
      출력.set(이름, 수(m.outputTokens));
    }
    모델 = 가장많이쓴(출력) ?? 턴모델;
  } else if (결과.usage !== undefined) {
    합 = {
      input: 수(결과.usage.input_tokens),
      output: 수(결과.usage.output_tokens),
      cacheRead: 수(결과.usage.cache_read_input_tokens),
      cacheWrite: 수(결과.usage.cache_creation_input_tokens),
    };
  }
  const 비용 = 결과.total_cost_usd;
  return {
    글: typeof 결과.result === 'string' ? 결과.result : 글들.join('\n'),
    사용량: {
      ...합,
      partial: false,
      costUsd: typeof 비용 === 'number' && Number.isFinite(비용) && 비용 >= 0 ? 비용 : null,
      model: 모델,
    },
  };
}

/** 크레딧이 도중에 떨어져 구독으로 이어 띄운 요청 — 서버는 한 번만 받아 두 자식이 쓴 것을 더한다. 글은 뒤 자식 것이다 */
export function 흐름더하기(앞: 풀린흐름, 뒤: 풀린흐름): 풀린흐름 {
  const [a, b] = [앞.사용량, 뒤.사용량];
  return {
    글: 뒤.글,
    사용량: {
      input: a.input + b.input,
      output: a.output + b.output,
      cacheRead: a.cacheRead + b.cacheRead,
      cacheWrite: a.cacheWrite + b.cacheWrite,
      partial: a.partial || b.partial,
      costUsd: a.costUsd === null || b.costUsd === null ? null : a.costUsd + b.costUsd,
      model: (b.output >= a.output ? b.model : a.model) ?? b.model ?? a.model, // 출력이 많은 쪽 — 한 자식 때와 같은 셈이다
    },
  };
}

/**
 * 글자 단위로 자른다 — `slice` 는 이모지(서로게이트 짝)를 반으로 갈라 깨진 글자를 남긴다.
 * 상한은 UTF-16 길이다. 서버가 `length` 로 가두므로 글자 수로 세면 이모지 글이 넘친다
 */
export function 글자자르기(글: string, 상한: number): string {
  let 남길 = '';
  for (const 자 of 글) {
    if (남길.length + 자.length > 상한) break;
    남길 += 자;
  }
  return 남길;
}

/** 에이전트 로그에 흘릴 한 줄. 도구 결과·사고는 흘리지 않는다 — 훑은 화면 글과 계정 원문이 섞일 수 있다 */
export function 흘릴줄(줄: string): string | null {
  const e = 읽기(줄);
  if (e === null || e.type !== 'assistant') return null;
  for (const c of e.message?.content ?? []) {
    if (c.type === 'tool_use' && c.name) return `· ${c.name}`;
    // 비지 않은 첫 줄이 한글일 때만 — 자식이 영어로 말하거나(「It works this time.」) CLI 가 영어 안내(「Credit balance is too low」)를 내거나
    // 첫 줄을 비우면 영어 · 빈 진척 줄이 됐다(GAME-F2-16 · #14671). 크레딧 바닥은 에이전트가 다음 줄에 한국어로 따로 적는다.
    // 첫 줄이 영어여도 단계 표지 줄은 흘린다 — 단계 시각이 빠지지 않게. 그 밖의 뒤 줄은 화면 글이 섞일 수 있어 안 본다
    const 줄들 = c.type === 'text' ? (c.text ?? '').split('\n').filter((l) => l.trim() !== '') : [];
    const 고른 = [줄들[0], 줄들.find((l) => l.includes('[단계]'))].find((l) => l !== undefined && /[가-힣]/.test(l));
    if (고른 !== undefined) return `» ${글자자르기(고른.trim(), 120)}`;
  }
  return null;
}

/**
 * 풀어서 한 번 알린다. **어떤 끝내기보다 먼저** 불러야 한다 — 끝난 행은 409 라 늦으면 버려진다(authoring-usage.test 가 순서를 본다).
 * 관측이 본 작업을 깨면 안 되므로 실패는 로그만 남긴다. 거절(401·403)만 던진다 — 줄 돌기가 그걸 보고 멈춘다
 */
export async function 사용량보고(
  길: { 주소기지: string; 토큰: string },
  서비스: string,
  id: number,
  낸것: string,
  /** 앞서 띄운 자식들의 출력(크레딧 자식 · 게임 탐색 세션) — 토큰을 다 더하고 글은 마지막 자식 것 */
  앞낸것: readonly string[] = [],
): Promise<풀린흐름> {
  const 풀린 = [...앞낸것, 낸것].map(흐름풀기).reduce(흐름더하기);
  const { costUsd, model, ...나머지 } = 풀린.사용량;
  const 몸 = { ...나머지, ...(costUsd === null ? {} : { costUsd }), ...(model === null ? {} : { model }) };
  const 표 = `입력 ${나머지.input} · 출력 ${나머지.output} · 캐시 ${나머지.cacheRead + 나머지.cacheWrite}${나머지.partial ? ' (끊김 · 하한값)' : ''}`;
  console.log(`[작성] ${id}번 토큰 ${표}`);
  try {
    const 답 = await 부른다(길.주소기지, 길.토큰, `/authoring/requests/${id}/usage?service=${encodeURIComponent(서비스)}`, {
      method: 'POST',
      body: 몸,
    });
    if (답.status !== 200) console.error(`[남김] ${id}번 토큰 사용량을 서버가 안 받았다 (${답.status})`);
  } catch (err) {
    if (err instanceof Error && err.message.includes('서버가 거절했다')) throw err;
    console.error(`[남김] ${id}번 토큰 사용량을 못 알렸다: ${err instanceof Error ? err.message : String(err)}`);
  }
  return 풀린;
}
