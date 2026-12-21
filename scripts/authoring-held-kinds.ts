// 남은 보류를 애초에 안 나오게 하는 길로 가른다 — 빠른 검사가 막지 않고 경고만 한다 (SPEC 도메인/작성 §3.6 「★ 보류 케이스」 「애초에 안 나오게」)

export type 보류갈래 = '판정 불가' | '값 다름' | '결함으로 보임' | '그 밖';

/**
 * 디바이스에서 한 번도 실행하지 못해 넘긴 케이스의 held 머리 — `보류 — 실행 못 함(<이유>)`. 남은 Fail 보류가 아니라서 반영을 막는다(2026-12-18 사용자 결정 · 작성-케이스.md).
 * 받아들임 기준의 디바이스 실행 0건 판정은 이 held 를 안 돈 쪽에 남긴다 — held 만 달아 0건 거절을 피하지 못하게 (authoring-device-runs)
 */
export const 실행못함머리 = '보류 — 실행 못 함(';

const 갈래차례: readonly 보류갈래[] = ['판정 불가', '값 다름', '결함으로 보임', '그 밖'];

const 길: Record<보류갈래, string> = {
  '판정 불가': '기준은 표준 기획서 「확인 필요」 항목으로 묻고 케이스는 기준 없이 되는 형태로 쓴다(tpx-cases 5-writing.md 「기준 없는 말」)',
  '값 다름': '보류하지 않고 Fail 인 채로 두고 결과 요약 「기획서와 다름」 줄에 싣는다(tpx-cases 6-gates.md 종료 조건 1)',
  '결함으로 보임': '보류하지 않고 정상이라면 어때야 하나를 기대 결과로 써서 Fail 인 채 두고 기획서와 다름으로 표시한다. 그 요구사항의 확인 필요 이유는 "결함으로 보임: <본 동작>" 으로 시작한다(tpx-cases 2-requirements.md "깨지면 무엇을 겪나")',
  '그 밖': '데이터는 API 로 찾거나 만들고 미리 아는 한계는 요구째 제외 「환경 한계」로 뺀다(tpx-cases 5-writing.md 「보류 · 모킹 필요로 빼기 전에」)',
};

/**
 * 사유 머리로 가른다. 데이터 없음과 환경 한계는 사유가 자유 문장이라 「그 밖」 하나로 센다.
 * 서버 오류 · 끊김 · 실행 못 함(환경 탓)과 자료 어긋남 · 데이터끼리 비교(사람이 고른다 — tpx-cases 2-requirements.md 「깨지면 무엇을 겪나」)는 보류가 맞아 null.
 * 버그로 보임(결함으로 보임으로 쓴 것도)은 2026-12-20 부터 보류하지 않는다(사용자 · 점검 D8). 그 전 작성이 단 보류가 남아 있으면 다시 쓰라고 알린다
 */
export function 보류갈래(사유: string): 보류갈래 | null {
  // 실행 명령이 수정하지 않기로 한 보류는 `보류 — 남은 Fail(<오류 줄>)` 이다(옛 사유 `3번 Fail(` · `최종 확인 2번째 Fail(` 도). 괄호 안 오류 줄로 가른다(작성-프로시저.md "실행은 3차까지다" · ARL D10)
  const s = 사유.trim().replace(/^보류 — (?:남은|(?:최종 확인 )?\d+번째?) Fail\((.*)\)$/s, '보류 — $1');
  if (/^판정 불가\s*[—(]\s*(?:버그로|결함으로) 보임/.test(s)) return '결함으로 보임';
  if (/^판정 불가\s*[—(]\s*(자료 어긋남|데이터끼리 비교)/.test(s) || /^보류 — (서버 오류|끊김)/.test(s) || s.startsWith(실행못함머리)) return null;
  if (s.startsWith('판정 불가')) return '판정 불가';
  // kit 이 판정이 틀린 케이스를 「검증 실패: <문장>」으로 던진다 — 같은 이유 3회 Fail 을 보류로 단 것이다. 에러 첫 줄을 그대로 옮기면 「Error: 」가 붙는다
  if (/^보류 — (Error: )?검증 실패/.test(s)) return '값 다름';
  return '그 밖';
}

/** 케이스마다 읽은 `held` 를 종류마다 한 줄로. `볼` 이 있으면 그 tcId 만. 글자가 아닌 held 는 읽은 쪽이 빼 둔다(K13 이 맡는다) */
export function 보류경고(케이스들: readonly { tcId: string; held?: string }[], 볼?: ReadonlySet<string>): string[] {
  const 모음 = new Map<보류갈래, string[]>();
  for (const { tcId, held } of 케이스들) {
    if (held === undefined || (볼 !== undefined && !볼.has(tcId))) continue;
    const 갈래 = 보류갈래(held);
    if (갈래 !== null) 모음.set(갈래, [...(모음.get(갈래) ?? []), tcId]);
  }
  return 갈래차례.flatMap((k) => {
    const t = 모음.get(k);
    return t === undefined ? [] : [`${k} ${String(t.length)}건 — ${길[k]}: ${t.join(' · ')}`];
  });
}
