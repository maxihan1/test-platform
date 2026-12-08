// 자식 프로세스가 뱉은 결과 줄을 읽는다. 러너는 exit code가 아니라 이 줄로 판정한다 (SPEC §5.2)

import { stripVTControlCharacters } from 'node:util';

import { CASE_MARKER, RESULT_MARKER, type CaseResult, type ExecuteResponse } from '@platform/kit';

export type RunnerResult = Pick<CaseResult, 'status' | 'durationMs' | 'steps' | 'error' | 'elementChecks' | 'apiCalls'> & Pick<ExecuteResponse, 'device' | 'device2' | 'gameLaunched'>;

export function parseResult(stdout: string): RunnerResult | null {
  const lines = stdout.split('\n').filter((l) => l.startsWith(RESULT_MARKER));
  // 케이스 1건 = 프로세스 1개라 결과 줄도 하나다. 여러 개면 마지막이 그 케이스의 끝이다
  const last = lines.at(-1);
  if (last === undefined) return null;

  let 결과: RunnerResult;
  try {
    결과 = JSON.parse(last.slice(RESULT_MARKER.length)) as RunnerResult;
  } catch (err) {
    // 리포터가 뱉은 줄을 러너가 못 읽는 상황이다. 케이스 실패가 아니라 러너 고장이다
    throw new Error(`${RESULT_MARKER} 줄을 읽지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
  return 결과.error === undefined ? 결과 : { ...결과, error: 오류를다듬는다(결과.error) };
}

/**
 * Playwright 는 오류 글에 색 코드를 섞는다 — 화면이 「\u001b[31mTest timeout…」을 문장으로 못 읽어 「테스트 실행기에 닿지 못했습니다」로 보였다
 * (2026-11-06 WEB-F9-14 · 점검표 B3 · 도메인/러너 §5.2). 글은 바꾸지 않는다 — 'TIMEOUT' 은 러너가 자식을 끊었다는 뜻이라
 * trace 사유 · 실패 유형이 그 값으로 갈린다. 「제한 시간 초과」로 읽는 일은 화면(web/runState.ts)이 한다
 */
function 오류를다듬는다(error: NonNullable<RunnerResult['error']>): NonNullable<RunnerResult['error']> {
  return { message: stripVTControlCharacters(error.message), ...(error.stack !== undefined && { stack: stripVTControlCharacters(error.stack) }) };
}

/**
 * 프로시저가 케이스가 끝나는 대로 흘린 판정 줄 — 나온 차례대로. 같은 케이스가 두 번 올 수 있다(끝 정리 절차를 더한 줄).
 * 못 읽는 줄은 버린다 — 끊긴 프로세스의 잘린 마지막 줄이다. 그 케이스는 줄이 없는 케이스로 채워진다 (도메인/러너 §5.2 「프로시저 실행」)
 */
export function parseCaseResults(stdout: string): CaseResult[] {
  return stdout.split('\n').flatMap((줄): CaseResult[] => {
    if (!줄.startsWith(CASE_MARKER)) return [];
    try {
      const 판정 = JSON.parse(줄.slice(CASE_MARKER.length)) as CaseResult;
      return [판정.error === undefined ? 판정 : { ...판정, error: 오류를다듬는다(판정.error) }];
    } catch (err) {
      console.warn(`[runner] 케이스 판정 줄을 버린다: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  });
}

// 자식(케이스)이 남긴 kit 경고 줄 — 장면 · 영상을 못 건 까닭이 여기에만 있다. 같은 줄은 한 번만 (2026-11-05 WEB-F9-11)
export function kit경고(출력: string): string[] {
  return [...new Set(stripVTControlCharacters(출력).split('\n').map((줄) => 줄.trim()).filter((줄) => 줄.startsWith('[kit]')))];
}

// 실패 사유로 쓸 stderr — kit 경고는 뺀다. 결과 줄 없이 죽은 실행에서 장면 경고가 진짜 사유(stdout 꼬리)를 밀어내지 않게
export function kit경고뺌(출력: string): string {
  return 출력.split('\n').filter((줄) => !stripVTControlCharacters(줄).trim().startsWith('[kit]')).join('\n');
}
