// 도우미 안에서 Fail 이 누적 3번이면 그 케이스만 도우미 없이 직접 써서 한 번 더 실행하게 하는 판단 — 오류 위치 읽기와 안내 문구 (2026-12-13 사용자 · BRMO #16830)
// 집계는 authoring-proc-rerun 의 Fail집계가 하고, 여기는 stack 에서 도우미 파일을 찾는 것과 실행 명령이 찍는 말만 둔다

const 자리 = /(?:\(|@|\s)(?:file:\/\/)?(\/[^\s()]+?):\d+:\d+\)?$/;

/**
 * 오류가 난 자리가 케이스 폴더의 도우미(`tests/<폴더>/helpers/*.helper.ts`)면 `tests/` 부터의 경로. 아니면 undefined.
 * 오류 위치는 라이브러리(node_modules · kit)를 뺀 첫 프레임이다. kit 은 작업 폴더에서 packages/kit 으로 이어진 링크라 stack 에 그 실제 경로로 찍힌다.
 * 도우미가 부른 Page Object 에서 났으면 Page Object 자리라 도우미가 아니다
 */
export function 도우미자리(stack: unknown): string | undefined {
  if (typeof stack !== 'string') return undefined;
  for (const 줄 of stack.split('\n').slice(1)) {
    const m = 자리.exec(줄.trim());
    if (m === null || m[1]!.includes('/node_modules/') || m[1]!.includes('/packages/kit/')) continue;
    const t = /\/(tests\/[^/]+\/helpers\/[^/]+\.helper\.ts)$/.exec(m[1]!);
    return t?.[1];
  }
  return undefined;
}

/**
 * 서버 고장으로 보이는 오류 — 도우미를 빼고 다시 써도 같은 오류라 한 번 더 실행하지 않는다.
 * ponytail: 도우미가 직접 던진 글은 AI 가 쓴 문장이라 5xx 숫자 · 연결 오류 단어로만 가른다. 다른 말로 쓴 서버 오류는 놓친다
 */
export const 서버오류 = (오류: string): boolean => /(?:\bHTTP|\bstatus|응답|상태)\D{0,6}5\d\d\b|\b5\d\d (?:Internal|Bad Gateway|Service)|ECONNREFUSED|ECONNRESET|ETIMEDOUT|socket hang up/i.test(오류);

/** 실행 명령이 찍는 안내. 웹 · API 는 파일 하나가 케이스 하나라 tcId 가 없다 */
export function 도우미다시쓰기말(것들: readonly { 파일: string; tcId: string | null; 오류: string; 도우미?: string }[]): string | null {
  if (것들.length === 0) return null;
  return [
    `도우미 안에서 3번 Fail ${것들.length}건. 이 케이스만 도우미 호출을 빼고 같은 동작을 케이스 파일에 Page Object 로 직접 써서 같은 명령을 부르면 한 번 더 실행한다. 도우미 파일과 다른 케이스는 그대로 둔다. 그 한 번도 Fail 이면 제외한다. 게임에서 배운 플레이 함수(\`{ 이김 }\` 을 돌려주는 함수)를 부르는 케이스처럼 직접 쓰지 않을 케이스는 3번 Fail 제외와 같다. 수정하지 않으면 다시 실행하지 않으니 기획서와 다른 값이면 Fail 인 채 결과 요약 "기획서와 다름:" 줄에 싣고, 그 밖이면 held: '보류 — 남은 Fail(<오류 줄>)' 을 단다`,
    ...것들.map((m) => `- ${m.tcId === null ? m.파일 : `${m.파일} ${m.tcId}`} (${m.도우미 ?? '도우미'}): ${m.오류}`),
  ].join('\n');
}
