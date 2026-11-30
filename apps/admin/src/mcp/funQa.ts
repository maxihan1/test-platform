// MCP 도구 funqa_result — 게임 애플리케이션에서 가장 늦게 끝난 fun QA 리포트 하나를 fun QA 화면 통로와 같은 함수 · 같은 권한으로 읽는다 (도메인/챗봇 §3.14 「fun QA」 · 도메인/BTS §7 「MCP」)

import type { 사용자 } from '../auth/store.js';
import { 게임인가, 저장된리포트, 최신펀QA읽기 } from '../authoring/funQaStore.js';
import { 열기, 자르기, 최대줄, type 도구답 } from './tools.js';

// AI 해석은 지표마다 2,000자까지라 30줄이면 답 하나가 맥락 창을 다 먹는다 — 머리만 싣고 나머지는 화면 링크로 본다
const 해석상한 = 500;

// 없는 경우는 오류가 아니라 빈 결과다 — BAD_INPUT 이면 AI 가 칸을 바꿔 가며 되풀이한다 (BTS §7 funqa_result)
const 빈것 = (이유: string): 도구답 => ({ ok: true, data: { empty: 이유 } });

export async function 펀QA결과(사람: 사용자, service: string): Promise<도구답> {
  const 번호 = 열기(사람, '/api/authoring/funqa', service);
  if (typeof 번호 !== 'number') return 번호;
  if (!(await 게임인가(번호))) return 빈것('게임 애플리케이션이 아니다');
  const 최신 = await 최신펀QA읽기(번호);
  if (최신 === null) return 빈것('끝난 fun QA 가 없다');
  const 리포트 = 저장된리포트(최신.result, service);
  if (리포트 === null) return 빈것('fun QA 리포트를 읽지 못했다');

  // 지표의 stage 는 스테이지 key 다 — AI 가 사람에게 말할 이름으로 바꿔 싣는다
  const 이름 = new Map(리포트.stages.map((s) => [s.key, s.name]));
  return {
    ok: true,
    data: {
      requestId: 최신.id,
      finishedAt: 최신.finishedAt,
      buildNo: 최신.buildNo,
      summary: 리포트.summary,
      caveat: 리포트.caveat,
      stages: 리포트.stages.map((s) => ({ name: s.name, plays: s.plays, cleared: s.cleared, line: s.line, note: s.note })),
      items: 리포트.items.slice(0, 최대줄).map((x) => ({
        id: x.id,
        stage: 이름.get(x.stage) ?? x.stage,
        name: x.name,
        value: x.value,
        plays: x.plays,
        ai: 자르기(x.ai, 해석상한),
        where: x.where,
        unit: x.unit,
        span: x.span,
        agg: x.agg,
      })),
      ...(리포트.items.length > 최대줄 ? { truncated: true } : {}),
      link: `#/funqa?service=${encodeURIComponent(service)}`,
    },
  };
}
