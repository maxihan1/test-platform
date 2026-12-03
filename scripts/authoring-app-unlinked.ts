// 탐색을 이미 지난 앱 이어서 작성이 기획서 맞대기 표에 안 옮긴 확인 줄을 다시 보는 몫 — 케이스 작성 세션 프롬프트에 케이스보다 먼저 옮기라고 싣는다
// 게임의 화면만못옮김(authoring-learn-prd)과 같은 쓰임이다. 체크포인트를 안 다시 돌아 규칙이 바뀐 뒤 늘어난 줄이 안 잡히던 것을 막는다

import { join } from 'node:path';

import { 맞대기재료읽기, 빠진줄들, 앱맞대기자리 } from './authoring-app-compare.js';

/** 표에도 PRD 에도 안 이은 확인 줄 — 없거나 표를 못 읽으면 빈 목록(체크포인트가 이미 지난 작성이라 못 읽는 것으로 막지 않는다) */
export function 앱더볼것(자료: string, 접두사: string): string[] {
  const r = 맞대기재료읽기(자료, 접두사);
  if (typeof r === 'string') return [];
  const 빠짐 = 빠진줄들(r);
  return 빠짐.length === 0 ? [] : [`확인 줄 ${빠짐.length}개를 기획서 맞대기 표에 안 이었다 — ${빠짐.slice(0, 10).map((x) => x.key).join(' · ')}${빠짐.length > 10 ? ` 외 ${빠짐.length - 10}개` : ''}`];
}

/** 앱 탐색을 지난 세션 프롬프트의 맨 앞 줄 — 빠진 줄을 표에 먼저 옮기고 늘어난 요구사항의 설계 · 케이스를 더 쓴다 */
export function 앱빠진줄절(자료폴더: string, 접두사: string, 빠진: readonly string[]): string[] {
  return [
    `- 그보다 먼저 아래를 수정해라. 앱에서 배운 확인 줄이 탐색 뒤에 늘었거나 규칙이 바뀌어 기획서 맞대기 표에 안 옮긴 줄이 생겼다. \`npx tsx scripts/authoring-app-compare.ts ${자료폴더} ${접두사}\` 가 0 으로 끝날 때까지 \`${join(자료폴더, 앱맞대기자리.표)}\` 에 적고(tpx-author references/app.md §6 의 6), 늘어난 요구사항의 설계 · 케이스를 더 쓴다.`,
    ...빠진.map((x) => `  - ${x}`),
  ];
}
