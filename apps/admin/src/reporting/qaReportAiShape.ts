// QA 리포트 남은 리스크 AI 결과 모양 · 글 짓기 — 성능 AI 일 검사(perf/ai.ts)와 리포트가 같이 쓰는 순수 함수 (도메인/리포팅 §3.17 「남은 리스크 — AI」)

import { z } from 'zod';

const 리스크줄 = z.object({
  text: z.string().trim().min(1).max(300),
  // 근거 케이스 · 이슈 · 실행 번호. 재료 밖에서 MCP 로 찾은 번호도 있어 있는지까지는 안 본다.
  // 실패가 많은 실행에서 AI 가 10개를 넘겨 달면 결과가 통째로 버려졌다(일 #108 · #109 · #116 · #118) — 앞 10개만 쓰고, 비었거나 50자를 넘는 것은 번호가 아니라 뺀다
  refs: z.array(z.string()).default([]).transform((refs) => refs.map((x) => x.trim()).filter((x) => x !== '' && x.length <= 50).slice(0, 10)),
});

export const 리스크모양 = z.object({
  functional: z.array(리스크줄).max(10),
  nonFunctional: z.array(리스크줄).max(10),
});
export type 리스크결과 = z.infer<typeof 리스크모양>;

export const 묶음머리 = { functional: '기능 리스크', nonFunctional: '비기능 리스크' } as const;
export const 리스크없음 = '확인된 리스크 없음';

// 배포 판단은 사람이 한다(§3.17 결정 10) — 프롬프트로 막고, 그래도 쓰면 결과를 받지 않는다
// 「배포 가능성 점검」처럼 판단이 아닌 말은 지나가게 끝말까지 본다. 조사 하나(을 · 는 · 도 …)를 사이에 둘 수 있다
const 판단말 =
  /(배포|출시|릴리[스즈])(을|를|은|는|이|가|도)?\s*(해도\s*(됩니다|돼|좋|괜찮)|하셔도|하는\s*것을?\s*권|진행해도|가능합니다|가능해요|가능한\s*상태|불가합니다|불가해요|보류(합니다|하|해|를|가|가\s*필요)|권장|권합니다)|\bgo\s*\/\s*no[\s-]?go\b|\bno[\s-]go\b/i;

/** 두 묶음을 개조식 글 하나로 — 사람이 고치는 칸이 글 하나라 처음 글도 같은 형태로 둔다 */
export function 리스크글(r: 리스크결과): string {
  const 묶음 = (k: keyof typeof 묶음머리) => [
    묶음머리[k],
    ...(r[k].length === 0 ? [`- ${리스크없음}`] : r[k].map((x) => `- ${x.text.replace(/\s+/g, ' ')}${x.refs.length === 0 ? '' : ` (${x.refs.join(' · ')})`}`)),
  ];
  return [...묶음('functional'), ...묶음('nonFunctional')].join('\n');
}

/** 모양을 지난 결과를 다듬는다. 판단 말이 섞였으면 이유 */
export function 리스크거르기(r: 리스크결과): { output: 리스크결과 & { text: string } } | { error: string } {
  const 글 = 리스크글(r);
  if (판단말.test(글)) return { error: '배포 판단 말이 들어 있습니다' };
  return { output: { ...r, text: 글 } };
}
