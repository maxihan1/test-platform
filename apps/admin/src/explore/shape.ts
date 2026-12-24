// 탐색 목표 AI 일 두 종류의 결과 모양과 다듬기. 없는 맵 · 같은 제목 · 넘친 목표를 빼고 빠진 맵을 채운다 (도메인/탐색적테스트 §3.18 "목표" · §7 "성능 AI 일")

import { z } from 'zod';

import { jsonb에맞춘다 } from '../jsonbText.js';

export const 플레이목표상한 = 12;
const 길이 = { 제목: 80, 방법: 500, 짧은글: 200 } as const;

export interface 맵재료 {
  key: string;
  name: string;
  /** 마지막 점검 날짜(YYYY-MM-DD). 점검한 적이 없으면 null */
  lastChecked: string | null;
  /** 그 점검에서 걷지 못한 칸 수. 점검한 적이 없으면 null */
  unwalked: number | null;
}

/** explore_goal 한 줄에 적을 글 */
export interface 목표글 {
  angle: string;
  mapKey: string | null;
  title: string;
  how: string;
  watch: string;
  why: string;
}

// AI 는 글자 수를 잘 못 센다. 몇 글자 넘었다고 몇 분 걸린 결과를 버리지 않게 자른다. 글자 단위라 이모지가 반쪽으로 남지 않는다
const 글 = (상한: number) => z.string().transform((s) => [...jsonb에맞춘다(s).trim()].slice(0, 상한).join('').trim());
const 있는글 = (상한: number) => 글(상한).refine((s) => s !== '', '빈 글입니다');

const 플레이목표 = z.object({
  angle: z.enum(['TIMING', 'RULE', 'COOP', 'SPEED', 'RARE', 'UI', 'CARRY']),
  title: 있는글(길이.제목),
  how: 있는글(길이.방법),
  watch: 있는글(길이.짧은글),
  why: 있는글(길이.짧은글),
});
const 맵줄 = z.object({ map: z.string(), why: 글(길이.짧은글).default('') });
export const 후보모양 = z.object({ goals: z.array(z.union([플레이목표, 맵줄])).min(1).max(200) });

export const 검토모양 = z
  .object({
    title: 있는글(길이.제목),
    how: 글(길이.방법),
    watch: 글(길이.짧은글),
    overlap: 글(길이.짧은글).default(''),
    question: 글(길이.짧은글).nullable().default(null).transform((q) => (q === '' ? null : q)),
    map: z.string().nullable().default(null).transform((m) => (m === '' ? null : m)),
  })
  // 되묻는 글이 있을 때만 비워 둘 수 있다. 빈 채로는 확정도 받지 않는다 (store.ts 목표확정)
  .refine((r) => r.question !== null || (r.how !== '' && r.watch !== ''), '탐색 방법과 볼 것이 비었습니다');
export type 검토결과 = z.infer<typeof 검토모양>;

function 맵이유(m: 맵재료): string {
  if (m.lastChecked === null) return '맵 점검 기록이 없습니다';
  return m.unwalked === null || m.unwalked === 0 ? `${m.lastChecked} 점검에서 갈 수 있는 칸을 모두 걸었습니다` : `${m.lastChecked} 점검에서 ${String(m.unwalked)}칸을 걷지 못했습니다`;
}

const 맵목표 = (m: 맵재료, why: string): 목표글 => ({
  angle: 'MAP',
  mapKey: m.key,
  title: `${m.name} 맵 점검`,
  how: '갈 수 있는 칸을 모두 걷고, 이상한 자리는 다시 가서 확인합니다',
  watch: '끼임 · 떨어짐 · 맵 밖 이동 · 닿지 못하는 칸과 물건',
  why: why === '' ? 맵이유(m) : why,
});

/** 화면에 보일 목록 하나. AI 가 추천한 순서를 지킨다. 플레이 목표가 하나도 안 남으면 제안 실패다 */
export function 후보다듬기(값: z.infer<typeof 후보모양>, 맵들: 맵재료[]): { goals: 목표글[] } | { error: string } {
  const 남은맵 = new Map(맵들.map((m) => [m.key, m]));
  const 제목들 = new Set<string>();
  const goals: 목표글[] = [];
  for (const g of 값.goals) {
    if ('map' in g) {
      const m = 남은맵.get(g.map);
      if (m !== undefined) goals.push(맵목표(m, g.why));
      남은맵.delete(g.map);
    } else if (!제목들.has(g.title) && 제목들.size < 플레이목표상한) {
      제목들.add(g.title);
      goals.push({ ...g, mapKey: null });
    }
  }
  if (제목들.size === 0) return { error: '플레이로 확인할 목표가 하나도 없습니다' };
  for (const m of 남은맵.values()) goals.push(맵목표(m, ''));
  return { goals };
}

/** 모양을 지난 결과를 그 일의 재료와 맞춰 본다. 재료는 가져갈 때 `input` 에 남긴 것이다 */
export function 탐색결과다듬기(kind: 'EXPLORE_GOALS' | 'EXPLORE_REVIEW', input: unknown, 값: unknown): { output: Record<string, unknown> } | { error: string } {
  const 맵들 = (input as { maps?: 맵재료[] } | null)?.maps;
  if (!Array.isArray(맵들)) return { error: '탐색 목표 재료를 만들기 전의 일입니다' };
  if (kind === 'EXPLORE_GOALS') {
    const r = 후보다듬기(값 as z.infer<typeof 후보모양>, 맵들);
    return 'error' in r ? r : { output: r };
  }
  const 검토 = 값 as 검토결과;
  if (검토.map !== null && !맵들.some((m) => m.key === 검토.map)) return { error: `맵 목록에 없는 맵입니다: ${검토.map.slice(0, 100)}` };
  return { output: 검토 };
}
