// 탐색적 테스트 세션의 지시문 넷. 탐색 · 마무리 · 재현 확인 · 비교 (도메인/탐색적테스트 §3.18 "실행: 세션과 PC"). 규칙의 정본은 tpx-author references/explore-test.md 다
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import type { 의심 } from './authoring-xt-record.js';

export interface 목표 { seq: number; angle: string; mapKey: string | null; title: string; how: string; watch: string; /** 그 맵의 마지막 점검이 남긴 칸(§7 `walked`). 맵 점검만 */ walked?: { buildNo: string | null; map: unknown } | null }
/** 이전 탐색의 결함 의심(§7 `known`). 이번 탐색의 앞 목표에서 적은 것도 같은 형태로 더한다 */
export interface 알려진것 { title: string; repro: string; verdict: string | null; issueKey: string | null }
export interface 자리 { 자료: string; 폴더: string }

const 지침 = '`.claude/skills/tpx-author/references/explore-test.md`';
/** 자료 폴더 안 이전 탐색의 기록. 재현 확인 세션에는 두지 않는다 */
export const 알려진파일 = 'xt-known.md';

const 재현말: Record<string, string> = { REPRODUCED: '재현됨', NOT_REPRODUCED: '재현 안 됨', NOT_CHECKED: '확인하지 못함', WAITING: '확인 전' };
const 판정말: Record<string, string> = { CONFIRMED: '결함 확정', NOT_DEFECT: '결함 아님', ASK: '기획 확인' };

export function 알려진글(알려진: readonly 알려진것[], 못해본: readonly { goal: string; text: string; why: string }[]): string {
  return [
    '# 이전 탐색의 기록',
    '',
    '## 결함 의심',
    ...(알려진.length === 0 ? ['없다.'] : 알려진.map((x) => `- ${x.title} · ${재현말[x.repro] ?? x.repro}${x.verdict === null ? '' : ` · ${판정말[x.verdict] ?? x.verdict}`}${x.issueKey === null ? '' : ` · 이슈 ${x.issueKey}`}`)),
    '',
    '## 못 해 본 것',
    ...(못해본.length === 0 ? ['없다.'] : 못해본.map((x) => `- ${x.goal}: ${x.text} (${x.why})`)),
    '',
  ].join('\n');
}

const 자료줄 = (o: 자리): string => `조작 도우미는 tests/${o.폴더}/helpers/ 에 있다. 게임 지도는 ${join(o.자료, 게임자리.지도)}, 애플리케이션 가이드는 ${join(o.자료, 'guide', 'guide.md')} 다(없으면 없는 대로 한다).`;

// AI 에게 남은 시간을 알려 주지 않는다. 알려 주면 일찍 종료한다 (§3.18 결정 5)
export function 탐색글(서비스: string, g: 목표, o: 자리): string {
  return [
    `\`[단계] 탐색\` 을 말하고 시작한다. ${서비스} 게임을 Windows PC 에서 플레이하며 아래 목표 하나로 결함을 찾는다. 먼저 ${지침} 를 읽고 1 ~ 6 을 따른다.`,
    '',
    `목표: ${g.title}`,
    `탐색 방법: ${g.how}`,
    `볼 것: ${g.watch}`,
    ...(g.mapKey === null ? [] : [`맵: 게임 지도의 ${g.mapKey}. 이 목표는 맵 점검이다. 지침의 8 을 먼저 읽고 그 순서대로 한다. 맵 키는 "${g.mapKey}" 그대로 쓴다.`]),
    '',
    자료줄(o),
    `이전 탐색의 결함 의심과 못 해 본 것은 ${join(o.자료, 알려진파일)} 에 있다. 시작하기 전에 읽는다.`,
    '기록은 `npx tsx scripts/authoring-xt.ts` 로만 남긴다. PC 는 `npx control-cli hold --pc --minutes 30` 으로 할당하고 반납하지 않는다.',
  ].join('\n');
}

export const 마무리글 = (): string =>
  [
    '탐색이 종료되었고 PC 는 반납했다. 더 플레이할 수 없다.',
    '이 목표에서 못 해 본 것을 `npx tsx scripts/authoring-xt.ts 못해본것` 으로, 기획을 물어야 정할 수 있는 것을 `npx tsx scripts/authoring-xt.ts 질문` 으로 적는다. 이미 적은 것은 다시 적지 않는다. 없으면 적지 않는다.',
    '다 적었으면 "마무리 완료" 한 줄만 쓰고 끝낸다.',
  ].join('\n');

/** 번호 · 재현 절차 · 볼 것만 준다. 제목 · 기대 결과 · 실제 결과를 보이면 AI 가 본 것을 거기에 맞춘다 */
export function 확인글(서비스: string, 의심들: readonly Pick<의심, 'seq' | 'steps' | 'look'>[], o: 자리): string {
  return [
    `\`[단계] 재현 확인\` 을 말하고 시작한다. ${서비스} 게임을 Windows PC 에서 켜고 아래 재현 절차를 번호마다 두 번씩 해 보고 본 것을 적는다. 먼저 ${지침} 를 읽고 1 · 2 · 7 을 따른다.`,
    ...의심들.flatMap((x) => ['', `${String(x.seq)}번`, '재현 절차:', ...x.steps.map((s, i) => `  ${String(i + 1)}. ${s}`), `볼 것: ${x.look}`]),
    '',
    자료줄(o),
    '본 것은 `npx tsx scripts/authoring-xt.ts 확인` 으로만 적는다. PC 는 `npx control-cli hold --pc --minutes 30` 으로 할당하고 반납하지 않는다.',
  ].join('\n');
}

export function 비교글(의심들: readonly { seq: number; actual: string; 본것: readonly string[] }[]): string {
  return [
    'PC 는 반납했다. 더 플레이할 수 없다. 이제 탐색 때 적은 실제 결과를 보여 준다. 네가 본 것과 비교해, 해 본 것마다 같은 현상이면 same 을 true, 아니면 false 로 답한다.',
    ...의심들.flatMap((x) => ['', `${String(x.seq)}번. 탐색 때의 실제 결과: ${x.actual}`, ...x.본것.map((s, i) => `  네가 본 것 ${String(i + 1)}번째(n=${String(i + 1)}): ${s}`)]),
    '',
    '`npx tsx scripts/authoring-xt.ts 비교 \'{"seq":번호,"n":몇 번째,"same":true}\'` 를 해 본 것마다 한 번씩 부른다. 이미 적은 것을 수정하지 않는다. 다 답했으면 "비교 완료" 한 줄만 쓰고 끝낸다.',
  ].join('\n');
}
