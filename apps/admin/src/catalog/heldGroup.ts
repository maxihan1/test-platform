// 입력이 필요한 케이스(held)를 사유 헤더로 할 일에 따라 나눈다. 반영 막기 · [남은 Fail 수정] · 작성 상세 화면 · 보류 시트가 같은 판정을 쓴다 (도메인/작성-케이스.md "화면은 할 일에 따라 묶는다")
// 화면(브라우저)도 읽는다. typescript 를 읽는 rules.ts 에 두면 화면 묶음에 컴파일러가 딸려 와서 여기로 떼어 냈다

/**
 * 작성이 3차 · 최종 확인 뒤에도 Fail 이라 수정하지 않고 넘긴 보류 — 반영을 막지 않는다. 정식 실행은 건너뛰고 [남은 Fail 수정]이 다룬다 (2026-12-09 사용자 E2 · 도메인/작성-케이스.md "보류가 main 에 들어가지 않게").
 * 옛 사유 `3번 Fail(` · `최종 확인 2번째 Fail(` 도 같은 뜻이다. 값이 필요한 보류(판정 불가 · 그 밖의 보류)는 지금처럼 막는다.
 * `보류 — 준비 불가: <전제 칸>` 도 막지 않는다. 전제 칸 상태를 만들 수단(API · 관리 키 · 앱 설정)이 없어 작성이 해결할 길이 없다 (2026-12-09 사용자 · 작성-프로시저.md "프로시저 짜기" 17)
 */
// 준비 불가는 종류(앱에 없음 · 환경 한계)를 붙인다. 종류 없는 옛 형태도 앞 작성 케이스에 남아 같이 받는다 (작성-케이스 "★ 준비 경로 요청")
export const 남은Fail보류인가 = (held: string): boolean => /^보류 — (?:(?:남은|\d+번|최종 확인 \d+번째) Fail\(|준비 불가(?:\((?:앱에 없음|환경 한계)\))?: )/.test(held.trim());

/**
 * 사람이 할 일로 나눈 묶음. BUG 결함으로 보임 · EXPECT 기대 결과를 정할 것 · PREP 준비가 필요 · RERUN 다시 실행 · NOAUTO 자동으로 확인할 수 없음 · AI 가 이어서 확인.
 * 칩 둘(기대 결과 없음 · 테스트 데이터 없음)은 `kind` 로만 갈라 485건 중 373건이 사실과 달랐다(2026-12-17 점검 D4)
 */
export type 보류묶음 = 'BUG' | 'EXPECT' | 'PREP' | 'RERUN' | 'NOAUTO' | 'AI';

/** 그리는 차례. 반영을 막는 묶음이 먼저다 */
export const 묶음차례: readonly 보류묶음[] = ['BUG', 'EXPECT', 'PREP', 'RERUN', 'NOAUTO', 'AI'];

/** 보류 시트의 구분 칸. 화면은 같은 글을 영어 표 키로 따로 적는다(web 테스트가 둘을 맞춘다) */
export const 묶음이름: Record<보류묶음, string> = {
  BUG: '결함으로 보이는 케이스',
  EXPECT: '기대 결과를 정할 케이스',
  PREP: '준비가 필요한 케이스',
  RERUN: '다시 실행할 케이스',
  NOAUTO: '자동으로 확인할 수 없는 케이스',
  AI: 'AI 가 이어서 확인할 케이스',
};

export function 보류묶음(held: string): 보류묶음 {
  const s = held.trim();
  if (/^판정 불가\s*[—(]\s*버그로 보임/.test(s)) return 'BUG';
  if (s.startsWith('판정 불가')) return 'EXPECT';
  if (남은Fail보류인가(s)) return s.startsWith('보류 — 준비 불가') ? 'NOAUTO' : 'AI';
  // 실행 명령이 정한 보류다(scripts/authoring-held-evidence.ts 실행명령보류)
  if (/^보류 — (?:실행 못 함\(|서버 오류|끊김)/.test(s)) return 'RERUN';
  return 'PREP';
}

/** 반영을 막는 묶음 — 서버 heldOpen 이 세는 것(남은 Fail 보류가 아닌 것)과 같다 */
export const 막는묶음인가 = (k: 보류묶음): boolean => k !== 'NOAUTO' && k !== 'AI';

/** 같은 원인끼리 모으는 키 — 헤더를 뗀 사유의 첫 마디. 옛 자유 문장은 첫 마디가 제각각이라 거의 한 건씩 남는다 */
export function 보류원인(held: string): string {
  const 본문 = held
    .trim()
    .replace(/^[^—]*—\s*/u, '')
    // 보류 등록 명령이 사유 뒤에 붙이는 근거 괄호(authoring-held-evidence.ts 출처글). 옛 사유는 띄어 쓰지 않고 붙였다
    .replace(/\s*\((?:찾아본 것|해 본 것|네 가지 확인): .*\)$/su, '')
    // 남은 Fail 은 괄호 안 오류 줄이, 준비 불가는 전제 칸이 원인이다. 이름표만 남기면 묶음 전체가 한 원인이 된다
    .replace(/^(?:남은|\d+번|최종 확인 \d+번째) Fail\((.*)\)$/su, '$1')
    .replace(/^준비 불가(?:\([^)]*\))?: /u, '');
  return (본문.split(/ — |: |\. | \(/u)[0] ?? 본문).trim();
}
