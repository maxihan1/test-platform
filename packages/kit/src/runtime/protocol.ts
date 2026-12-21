// 킷·리포터·러너가 결과를 주고받는 약속. 세 곳이 같은 문자열을 봐야 해서 한 자리에 모은다 (SPEC §5.2)

// 절차 결과 한 건을 리포터에 넘길 때 쓰는 첨부 이름
export const STEP_ATTACHMENT = 'platform-step';

// 앱 항목의 기기 정보(DeviceInfo)를 리포터에 넘길 때 쓰는 첨부 이름
export const DEVICE_ATTACHMENT = 'platform-device';
// 멀티 디바이스 케이스의 둘째 폰 기기 정보 첨부 — 결과 줄 device2 로 간다 (공통/3-공유계약 「멀티 디바이스 타입」)
export const DEVICE2_ATTACHMENT = 'platform-device2';
// keepGame 요청에서 kit 이 게임을 다시 띄웠다는 첨부(본문 "true"). 결과 줄 gameLaunched 로 간다 (공통/3-공유계약 "성능 테스트 타입")
export const GAME_LAUNCHED_ATTACHMENT = 'platform-game-launched';

// 러너가 stdout에서 결과 줄을 찾을 때 쓰는 표시자
export const RESULT_MARKER = '@@RESULT@@';

// 러너가 stdout에서 절차 시작 줄을 찾을 때 쓰는 표시자
export const PROGRESS_MARKER = '@@PROGRESS@@';

// 프로시저의 케이스 판정 한 건(CaseResult)을 흘리는 stdout 줄의 표시자와, 같은 것을 Playwright 결과에 남기는 첨부 이름.
// 러너는 줄을 읽고 작성의 돌려 보기는 첨부를 읽는다 (도메인/러너 §5.2 「프로시저 실행」)
export const CASE_MARKER = '@@CASE@@';
export const CASE_ATTACHMENT = 'platform-case';

// 러너가 stdout에서 E2E 시나리오 부품 결과 줄을 찾을 때 쓰는 표시자. 케이스의 결과 줄과 섞이지 않게 따로 둔다
export const SCENARIO_PART_MARKER = '@@SCENARIO_PART@@';

// 시나리오 끝에 보낸 미룬 삭제 결과 한 줄. 부품 줄과 섞이지 않게 따로 둔다
export const SCENARIO_CLEANUP_MARKER = '@@SCENARIO_CLEANUP@@';

// 앱 · 게임 단계가 연 폰의 판(DeviceInfo) 한 줄. 연결이 시나리오에 하나라 한 번만 흘린다 (도메인/시나리오 §3.7 결정 16)
export const SCENARIO_DEVICE_MARKER = '@@SCENARIO_DEVICE@@';

// 킷이 Appium 연결 번호를 적는 파일 이름. 실행 폴더 안에 둔다. 러너가 끊을 때 이 파일로 남은 연결을 닫는다 (러너 §5.2)
export const APPIUM_SESSION_FILE = 'appium-session';

// 위 파일은 닫으면 지운다. 팜 증적(영상 · logcat)은 닫은 뒤에야 받을 수 있어 번호를 따로 한 벌 남긴다. 러너가 받은 뒤 지운다 (러너 §5.2 「디바이스 팜 접속 방식」)
export const APPIUM_SESSION_ID_FILE = 'appium-session-id';

// 케이스가 폰상태에서 구간에서 바꾼 폰 상태를 되돌릴 요청 목록(JSON). 바꾸기 전에 위 파일 옆에 적고 되돌리면 지운다.
// 구간 도중에 케이스 프로세스가 죽으면 러너가 연결을 닫기 전에 이대로 되돌린다 (러너 §5.2 「범용 앱 부품」 「되돌리기 둘째 길」)
export const PHONE_STATE_FILE = 'appium-phone-state';

// 멀티 디바이스 케이스의 둘째 폰 부분 — 첫째 것 옆에 이름만 달리 둬 러너가 둘 다 닫고 되돌린다.
// 팜 증적 번호(APPIUM_SESSION_ID_FILE)는 첫째 폰 것만 남긴다 — 영상 · logcat 은 첫째 폰만 받는다 (러너 §5.2 「멀티 디바이스 케이스」)
export const APPIUM_SESSION_FILE2 = 'appium-session-2';
export const PHONE_STATE_FILE2 = 'appium-phone-state-2';

/** 위 파일의 한 줄 — Appium 연결 아래 경로(`/session/<id>/<경로>`)에 POST 할 본문. kit 의 되돌리기와 러너가 같은 목록을 보낸다 */
export interface 폰요청 {
  경로: 'orientation' | 'execute/sync';
  본문: Record<string, unknown>;
}

// 러너가 받은 팜 증적을 두는 실행 폴더 안 하위 폴더. admin 이 같은 이름으로 찾는다
export const FARM_EVIDENCE_DIR = 'farm';

// 통과 못 한 게임 항목에 kit 이 위 폴더로 남기는 두 파일 — 실패 순간 켜진 오브젝트 목록 · 케이스 동안 난 게임 오류 (도메인/게임 §3.10 「실행 결과」).
// 정기 실행은 통과 항목도 오류 파일을 남기고 admin 안정화 집계가 읽는다 (도메인/안정화 §3.15 결정 3)
export const GAME_TREE_FILE = 'game-tree.txt';
export const GAME_ERRORS_FILE = 'game-errors.txt';
// 프로시저는 Pass 가 아닌 케이스마다 구간이 닫힌 순간의 오브젝트 목록을 따로 남긴다. 위 GAME_TREE_FILE 은 프로시저 끝 화면이라 가운데 케이스 것이 아니다.
// admin 은 케이스 줄에 이 파일을 먼저, 없으면 GAME_TREE_FILE 을 보인다 (도메인/게임 §3.10 "실행 결과")
const 케이스목록머리 = 'game-tree-';
export const 케이스오브젝트목록파일 = (tcId: string): string => `${케이스목록머리}${tcId}.txt`;
export const 케이스오브젝트목록인가 = (name: string): boolean => name.startsWith(케이스목록머리) && name.endsWith('.txt');

// 게임 항목의 데이터 대조 줄 · 부른 서버 API 를 리포터에 넘길 때 쓰는 첨부 이름 (공통/3-공유계약 「게임 테스트 타입」)
export const GAME_ATTACHMENT = 'platform-game';

// 앱 파일 칸(대상 서버 줄 · 러너 요청의 app)이 받는 값 — 파일 경로나 http(s) 주소다. 받는 쪽은 Appium 이 도는 PC(팜 PC)이고,
// file:// 같은 다른 형태는 그 PC 의 아무 파일이나 깔게 된다. admin 설정과 러너가 같은 규칙을 봐야 해서 여기 둔다 (러너 §5.2 「대상 서버마다 다른 앱 파일」)
export function 앱파일값인가(값: string): boolean {
  return !값.includes('://') || /^https?:\/\/[^/]/i.test(값);
}

// 같은 칸에 적은 스토어 앱의 패키지 이름(com.shop.app)인가 — APK 가 없어 깔지 않고 폰에 깔린 앱을 켠다.
// kit 은 appium:appPackage 로 열고 admin 은 그 앱이 깔린 폰만 잡아서 둘이 같은 규칙을 봐야 한다. 끝 마디가 앱 파일 확장자면 파일이다 (러너 §5.2 「플레이스토어 앱 — 패키지 이름」)
export function 패키지이름인가(값: string): boolean {
  return /^[A-Za-z]\w*(\.[A-Za-z]\w*)+$/.test(값) && !/\.(apk|apks|aab|xapk|zip)$/i.test(값);
}

// E2E API 호출 단계 값 주입 이름 — 러너 입구 · 서버 조립 검사 · 조립 화면이 같은 규칙을 봐야 저장만 되고 못 도는 시나리오가 안 생긴다 (SPEC 도메인/시나리오 §3.7 결정 14)
export const 값주입이름 = /^[A-Za-z0-9_가-힣]{1,20}$/;

// 폰 Chrome 은 창(브라우저 컨텍스트)을 새로 못 만든다. 폰이 내는 오류는 Chrome 판마다 달라 미리 같은 글로 막는다 (SPEC 도메인/실행 §3.2 「실제 폰에서 안 되는 것」).
// 러너 고정 spec(apps/runner/scenario/realPhone.ts)이 옮겨 적는다
export const 창하나글 = '실제 디바이스 Chrome 은 창을 하나만 쓴다 — 케이스가 창을 하나 더 만들었다(browser.newContext)';

// Blocked 케이스 결과의 error.message — 판정값이 아니라 미실행(NA)의 사유다. kit 이 정하고 러너 · admin 이 같은 글로 알아본다 (공통/3-공유계약 「테스트 프로시저 타입」)
export const BLOCKED = 'BLOCKED';

// 가운데부터 돌 때(PLATFORM_START_CASE) 건너뛴 케이스 결과의 error.message — 판정이 아닌 결과다. 작성의 돌려 보기에서만 나고 러너는 그 환경값을 비운다 (공통/2 §4 「테스트 프로시저」)
export const SKIPPED = 'SKIPPED';

// 실행을 만든 뒤 프로시저의 케이스 목록이 바뀌어 돌지 않은 케이스 결과의 error.message — 판정이 아닌 결과다 (도메인/러너 §5.2 「프로시저 실행」 「케이스별 입력」)
export const PROCEDURE_CHANGED = 'PROCEDURE_CHANGED';

// 케이스가 verify.unread 로 값을 못 읽었다고 알리고 끝난 결과의 error.message — 판정이 아니라 확인을 못 한 것이라 NA 다. 커버로 세지 않는다 (공통/2 §4 "케이스 판정" · 2026-12-03 사용자)
export const UNREAD = 'UNREAD';

// 게임 시나리오 번호 — kit 은 이 번호로 전체 한도를 끄고 admin 은 제한 시간 0 을 싣는다. 두 쪽이 같은 형태를 봐야 한다 (공통/3-공유계약 「게임 시나리오 도구」)
// 종류는 접두사 다음 마디에서 읽는다 — 영역 형식(`CGP-GS-PLANT-001`)은 끝 세 자리 앞 마디가 영역이다 (공통/1 §2 「tcId 형식」)
export const 게임시나리오인가 = (tcId: string): boolean => /^[^-]+-GS-(?:[A-Z][A-Z0-9]{1,7}-)?\d{3}$/.test(tcId);
export const UI케이스인가 = (tcId: string): boolean => /^[^-]+-UI-(?:[A-Z][A-Z0-9]{1,7}-)?\d{3}$/.test(tcId);

// test.cleanup 절차 제목 — kit 이 짓고 리포팅 · 카탈로그 단계 제목이 같은 형태로 알아본다
export const 정리제목 = (때: '시작' | '끝', title: string): string => `${때} 정리 — ${title}`;
export const 정리절차인가 = (title: string): boolean => /^(시작|끝) 정리 — /.test(title);
