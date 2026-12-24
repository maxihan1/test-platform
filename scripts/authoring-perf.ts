// 작성 에이전트가 성능 AI 일을 한 자리에서 하나씩 집어 claude 로 돌리고 결과를 돌려주는 고리 (SPEC 도메인/성능 §7 「AI 일」)

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { 자식환경 } from './authoring-chain.js';
import { 돌린다, 멈춤, 부른다, 쉬기 } from './authoring-io.js';
import { 모델설정, 모델인자 } from './authoring-model.js';
import { 답에서JSON, 성능프롬프트 } from './authoring-perf-prompt.js';
import { MCP설정글 } from './authoring-rules.js';
import { type 글필드, 걸리면한번더, 결과걸림, 단어다시글 } from './authoring-words.js';

export { 답에서JSON, 성능프롬프트 };

// 도구 · MCP · 스킬을 하나도 안 준다 — 재료(녹화 응답 · 올린 파일)는 남이 쓴 글이라 그 안의 지시를 따를 손을 남기지 않는다.
// 막을 목록이 아니라 빈 허용 목록이다 — 막을 목록은 새 도구 이름이 생기면 뚫린다
const 도구없음 = ['--tools', '', '--strict-mcp-config', '--disable-slash-commands'];
const 제한 = 15 * 60_000;
/** 한 번 더 묻기를 포함한 전체 시간 — 서버 일제한분(20분)보다 2분 앞에서 끊어 결과를 보낼 여유를 둔다 */
const 다시묻기한도 = 18 * 60_000;
// 예외는 QA 리포트 남은 리스크 하나다 — 읽기 도구 셋만 이름으로 연다. 재료에 남이 쓴 글(이슈 제목)이 들어도 쓰는 도구가 없어 바꿀 것이 없다
// (도메인/리포팅 §3.17 「남은 리스크 — AI」). 사용자 설정은 안 읽는다 — 거기 넓은 허용이 있으면 허용 목록이 무력해진다(authoring-draft.ts 와 같다)
export const 리스크도구 = ['mcp__qa-hub__map_search', 'mcp__qa-hub__run_result', 'mcp__qa-hub__bts_search'];

/** claude 도구 인자. MCP 설정 파일이 있으면 읽기 도구 셋만, 없으면 아무것도 */
export function 성능도구인자(설정파일: string | null): string[] {
  if (설정파일 === null) return 도구없음;
  return ['--tools', '', '--disable-slash-commands', '--setting-sources', 'project,local', '--strict-mcp-config', '--mcp-config', 설정파일, '--allowedTools', 리스크도구.join(',')];
}

/**
 * 사람이 읽는 글 필드 — 화면 · QA 리포트에 그대로 나간다(authoring-perf-prompt.ts 종류별 "내는 모양"). 모두 §1 로 본다.
 * url · method · body · headers · 변수 · 번호 · 경로는 대상 서버의 값이라 안 본다
 */
export const 성능글필드: 글필드 = Object.fromEntries(
  ['name', 'reason', 'why', 'notes', 'basis', 'title', 'items', 'label', 'headline', 'text', 'verified', 'trend', 'impact', 'previous', 'cause', 'how', 'watch', 'overlap', 'question'].map((k) => [k, '화면']),
);

export interface 성능손 {
  부른다: typeof 부른다;
  돌린다: typeof 돌린다;
  쉬기: (ms: number) => Promise<unknown>;
}
const 기본손: 성능손 = { 부른다, 돌린다, 쉬기 };

export interface 성능일 {
  id: number;
  kind: string;
  input: unknown;
  /** REPORT_RISK 일에만 오는 MCP 열쇠 — 일이 RUNNING 인 동안만 산다 */
  mcpKey?: string;
}

type 끝몸 = { output: Record<string, unknown> } | { error: string };

/** 일 하나를 돌려 서버에 보낼 몸을 만든다. 실패는 던지지 않고 error 로 낸다 — 서버가 그 일을 FAILED 로 닫는다 */
export async function 성능일하기(일: 성능일, 손: 성능손 = 기본손, 신호?: AbortSignal, 주소?: string): Promise<끝몸> {
  const 프롬프트 = 성능프롬프트(일.kind, 일.input);
  if (프롬프트 === null) return { error: `이 에이전트가 모르는 일: ${일.kind}` };
  const 모델 = 모델설정(process.env);
  if ('이유' in 모델) return { error: 모델.이유 };
  // 도구를 막아도 cwd 는 비워 둔다 — 저장소 파일이 프롬프트에 섞이지 않게
  const 폴더 = mkdtempSync(join(tmpdir(), 'authoring-perf-'));
  try {
    // 열쇠는 남은 리스크 일에만 온다. 다른 종류에 열쇠가 섞여 와도 도구를 열지 않는다
    const 설정글 = 일.kind === 'REPORT_RISK' && 주소 !== undefined ? MCP설정글(주소, 일.mcpKey) : undefined;
    const 설정파일 = 설정글 === undefined ? null : join(폴더, 'mcp.json');
    if (설정파일 !== null) writeFileSync(설정파일, 설정글!, { mode: 0o600 });
    const 시작 = Date.now();
    const 부르기 = (입력: string, 이번제한 = 제한) =>
      손.돌린다('claude', ['-p', ...모델인자(모델), '--output-format', 'text', ...성능도구인자(설정파일)], {
        cwd: 폴더,
        env: 자식환경(process.env, 폴더),
        input: 입력,
        제한: 이번제한,
        신호,
      });
    const 답 = await 부르기(프롬프트);
    if (답.멈춤으로죽음) return { error: '중단 신호로 끊겼다' };
    if (답.시간초과) return { error: 'claude 가 15분 안에 마치지 못했다' };
    if (답.코드 !== 0) return { error: `claude 가 ${답.코드 ?? '못 띄움'} 로 종료됐다: ${답.오류.slice(0, 200)}` };
    const 몸 = 답에서JSON(답.낸것);
    if (몸 === null) return { error: '답에서 JSON 객체를 읽지 못했다' };
    // 화면 · 리포트에 그대로 나가는 글이라 단어를 본다. 도구 없는 단발이라 세션을 잇지 않고 앞 답을 실어 한 번 더 부른다.
    // 서버는 집은 지 20분이 지난 일을 Fail 로 닫는다(apps/admin/src/perf/ai.ts 일제한분) — 남은 시간이 3분이 안 되면 묻지 않고 처음 답을 쓴다
    let 끊김 = false;
    const 다시 = async (걸린것: readonly string[]) => {
      const 남은 = 다시묻기한도 - (Date.now() - 시작);
      if (남은 < 3 * 60_000) return null;
      const 또 = await 부르기(`${프롬프트}\n\n[앞서 낸 답]\n${JSON.stringify(몸)}\n\n${단어다시글(걸린것, 'JSON')}`, Math.min(제한, 남은));
      끊김 = 또.멈춤으로죽음;
      return 또.코드 === 0 ? 답에서JSON(또.낸것) : null;
    };
    // 초안 종류의 트랜잭션 이름은 notes 의 키라 바꾸면 메모가 떨어진다
    const 필드 = 일.kind.startsWith('DRAFT_') ? { ...성능글필드, name: null } : 성능글필드;
    const 고친몸 = await 걸리면한번더(몸, (b) => 결과걸림(b, 필드), 다시, `성능 AI 일 ${String(일.id)}번(${일.kind})`);
    return 끊김 ? { error: '중단 신호로 끊겼다' } : { output: 고친몸 };
  } finally {
    rmSync(폴더, { recursive: true, force: true });
  }
}

/**
 * 일이 없으면 5초 쉬고, 있으면 그 일 하나를 끝까지 돌린 뒤 다시 집는다. 작성 요청의 동시 상한과 상관없는 한 자리다.
 * 거절(401·403)은 작성 고리와 같이 멈춤 이유에 적고 끝낸다 — 기다려도 안 풀린다
 */
export async function 성능일돌기(주소: string, 토큰: string, 신호?: AbortSignal, 손: 성능손 = 기본손): Promise<void> {
  while (신호?.aborted !== true && 멈춤.이유 === null) {
    try {
      const 답 = await 손.부른다(주소, 토큰, '/perf/ai-jobs/claim', { method: 'POST' });
      const 일 = (답.몸 as { job?: 성능일 | null } | null)?.job;
      if (일 != null) {
        console.log(`[성능] ${일.id}번을 집었다 (${일.kind}).`);
        const body = await 성능일하기(일, 손, 신호, 주소);
        const 끝 = await 손.부른다(주소, 토큰, `/perf/ai-jobs/${일.id}/finish`, { method: 'POST', body }).catch((err: unknown) => {
          // 그 일의 애플리케이션만 빠졌을 수 있다. 토큰 · 계정 문제면 바로 다음 집기가 거절돼 고리가 끝난다
          if (err instanceof Error && err.message.includes('서버가 거절했다')) return { status: 403 };
          throw err;
        });
        // 모양이 틀리면 서버가 그 일을 FAILED 로 두고 400 을 준다. 로그만 남기고 넘어간다
        if (끝.status !== 204) console.error(`[성능] ${일.id}번 끝내기가 ${끝.status} 를 냈다.`);
        continue;
      }
    } catch (err) {
      const 글 = err instanceof Error ? err.message : String(err);
      // 거절은 이 고리만 끝낸다 — 성능 일 하나 때문에 몇 시간짜리 작성 자식들을 죽이지 않는다
      if (글.includes('서버가 거절했다')) {
        console.error(`[성능] 서버가 성능 AI 일을 거절해 이 고리를 끝낸다: ${글}`);
        return;
      }
      console.error(`[기다림] 성능 일: ${글}`);
    }
    await 손.쉬기(5000);
  }
}
