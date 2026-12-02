// 실행 묶음의 상태 하나를 화면 두 곳이 같은 규칙으로 읽는다 (SPEC §8.3 · §8.7)
// 자동 갱신을 멈출지도, 멈춤 버튼을 보일지도 전부 이 값으로 정한다 — 화면이 따로 상태를 들지 않는다

import { UNREAD } from '@platform/kit/protocol';

import { t, type 언어 } from './i18n.js';
import { 읽음들, 읽음으로적는다 } from './noticeRead.js';
import type { 판정 } from './role.js';

/**
 * 아직 도는 중인가. 2초 자동 갱신을 이 값으로 멈춘다.
 *
 * 「FINISHED 가 아니면 도는 중」으로 적으면 ABORTED 에서 영원히 안 멈춘다.
 * 모르는 상태도 도는 중으로 보지 않는다 — 틀리는 방향을 「그만 묻는다」 쪽으로 둔다.
 *
 * **정본은 SPEC §7 이다.** 서버도 같은 값으로 증적 만들기를 막는데
 * (`reporting/routes.ts`), 번들이 달라 이 함수를 가져다 쓸 수 없어 판정이 두 곳에 있다.
 * 판정 값이 하나뿐이라 공유 자리를 만들지 않았다 — 상태값이 셋 이상으로 늘면 그때 다시 본다.
 */
export function 도는중(status: string): boolean {
  return status === 'RUNNING';
}

/** 모르는 상태는 그 글자를 그대로 보여준다. 지어내면 무엇이 일어났는지 숨긴다 */
export function 상태라벨(status: string, 언어: 언어): string {
  if (status === 'RUNNING') return t('진행 중', 언어);
  if (status === 'FINISHED') return t('완료', 언어);
  // 사람이 끊어서 끝난 것과 끝까지 돌아서 끝난 것은 증적에서 구분돼야 한다 (SPEC §3.2)
  if (status === 'ABORTED') return t('중단', 언어);
  // 데이터 준비가 안 돼 아무것도 안 돌았다 — 판정이 없는 실행이다 (도메인/실행 §3.2 「실행 전 준비」)
  if (status === 준비실패) return t('준비 실패', 언어);
  return status;
}

/**
 * 멈춤 버튼을 보일지 (SPEC §8.3 · §3.5).
 *
 * **버튼을 보일지도 자동 갱신을 멈출지도 같은 값(`status`)으로 정한다.**
 * 화면이 따로 상태를 들지 않는다.
 * 보기만 등급에게는 흐리게가 아니라 **아예 없다** (§8).
 */
export function 멈출수있나(status: string, 할수: 판정): boolean {
  return 도는중(status) && 할수('멈춤');
}

/** 서버가 준비 실패 실행과 그 항목을 이 값으로 닫는다 (`execution/prep.ts` 의 `준비실패로닫는다`) */
export const 준비실패 = 'PREP_FAILED';

/** 서버가 사람의 중단을 이 값으로 저장한다 (`store.ts` 의 `CLOSE_UNFINISHED`) */
const 사람이멈춤 = 'ABORTED';
/** 러너가 케이스 제한 시간에 끊은 항목을 이 값으로 돌려준다 (`runner/src/response.ts` 의 `파일결과` · `케이스응답`) */
export const 시간초과 = 'TIMEOUT';

/**
 * 돌지 못한 항목 옆에 적을 사유 (SPEC §8.3).
 *
 * **사유 없이 미실행으로 두면 러너 고장과 구분되지 않는다.**
 * 서버는 대부분 이미 한국어를 넣어 준다 (`러너에 닿지 못했습니다`) —
 * 화면이 바꾸는 것은 러너가 영문 값으로 주는 `ABORTED` · `TIMEOUT` 둘이다.
 * `TIMEOUT` 을 아래 갈래에 맡기면 시간이 모자랐던 케이스가 러너 장애로 보인다.
 *
 * **원문 오류(스택·주소·포트)는 목록에 쓰지 않는다.** 이 도구의 전제는 「코드를 몰라도 쓴다」다.
 * 못 알아볼 값이 오면 러너에 닿지 못한 것으로 적고 원문은 상세의 접힌 자리에 남긴다.
 */
export function 미실행사유(error: { message: string } | null, 언어: 언어): string | null {
  if (error === null) return null;
  // Playwright 는 글에 색 코드를 섞는다. 2026-11-06 WEB-F9-14 전 기록은 러너가 안 걷고 저장했다 — 걷지 않으면 「테스트 실행기에 닿지 못했습니다」로 보였다(점검표 B3)
  const 글 = error.message.replace(/\u001b\[[0-9;]*m/g, '');
  // 앞 케이스에 막힌 줄의 사유는 막은 케이스 번호로 적는다(proc.tsx `use막힘사유글`) — 여기서 「테스트 실행기에 닿지 못했습니다」로 읽히면 안 된다
  if (글 === 'BLOCKED') return null;
  // 값을 못 읽어 확인을 못 한 줄 — 결함도 러너 고장도 아니다
  if (글 === UNREAD) return t('못 읽음', 언어);
  if (글 === 사람이멈춤) return t('사용자가 중단', 언어);
  if (글 === 준비실패) return t('테스트 데이터 준비 실패', 언어);
  // Playwright 테스트 제한 시간 초과도 사람에게는 같은 말이다. 러너의 TIMEOUT(러너가 끊음)과 값은 다르게 둔다 — trace 사유가 그 값으로 갈린다
  if (글 === 시간초과 || /^Test timeout of \d+ms exceeded/.test(글)) return t('제한 시간 초과', 언어);
  // 한국어 문장이면 서버가 사람이 읽으라고 넣은 것이다. 영문·기호로 시작하면 원문 오류다.
  // 영문 낱말 한두 개 뒤에 한글이 오는 것(「Device VISION 에 …」 · 「Windows PC 를 …」 · 「MTA-TP-012에 …」)도 서버가 쓴 문장이다 — 막으면 「빈 디바이스가 없다」가 실행기 장애로 보인다.
  // 제품 이름만 적어 두고 받았더니 「Windows PC 를 잡지 않은 항목입니다」가 실행기 장애로 덮였다(2026-11-25 WEB-F10-07)
  // 서버가 준 문장은 그대로 낸다 — 화면이 지어낸 글자가 아니라 옮길 표에 없다
  // 서버가 이미 저장해 둔 글에는 옛 낱말(러너)이 남아 있다 — 화면 낱말 표(공통/5-화면공통 §8)대로 보인다
  return /^(?:[A-Za-z][\w-]* ?){0,2}[가-힣]/.test(글) ? t(글.replaceAll('러너', '테스트 실행기'), 언어) : t('테스트 실행기에 닿지 못했습니다', 언어);
}

/**
 * 실행이 끝났다고 이미 알린 것들 — 알림의 「읽음」과 같은 자리다 (`noticeRead.ts`).
 *
 * **한 번 닫은 알림은 그 실행에 대해 다시 뜨지 않는다. 새로고침해도 마찬가지다** (SPEC §8.9).
 * 완료 모달과 §8 알림 줄이 **같은 자리를 본다** — 그 실행 화면에 있던 사람은
 * 모달로 이미 알았으므로 다른 화면으로 옮겼을 때 줄이 또 뜨면 두 번 알리는 것이다.
 */
export function 알림본적있나(runId: number): boolean {
  return 읽음들().has(`run:${String(runId)}`);
}

export function 본것으로적는다(runId: number): void {
  읽음으로적는다([`run:${String(runId)}`]);
}

/**
 * 「끝났습니다」를 알릴 때인가 (SPEC §8.9).
 *
 * **도는 중이던 것이 끝났을 때만이다.** 처음부터 끝나 있던 실행을 열었다면
 * 그것은 새 소식이 아니라 기록이다 — 알리면 매번 뜬다.
 * 사람이 멈춘 것(`ABORTED`)도 끝난 것으로 친다.
 */
export function 끝났다고알릴까(그것: { 전: string; 후: string; runId: number }): boolean {
  if (!도는중(그것.전)) return false;
  if (도는중(그것.후)) return false;
  return !알림본적있나(그것.runId);
}

/**
 * 실행자로 적을 이름 (SPEC §3.5 · §8.7).
 *
 * **박제된 이름을 쓴다.** 로그인 아이디가 아니다 — 계정 이름이 바뀌거나 계정이 지워져도
 * 과거 증적은 흔들리지 않아야 한다.
 *
 * 인증 이전 실행에는 확인된 실행자가 없다. 이름 칸이 비어 있는 것이 그 표시다.
 * **값을 지어내 채우지 않는다** — 모르는 것은 모른다고 적는 것이 기록이다.
 *
 * 정기 실행은 따로 가르지 않는다. `sched/make.ts` 가 이름을 `스케줄러` 로 박아 넣는다.
 * 빌드 실행은 서버가 CI 토큰을 만든 사람 이름을 그대로 박는다 — 그 사람이 누른 것으로 읽히지 않게 「빌드」를 붙인다 (도메인/실행 §3.11)
 */
export function 실행자이름(run: { triggeredBy: string; triggeredByName: string | null; origin?: string }, 언어: 언어): string {
  const 이름 = run.triggeredByName;
  if (이름 === null || 이름 === '') return t('실행자 미상 (인증 도입 이전)', 언어);
  return run.origin === 'BUILD' ? t('빌드 · {이름}', 언어, { 이름 }) : 이름;
}

/**
 * 한 칸(디바이스 하나의 회차들)에 적을 사유 (SPEC §8.3).
 *
 * **미실행 항목만 본다.** 러너는 `FAIL` 이 예외로 끝났을 때도 `error` 를 채우는데
 * (`packages/kit` 의 리포터), 그것을 `미실행사유()` 에 넘기면 영문 예외 메시지가
 * 「러너에 닿지 못했습니다」로 바뀐다 — **그냥 실패한 테스트가 러너 장애로 보인다.**
 * §8.3 이 둘을 구분하라고 한 자리를 오히려 뒤섞는 셈이다.
 */
export function 칸사유(칸: { status: string; error: { message: string } | null }[], 언어: 언어): string | null {
  return 칸.filter((i) => i.status === 'NA').map((i) => 미실행사유(i.error, 언어)).find((r) => r !== null) ?? null;
}
