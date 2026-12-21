// 게임 실패 항목의 자료 — 실패한 절차 · 오류 원문 · game-tree.txt · game-errors.txt 를 가려서 작성 에이전트 통로에 준다 (도메인/게임 §3.10 「실패 자동 수정」 3)

import { GAME_ERRORS_FILE } from '@platform/kit';
import { GAME_TREE_FILE } from '@platform/kit/protocol';

import { 글가린다 } from '../execution/traceIngest.js';
import { 게임실패파일읽기 } from '../execution/farmEvidence.js';
import { type 정식실행Fail, 실패항목읽기 } from './failItem.js';

/** 파일 하나가 자식 자료 폴더에서 차지할 상한. 가린 뒤에 자르고, 오브젝트 목록은 자르기 전에 글이 있는 줄을 앞으로 모은다(글줄먼저) */
const 파일상한 = 20_000;

/**
 * 오브젝트 목록의 첫 줄(장면 · 화면 크기 · 개수)과 글이 있는 줄을 앞으로 모으고 나머지 줄은 원래 순서로 뒤에 붙인다.
 * 앞 20,000자만 넘기는데 Cats Go! 목록은 중앙값 약 15만 자이고 글이 있는 줄이 뒤에 있어 거의 가지 않았다(작성 하네스 개선 계획 2번).
 * 글 줄 판정은 scripts/authoring-screen-text.ts 게임화면글과 같다. 그 파일은 Playwright 쪽 kit 까지 불러와 서버에서 쓰지 않는다
 */
function 글줄먼저(목록: string): string {
  const [첫줄 = '', ...줄들] = 목록.split('\n');
  const 글줄인가 = (줄: string): boolean => {
    const m = /^\/.*? ("(?:[^"\\]|\\.)*")(?: 잠김)?$/.exec(줄);
    if (m === null) return false;
    // 가린 뒤라 따옴표 안이 JSON 글이 아닐 수 있다. 그런 줄은 글 줄로 보지 않고 제자리에 둔다
    try {
      return (JSON.parse(m[1]!) as string).replace(/<[^<>]*>/g, '').trim() !== '';
    } catch {
      return false;
    }
  };
  return [첫줄, ...줄들.filter(글줄인가), ...줄들.filter((줄) => !글줄인가(줄))].join('\n');
}

export interface 게임실패 {
  /** 처음 통과하지 못한 절차 제목 */
  step: string | null;
  /** 그 절차의 오류 원문 — 없으면 항목 실패 이유 */
  error: string | null;
  /** game-tree.txt — 실패 순간 화면에 있던 오브젝트 목록. 파일이 없으면 null */
  tree: string | null;
  /** game-errors.txt — 케이스 동안 게임에서 난 오류 로그. 파일이 없으면 null */
  errors: string | null;
}

export async function 게임실패자료(
  서비스: number,
  runId: number,
  tcId: string,
): Promise<{ summary: string[]; game: 게임실패; fail: 정식실행Fail } | { error: 'NO_TRACE'; detail: string }> {
  // 세우는 쪽(gameFix.ts)은 시간 초과로 미실행(NA)이 된 케이스도 맡는다 — FAIL 항목이 있으면 그것을, 없으면 끝난 NA 항목을 읽는다(failItem.ts)
  const 읽음 = await 실패항목읽기(서비스, runId, tcId);
  if (읽음 === null) return { error: 'NO_TRACE', detail: '그 실행에 이 케이스의 실패 항목이 없다' };
  const { historyId, 단위, 비밀, 항목 } = 읽음;
  // 가린 뒤에 자른다 — 먼저 자르면 잘린 자리에 걸친 비밀값 조각이 가림 무늬에 안 걸린다
  // 프로시저 케이스는 그 케이스 구간이 닫힌 순간의 오브젝트 목록이 먼저다. 실행 단위 끝 목록은 뒤 케이스가 바꾼 화면이다
  const 읽기 = async (이름: typeof GAME_TREE_FILE | typeof GAME_ERRORS_FILE): Promise<string | null> => {
    const 글 = await 게임실패파일읽기(runId, 단위 ?? historyId, 이름, tcId);
    if (글 === null) return null;
    const 가림 = 글가린다(글, 비밀);
    return (이름 === GAME_TREE_FILE ? 글줄먼저(가림) : 가림).slice(0, 파일상한);
  };
  const 가린글 = (글: string | null | undefined): string | null => (글 == null ? null : 글가린다(글, 비밀));
  const 실패절차 = 항목?.steps.find((s) => s.status === 'FAIL') ?? null;
  const game: 게임실패 = {
    step: 가린글(실패절차?.title),
    error: 가린글(실패절차?.error?.message ?? 항목?.failure?.reason),
    tree: await 읽기(GAME_TREE_FILE),
    errors: await 읽기(GAME_ERRORS_FILE),
  };
  const summary = [
    ...(game.step === null ? [] : [`실패한 절차: ${game.step}`]),
    ...(game.error === null ? [] : [`오류: ${game.error}`]),
  ].map((줄) => 줄.slice(0, 500));
  return { summary, game, fail: 읽음.fail };
}
