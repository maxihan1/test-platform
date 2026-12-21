// docs/WORDS.md §1 표를 읽어 「쓰지 않는 말」 무늬를 돌려준다 — 화면 단어 검사와 서버 글 검사가 같이 쓴다
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const 정본 = join(dirname(fileURLToPath(import.meta.url)), '../../../docs/WORDS.md');

// API 가 주는 값이라 바꾸지 않는다(CLAUDE.md §3). 화면에는 「회귀 실패」 · 「기존 실패」로 옮겨 나간다(RunFailDevice.tsx)
// 「러너」는 runState.ts 가 서버 글 속 그 단어를 찾아 「테스트 실행기」로 바꾸는 데만 쓴다 — 화면에 그대로 나가지 않는다
// 「실패 {건수}」는 기록(trace) 탭의 요청 · 조작 실패 수다 — 케이스 판정값이 아니라 Fail 로 안 바꾼다(ItemTrace.tsx · WORDS 「테스트 판정이 아닌 일의 성패」)
// 「선행 케이스 {케이스} 실패」는 Blocked 의 사유 문장이다 — 판정 이름표가 아니고 WORDS 「판정과 테스트 프로시저 화면에서 쓰는 말」이 그 글자로 정했다
// 화면 단어 검사(words.test.ts)와 쓰기 직전 훅(.claude/scripts/words-guard.mjs)이 같이 쓴다
// fun QA 화면의 "요구 전력 (Required Power)"은 요구사항 뜻의 "요구"가 아니라 WORDS "fun QA 화면 · 리포트에서 쓰는 말"(2026-12-08 사용자)이 정한 용어다
export const 화면예외 = new Set([
  '새로깨짐',
  '계속깨짐',
  '고쳐짐',
  '러너',
  '실패 {건수}',
  '선행 케이스 {케이스} 실패',
  '실패한 맵 중 가장 작은 요구 전력 (Required Power)',
  '인원별 최선 작전으로 클리어하는 데 필요한 요구 전력(Required Power, 설치물 발사 속도가 지금의 몇 배여야 하는지)입니다. 1× 선 아래면 현재 전력으로 클리어합니다. 배경 띠는 게임이 표시한 난이도입니다',
  '인원별 최선 작전으로 클리어하는 데 필요한 요구 전력(Required Power, 캐릭터 공격 · 스킬 · 아이템 재사용 속도가 지금의 몇 배여야 하는지)입니다. 1× 선 아래면 현재 전력으로 클리어합니다. 배경 띠는 게임이 표시한 난이도입니다',
  '기획 난이도가 더 쉬운데 요구 전력이 1.2배를 넘게 더 높은 맵 쌍입니다',
]);

export interface 낱말줄 {
  쓰는말: string;
  무늬: RegExp;
}

/** §1 표(또는 `절제목` 으로 시작하는 절)에서 백틱 무늬가 있는 줄만 읽는다. 칸 안의 `\|` 는 정규식의 `|` 다 */
export function 낱말표(글: string, 절제목 = '1. 화면 단어'): 낱말줄[] {
  const 절 = 글.split(/^## /mu).find((s) => s.startsWith(절제목)) ?? '';
  return 절.split('\n').flatMap((줄) => {
    if (!줄.startsWith('|')) return [];
    const 칸 = 줄.split(/(?<!\\)\|/u).slice(1, -1).map((c) => c.trim().replaceAll('\\|', '|'));
    const 무늬 = /^`(.+)`$/u.exec(칸[3] ?? '');
    return 무늬 ? [{ 쓰는말: 칸[1], 무늬: new RegExp(무늬[1], 'u') }] : [];
  });
}
