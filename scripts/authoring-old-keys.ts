// AI 가 옛 칸 이름으로 적은 자료 파일 · 표 줄 · 배운 줄도 새 칸 이름으로 읽게 바꿔 준다
// 2026-12-22 칸 이름 `까닭` · `갈래` 를 `이유` · `종류` 로 변경했다. 이어서 작성은 작업 폴더를 7일 넘겨받고(authoring-keeping.ts) 설계 거절 표는 main 에 옛 헤더로 남아 있다

const 옛칸 = [['까닭', '이유'], ['갈래', '종류']] as const;

/** 새 이름 칸이 없고 옛 이름 칸만 있으면 새 이름으로 옮긴 사본. 둘 다 있으면 새 이름을 쓴다 */
export function 옛칸읽기<T extends Record<string, unknown>>(x: T): T {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return x;
  let 바뀜: Record<string, unknown> | null = null;
  for (const [옛, 새] of 옛칸) {
    if (!(옛 in x)) continue;
    바뀜 ??= { ...x };
    if (바뀜[새] === undefined) 바뀜[새] = 바뀜[옛];
    delete 바뀜[옛];
  }
  return (바뀜 ?? x) as T;
}
