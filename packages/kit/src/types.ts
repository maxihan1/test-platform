// 모든 바운디드 컨텍스트가 주고받는 유일한 타입 계약 (SPEC §5.1). 여기가 흔들리면 병렬 5갈래가 전부 어긋난다

export type TcId = string;                         // 'AUTH-002'
export type ProcId = string;                       // 'MTA-TP-012'. <접두사>-TP-<3자리>. 케이스 번호가 아니다 — 다시 작성하면 달라질 수 있어 DB · 설정은 케이스 번호로 가리킨다 (공통/2 §4 「테스트 프로시저」)
export type BrowserPlatform = 'desktop' | 'mobile';   // 브라우저 디바이스. E2E 웹 단계가 도는 창
// 윈도우 PC 게임 — VISION PC 하나. 보통 케이스는 windows(키보드), 버튼 그림 케이스는 지원 패드 값을 선언하고 선언한 값마다 한 항목이다 (공통/3-공유계약 「윈도우 PC 게임」 · 도메인/게임 §3.10 결정 27)
export const PC_PLATFORMS = ['windows', 'windows-ps5', 'windows-ps4', 'windows-switch', 'windows-xbox'] as const;
export type PcPlatform = (typeof PC_PLATFORMS)[number];
export const PC항목인가 = (p: string): p is PcPlatform => (PC_PLATFORMS as readonly string[]).includes(p);
// 사람이 읽는 자리의 표기 — kit 의 건너뜀 문구와 admin 화면 · 증적이 같은 말을 한다 (도메인/게임 §3.10 「윈도우 PC」 표)
export const PC_PLATFORM_LABEL: Record<PcPlatform, string> = {
  windows: 'Windows',
  'windows-ps5': 'Windows · PS5 패드',
  'windows-ps4': 'Windows · PS4 패드',
  'windows-switch': 'Windows · Switch 패드',
  'windows-xbox': 'Windows · Xbox 패드',
};
export type Platform = BrowserPlatform | 'android' | PcPlatform;
export type ItemStatus = 'PASS' | 'FAIL' | 'NA';
export type JsonSchema = Record<string, unknown>;  // zod 내장 z.toJSONSchema 출력. 검증하지 않고 그대로 저장·전달한다

// 타입만으로는 검사기 · 화면이 목록을 돌 수 없어 값 하나를 계약에 둔다. 차례가 곧 표시 · 정렬 차례다
export const TECHNIQUES = ['경계값 분석', '동등 분할', '결정 테이블', '상태 전이', '오류 추정'] as const;
export type Technique = (typeof TECHNIQUES)[number];

export interface CaseSpec {
  tcId: TcId;
  name: string;
  platforms: Platform[];        // 비면 ['desktop']
  precondition: string[];
  paramSchema: JsonSchema;      // zod → z.toJSONSchema 변환 결과. 코드에서 null이면 빈 객체 스키마
  expectedSchema: JsonSchema;
  filePath: string;             // 소스 루트 기준 상대 경로
  held?: string;                // 있으면 보류 케이스 — 사람이 값을 채워야 돈다. 머리는 「판정 불가 — 」 또는 「보류 — 」
  techniques?: Technique[];     // 기능 테스트에만 · 칸의 설계 기법. 값은 DB · URL 에 그대로 가는 식별자라 바꾸지 않는다
  apiDoc?: number;              // API 케이스만 · 케이스가 만들어진 API 문서 버전. 없으면 키가 없다 (도메인/API §3.8)
  elements?: string[];          // 게임 케이스만 · 닿는 게임 요소 열쇠(item:sword_short · zone:Town). 비면 키가 없다 (도메인/게임 §3.10 결정 9)
  smoke?: true;                 // 스모크 표시. 웹 · 앱 · 게임 다 쓴다. 없으면 키가 없다 (도메인/게임 §3.10 「빌드마다 돌리기」)
  procId?: ProcId;              // 프로시저 안 케이스만 · 그 케이스가 든 프로시저. defineProcedure 가 싣는다. 옛 형태 케이스는 키가 없다 (공통/3-공유계약 「테스트 프로시저 타입」)
  procSeq?: number;             // 프로시저 안 케이스만 · 프로시저 안 차례(1부터)
  devices?: 2;                  // 멀티 디바이스 케이스만 · android 만. 프로시저 안 케이스는 프로시저 것을 물려받는다 (공통/3-공유계약 「멀티 디바이스 타입」)
}

export interface ProcedureSpec {                   // 프로시저 파일 하나의 선언 — 스캐너가 export const procedure 로 읽는다
  procId: ProcId;
  name: string;
  platforms: Platform[];        // android 하나이거나 윈도우 값. 안 케이스와 같다 (K21)
  precondition: string[];
  filePath: string;
  cases: CaseSpec[];            // 도는 차례대로. 케이스마다 procId · procSeq 가 실려 있다
  devices?: 2;                  // 멀티 디바이스 프로시저만. 안 케이스에 같은 값을 싣는다 (공통/3-공유계약 「멀티 디바이스 타입」)
}

export interface AssertionResult {
  statement: string;            // '응답 코드가 정상이다'
  status: ItemStatus;
  actual: unknown;
  expected: unknown;
  blocker?: boolean;            // true면 이 실패로 실행을 중단했다 (SPEC §4 verify 실패 규칙)
  notice?: string;              // 글이 글자까지 같지 않은데 통과한 문장의 알림. PASS 에만 붙는다 (공통/2 §4 「글 비교」)
}

export interface StepResult {
  seq: number;
  tcId?: TcId;                  // 프로시저만 · 그 절차가 든 케이스. 케이스 사이 절차는 다음 케이스다(그 케이스의 준비 구간). 옛 형태 케이스는 키가 없다 (공통/2 §4 「케이스 구간과 준비 구간」)
  title: string;                // '로그인 API를 호출한다'
  status: ItemStatus;
  durationMs: number;
  startedAt?: string;           // 절차를 시작한 시각(ISO). 호환성이 찍힌 화면의 단계를 찾는다 — 없는 옛 결과는 끝에서 거꾸로 센다 (도메인/호환성 §3.13 「화면 찾기」)
  assertions: AssertionResult[];
  line?: number;                // 실패한 소스 줄 번호. 코드 뷰가 이 줄을 중심으로 연다
  screenshotPath?: string;      // 실패 시 자동, 또는 capture:true인 스텝
  httpTrace?: { request: unknown; response: unknown };  // API 테스트용
  shapeChecks?: ShapeCheck[];   // 그 절차에서 보낸 요청의 응답 모양 확인. FAIL 이어도 절차 status 는 확인 문장이 정한다 (도메인/API §3.8)
  error?: { message: string; stack?: string };
  skipped?: true;               // 사람이 체크를 풀어 건너뛴 「만들기」 절차. 판정 없이 PASS 로 적는다 (E2E 시나리오)
  gameFns?: string[];           // 게임 · Android 앱 항목만. 그 절차의 게임 동작 · 앱 명령 · 대상 서버 API 호출이 지나던 화면 객체 함수('던전화면.공격') · 도우미('GM골드') 이름 — 겹침 없이 200개까지. 정식 실행이 조작 맵 · 앱 조작 맵 줄(fields.fn · helper)을 이 이름으로 맞춘다. DB 에는 안 남긴다 (도메인/게임 §3.10 「정식 실행이 맵을 고친다」 · GAME-F5-06 · 도메인/작성 §3.6 「★ 앱 탐색」 결정 10 · APP-F4-09)
  gameFailedFns?: string[];     // 게임 · Android 앱 항목만. 그 절차를 멈춘 오류가 지나던 함수 이름. 조작 실패(요소를 찾지 못함 · 타임아웃)면 그 줄이 「재확인 필요」(앱은 「다시 확인」)가 된다
}

export interface ExecuteRequest {  // 파일 하나 + 케이스 목록 (공통/3-공유계약 「테스트 프로시저 타입」)
  runId: number;                // 스크린샷 · trace 경로 artifacts/runs/{runId}/{historyId}/ 를 만들 때와 trace 를 켤지(0 이면 끔) 정할 때만 쓴다
  historyId: number;            // 케이스 줄 번호가 아니라 실행 단위 번호(run_exec.exec_id). 옛 형태 케이스는 두 번호가 같다
  platform: Platform;           // Playwright project 이름과 일치시킨다
  filePath: string;
  baseUrl: string;              // 이번 실행이 두드릴 주소. admin이 대상 서버 이름을 주소로 바꿔 싣는다 (§5.2)
  procId?: ProcId;              // 프로시저 파일이면 싣는다. 옛 형태 파일은 없다
  cases: ExecuteCase[];         // 도는 차례대로. 프로시저는 그 프로시저의 케이스 전부, 옛 형태 파일은 1건
  timeoutMs: number;            // 기본 300000(윈도우 PC 900000). 그 실행 단위 케이스 줄 한도의 합
  app?: string;                 // windows* 는 admin 이 VISION 에 깔고 받은 게임 이름(꼭 온다). android 는 그 대상 서버의 앱 파일 경로나 http(s) 주소(받는 쪽은 Appium 이 도는 PC). 폰에 깔린 스토어 앱이면 패키지 이름(§5.2 「플레이스토어 앱 — 패키지 이름」 · APP-F2-04). 없으면 러너 환경값 PLATFORM_APP (§5.2 · APP-F1-03)
  appInstalled?: true;          // android 만. 기기 성능 측정에서 admin 이 Device VISION 에 이 빌드(app)를 설치한 디바이스의 첫 요청이다. kit 빌드 맞추기가 다시 지우고 깔지 않고 설치 기록만 쓴다. 러너는 PLATFORM_APP_INSTALLED 로 넘긴다 (공통/3-공유계약 "성능 테스트 타입" · 도메인/성능 §3.9 "업로드한 빌드")
  previousApp?: string;         // android 만. 실행 앱이 빌드 목록의 빌드일 때 그 줄의 바로 앞 빌드 주소 — kit 옛판에서올리기 가 깐다. 러너는 PLATFORM_APP_PREVIOUS 로 넘기고 없으면 비운다 (§5.2 「범용 앱 부품」 · APP-F3-08)
  udid?: string;                // android · windows*(VISION 이 잡아 준 pc-<이름> · 꼭 온다) · 실제 폰 mobile(cdpUrl 이 올 때 꼭 같이). admin 이 디바이스 팜에서 잡은 폰. android 는 없으면 러너 환경값 PLATFORM_DEVICE_UDID (§5.2 · APP-F1-10 · TMO-F4-02)
  udid2?: string;               // android 의 멀티 디바이스 케이스만 · admin 이 팜에서 같이 잡은 둘째 폰. farmToken 은 두 대에 같다. 러너는 PLATFORM_DEVICE_UDID2 로 넘긴다 (공통/3-공유계약 「멀티 디바이스 타입」)
  farmToken?: string;           // android · windows* · 실제 폰 mobile. 그 폰을 잡은 팜 토큰 — 누른 사람이나 서버 계정의 Auth 대신 PAT(2026-11-04 S25). 없으면 러너 환경값 PLATFORM_APPIUM_TOKEN(실제 폰 mobile 은 cdpUrl 이 러너 팜과 같은 호스트일 때만 — 도메인/러너 §5.2 「모바일 웹 — 실제 폰 Chrome」). 기록 · 로그에 안 넣는다 (§5.2 「팜 토큰은 누른 사람 것이 먼저다」 · APP-F1-13)
  cdpUrl?: string;              // mobile 만. VISION 이 깨끗이 켜 준 그 폰 Chrome 의 DevTools 연결 주소(ws · wss). 오면 서버 흉내 대신 그 폰 Chrome 에서 돈다 (§5.2 「모바일 웹 — 실제 폰 Chrome」 · TMO-F4-02)
  engine?: 'GAME';              // 게임 애플리케이션의 android · windows* 항목만(windows* 는 꼭 온다). admin 이 애플리케이션 종류를 보고 싣는다. 없으면 platform 으로 엔진을 고른다(android → Appium) (도메인/게임 §3.10 결정 6 · GAME-F1-07)
  adminKey?: { header: string; value: string };  // 그 대상 서버 줄에 키가 있을 때. 게임은 engine 이 오는 항목만, 웹 · 앱 · API 는 모든 항목(2026-12-04 도메인/인증 §7 adminKey). 그 줄의 어드민 키 원문 — kit 이 몸통 admin 요청에 머리로 넣고 기록에서 가린다 (도메인/게임 §3.10 "케이스 형태" · GAME-F1-09 · API 는 도메인/API §3.8 「어드민 키」)
  gamePopups?: GamePopup[];     // 게임 애플리케이션 항목만. 그 애플리케이션 조작 맵의 「확인」 돌발 팝업 행 — 게임 드라이버가 막힌 동작에서 떠 있는 창을 닫고 한 번 더 한다. 비면 칸이 없다 (도메인/게임 §3.10 결정 31 · GAME-F5-03)
  apiAuths?: ApiAuth[];         // 그 대상 서버 줄의 API 인증 전부. API 종류 애플리케이션 케이스만 (도메인/API §3.8 · API-F1-04)
  apiDoc?: ApiDocRef;           // 그 케이스의 판. CaseSpec.apiDoc 이 있을 때만 (도메인/API §3.8 · API-F1-05)
  recordHar?: { jobId: number }; // 성능 시나리오 녹화 — 오면 HAR 를 남긴다. jobId 는 기다리는 perf_ai_job 번호. 기록 · 증적에 안 남는다 (공통/3-공유계약 「성능 테스트 타입」)
  keepGame?: 'attach' | 'relaunch';  // 게임 성능 측정(drive GAME)의 게임 항목만 · engine 'GAME' 없이 오면 400. attach 는 살아 있는 게임에 붙고 relaunch 는 끄고 켠다. 둘 다 요청 끝에 게임을 끄지 않는다. 러너는 PLATFORM_KEEP_GAME 으로 넘긴다 (공통/3-공유계약 "성능 테스트 타입" · 도메인/성능 §3.9 "게임을 한 번 켜고 이어 간다")
  stability?: true;             // 정기 실행의 android 항목(Android 앱 · 게임)과 windows* 항목(윈도우 PC 게임)만. android 는 러너가 통과해도 팜 logcat 하나를 받는다 — 안정화 지표가 통과 항목의 크래시 · ANR 도 센다. 게임 항목은 kit 이 통과해도 게임 오류 파일(Exception 만)을 남긴다. windows* 는 logcat 이 없다 (도메인/안정화 §3.15 결정 3 · 15 · STAB-F1-04 · FVX-F5-01)
  uiCheck?: true;               // 호환성 실행 항목만. historyId 는 compat_run_case.id. android 면 kit 이 Appium 연결 capability 에 farm:uiCheck: true 를 넣고 러너가 통과해도 ui-check.json · ui-*.png 를 받는다. windows 면 kit 이 Device VISION PC 점검 세션을 켜고 러너가 그 결과만 받는다(영상 · logcat 없음). 모바일 웹 항목에는 안 싣는다 — admin 이 Chrome 을 켤 때 점검을 켜고 결과도 받는다 (도메인/호환성 §7 「러너 · kit」)
  live?: string;                // 장면 열쇠(UUID — 테스트 실행은 그 시험의 trialId · 정식 실행은 항목마다 새것). 오면 마지막 장면을 GET /live/:key 로 낸다. 테스트 실행(runId 0)이면 동작마다 1초 쉬고(누른 곳 표시는 2026-11-06 WEB-F9-14 에 뺐다), 정식 실행은 장면만 찍는다 · 정식 실행 android 도 폰 장면을 찍는다(2026-11-11 — 이전 버전은 400) (도메인/러너 §5.2 「테스트 모드 — 실시간 장면」)
}

export interface GamePopup {    // 아무 때나 뜨는 창 하나 (조작 맵 POPUP 행 — 도메인/게임 §3.10 「탐색 플레이 · 조작 맵」)
  window: string;               // 창 오브젝트 주소 '/Canvas/Invite' — 행의 출발 열쇠(창 열쇠 game:<장면>/…)에서 장면 머리를 뗀 것
  close: string;                // 닫을 때 누르는 오브젝트 주소 '/Canvas/Invite/Decline' — 행의 동작 칸
}

export interface ApiAuth {      // 대상 서버 줄의 API 인증 하나 (service_env.api_auths). 러너 · kit 까지만 비밀값이 간다
  name: string;                 // '고객사 A' — 케이스가 api(이름) 으로 부른다
  tokenUrl: string;             // '/v1/oauth/token' 이면 케이스 요청과 같은 규칙(Playwright baseURL)으로 대상 서버 주소에 붙는다. 아니면 http(s) 주소 (도메인/API §3.8)
  clientId: string;
  clientSecret: string;
}

export interface ApiDocRef {    // 케이스가 만들어진 판의 원문. 서버가 실행 때 싣는다
  version: number;
  doc: unknown;                 // OpenAPI 3.x JSON 그대로
}

export interface ShapeCheck {   // 요청 하나의 응답 모양 확인 (도메인/API §3.8 「응답 모양 확인」)
  method: string;               // 'POST'
  path: string;                 // 문서의 경로 틀 '/v1/pushes/{id}'
  status: number;               // 받은 응답 코드
  result: 'PASS' | 'FAIL' | 'NO_SHAPE';   // NO_SHAPE — 그 코드에 문서 모양이 없어 코드만 봤다(통과로 센다)
  problems?: string[];          // FAIL 일 때만. 사람 말 한 줄씩, 많아야 5개
}

export interface ExecuteResponse {  // 묶은 판정은 없다 — 케이스 결과에서 센다
  historyId: number;            // 요청의 그 번호
  durationMs: number;
  results: CaseResult[];        // 요청 cases 와 같은 수 · 같은 차례. 못 간 케이스도 한 건씩 있다
  error?: { message: string; stack?: string };     // 케이스 판정 밖의 사유 — 프로세스가 통째로 끊겼거나(TIMEOUT · ABORTED) 판정이 다 난 뒤에 실패로 끝났다
  device?: DeviceInfo;          // android 는 Appium 연결이 열렸을 때 · 실제 폰 mobile 은 늘 싣는다 (도메인/리포팅 §8.4 「증적 문서 머리말」 · APP-F1-05 · TMO-F4-02)
  device2?: DeviceInfo;         // 멀티 디바이스 케이스의 둘째 폰 연결이 열렸을 때. 모양은 device 와 같다 (공통/3-공유계약 「멀티 디바이스 타입」)
  fps?: FpsSample[];            // 게임 정식 실행 항목만 · 러너가 1초마다 읽은 FPS. 하나도 못 읽었으면 키가 없다. admin 이 표본의 seq(절차 번호)로 케이스에 갈라 run_item.fps 에 쓴다 (WEB-F7-25)
  gameLaunched?: true;          // keepGame 요청에서 kit 이 게임 프로세스를 다시 띄웠을 때(붙을 게임 없음 · relaunch · 다시 설치 · game.restart() · Android 는 케이스 도우미 · 정리 절차가 Appium 으로 시험 대상 앱을 끈 것도). 아니면 키가 없다. 러너가 끊은 요청은 없어도 된다 (공통/3-공유계약 "성능 테스트 타입")
}

// 요청 · 응답이 주고받는 케이스 한 건씩 (공통/3-공유계약 「테스트 프로시저 타입」 · 도메인/러너 §5.2 「프로시저 실행」)
export interface ExecuteCase {  // 요청의 케이스 한 건
  tcId: TcId;
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
}

export interface CaseResult {   // 응답의 케이스 한 건. kit 이 케이스가 끝나는 대로 낸다
  tcId: TcId;
  status: ItemStatus;           // 그대로 셋이다. Blocked 는 NA + error.message 'BLOCKED' + blockedBy
  durationMs: number;
  startedAt?: string;           // 그 케이스의 시계가 시작한 때(ISO) — 준비 구간 시작. 못 간 케이스는 없다
  finishedAt?: string;          // 케이스 구간이 끝난 때. 돌다 끊긴 케이스 · 못 간 케이스는 없다
  steps: StepResult[];
  error?: { message: string; stack?: string };
  blockedBy?: TcId;             // Blocked 일 때만 · 막은 케이스. 늘 스스로 깨지거나 틀린 케이스를 가리킨다
  elementChecks?: ElementCheck[];  // 게임 항목만 · 그 케이스의 verify.element 가 남긴 줄마다. admin 이 game_element.server_value · checked_run 과 run_item.element_checks 에 쓴다 (GAME-F1-09 · WEB-F7-24)
  apiCalls?: ApiCallSeen[];     // 게임 항목만 · 그 케이스(준비 구간 포함)가 부른 대상 서버 API. android 는 trace 가 없어 이 칸으로 서비스 지도의 케이스 줄을 채운다 (GAME-F1-09)
}

export interface FpsSample {
  seq: number;                  // 읽은 때 돌던 절차 번호 — 화면이 시간축 단계 칸에 맞춰 그린다
  fps: number | null;           // 그 1초의 FPS. 못 읽은 초는 null
}

export interface ElementCheck {
  key: string;                  // 게임 요소 열쇠 'item:sword_long'
  serverValue: unknown;         // 서버가 준 값
  same: boolean;                // 케이스 기대값(기획서)과 같았나
}

export interface ApiCallSeen {  // 값 · 본문은 싣지 않는다
  method: string;               // 'POST'
  path: string;                 // 대상 서버 주소 기준 경로, 물음표 뒤는 빼고 번호 칸은 틀로 접는다 '/admin/players/:n'
  status: number;
}

// 앱 항목을 돌린 폰과 앱의 판. 못 읽은 칸은 null 이다 — 지어내지 않는다
export interface DeviceInfo {
  model: string | null;         // 기기 모델 (예: SM-G996N)
  osVersion: string | null;     // Android 판 (예: 14)
  appVersion: string | null;    // 앱 versionName. Appium 을 adb_shell 허용으로 켰을 때만 읽힌다
  // 앱 versionCode — 빌드마다 바뀌어 실행의 빌드 번호와 비교한다(versionName 은 빌드마다 안 바뀌는 일이 많다). 이 칸 전 기록에는 없다 (도메인/실행 §3.11)
  appBuild?: string | null;
  browser?: string | null;      // 실제 폰 mobile 항목의 Chrome 판 (예: 156.0.7339.51). 앱 항목에는 없다 (도메인/러너 §5.2 「모바일 웹 — 실제 폰 Chrome」 · TMO-F4-02)
  appPackage?: string | null;   // 연결이 연 앱 패키지 이름(연결 응답의 appPackage). 앱 파일이 APK 주소여도 admin 이 logcat 에서 그 앱의 크래시 · ANR 만 가른다. 이 칸 전 기록에는 없다 (도메인/안정화 §3.15 「무엇을 세나」 · STAB-F1-04)
}

// kit이 절차를 시작할 때 stdout으로 흘리는 것. 아직 흐른 시간이 없어 칸을 만들지 않는다
export interface StepProgress {
  historyId: number;
  seq: number;
  title: string;
  tcId?: TcId;                  // 프로시저만 · 지금 도는 케이스. 진행 화면이 케이스를 짚는다
}

// 러너가 GET /progress로 답하는 것. 경과는 킷이 아니라 러너가 자기 시계로 잰다
export interface RunningStep extends StepProgress {
  elapsedMs: number;
  caseElapsedMs?: number;       // 프로시저만 · 지금 케이스가 시작한 뒤 흐른 시간. 러너가 그 케이스의 첫 단계 알림을 받은 때부터 잰다 (도메인/실행 §7 `GET /api/runs/:runId/progress`)
  doneCases?: DoneCase[];       // 프로시저만 · 이미 판정 줄이 온 케이스. 판정은 프로시저가 끝나야 저장돼서 실행 중 화면이 이것으로 줄을 칠한다 (2026-12-09 사용자 · 도메인/러너 §5.2 진행)
}

// 진행 중에 먼저 알리는 케이스 판정. 저장되는 판정(CaseResult)에서 줄 색에 필요한 것만 싣는다
export interface DoneCase {
  tcId: TcId;
  status: ItemStatus;
  blockedBy?: TcId;
  blocked?: true;               // Blocked 로 끝났다(NA + error BLOCKED). 막은 케이스 번호 없는 Blocked 도 있어 blockedBy 만으로는 못 가른다
}

// 러너가 GET /progress 의 scenarios 로 답하는 것 (2026-11-06 WEB-F9-13 · 도메인/러너 §5.2 「시나리오 진행 · 중단」)
export interface RunningScenario {
  runId: number | null;           // 정식 실행이면 그 실행 번호, 시험 실행이면 null
  trialId?: string;               // 시험 실행일 때만
  seq: number;                    // 지금 도는 부품 번호(1부터) — 마지막으로 받은 결과 줄 순번 + 1
  elapsedMs: number;              // 그 부품이 시작한 뒤 흐른 시간. 러너가 자기 시계로 잰다
}

// E2E 시나리오 — admin 과 러너가 주고받는 모양. 무엇이고 왜인지는 SPEC 도메인/시나리오 §3.7
export type ScenarioPart =                         // 부품 목록의 정본은 도메인/시나리오 §3.7 「부품」 표
  | { kind: 'case'; tcId: TcId; params: Record<string, unknown>; expected: Record<string, unknown>;
      skipSteps: string[];                         // 건너뛸 「만들기」 절차 제목. 비면 전부 돈다
      carryOver?: boolean;                         // 넘겨받기. 없으면 true. false 면 skipSteps · links 가 비어야 한다 (결정 12)
      links?: ScenarioLink[] }                     // 이어 주기. 비면 없다 (결정 12)
  | { kind: 'api'; method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; path: string;   // '/' 로 시작. baseUrl 기준
      body?: unknown; expectStatus: number;
      service?: string;                            // 부를 애플리케이션 접두사. 없으면 시나리오 서비스. 같은 프로젝트만 (결정 13)
      auth?: string;                               // 그 단계 애플리케이션 대상 서버의 API 인증 이름. 없으면 쿠키만 간다 (결정 14)
      values?: ScenarioApiValue[];                 // 값 주입 — path · body 의 {name} 자리에 앞 단계 응답 값을 넣는다
      expectJson?: ScenarioJsonCheck[] }           // 응답 값 확인 — 응답 JSON 한 자리가 그 값과 같아야 한다
  | { kind: 'mock'; urlPattern: string; status: number; contentType: string; body: string }  // urlPattern 은 Playwright glob
  | { kind: 'unmock'; urlPattern: string }         // 같은 글자로 건 mock 을 푼다
  | { kind: 'wait'; ms: number };                  // 60000 까지

// 이어 주기 중 조립하는 사람이 거는 넷. 무엇을 · 언제만 거는지는 도메인/시나리오 §3.7 결정 12 표가 정본이다 (2026-10-06)
export type ScenarioLink =
  | { kind: 'reuse'; method: ScenarioMethod; urlPattern: string; fromSeq: number }   // 앞 응답 돌려주기
  | { kind: 'block'; method: ScenarioMethod; urlPattern: string }                    // 요청 막기. 200 {} 를 준다
  | { kind: 'rewrite'; method: ScenarioMethod; urlPattern: string;                   // 바꿔 보내기. 본문은 그대로
      to: { method: 'PUT' | 'PATCH'; path: string; value: ScenarioResponseRef } }   // path 의 {} 자리에 value
  | { kind: 'bind'; param: string; value: ScenarioResponseRef };                      // 값 꽂기. params 의 그 칸

export type ScenarioMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ScenarioApiValue {                // API 호출 단계의 값 주입 하나 (결정 14)
  name: string;                                    // path · body 의 {name} 자리. 영문 · 숫자 · 한글 · _ 1~20자
  value: ScenarioResponseRef;
}

export interface ScenarioJsonCheck {               // API 호출 단계의 응답 값 확인 하나 (결정 14)
  jsonPath: string;                                // 응답 JSON 본문의 점 표기 경로. 'items.0.title'
  equals: unknown;                                 // JSON 값. 형까지 같아야 한다
}

export interface ScenarioResponseRef {             // 앞 부품이 받은 응답에서 값 하나
  fromSeq: number;                                 // 자기보다 앞의 case 부품. API 호출 단계의 값 주입은 앞의 api 부품도 된다 (결정 14)
  method: ScenarioMethod;
  urlPattern: string;                              // 그 부품에서 이 무늬에 처음 맞은 응답
  jsonPath: string;                                // 응답 JSON 본문의 점 표기 경로. 'data.id'
}

export interface ScenarioExecuteRequest {          // POST /execute-scenario (도메인/러너 §5.2)
  runId: number | null;                            // null 이면 시험 실행. 기록이 없다
  trialId?: string;                                // 시험 실행일 때만. admin 이 만든 UUID
  platform: Platform;                              // android 는 Android 앱 · 게임이 시작 애플리케이션일 때. 웹 단계는 그때 PC 창으로 돈다 (도메인/시나리오 §3.7 결정 16)
  // 아래 다섯(app ~ adminKey)은 앱 · 게임 단계가 있을 때만 — 폰 연결이 시나리오에 하나라 요청에 한 벌이다. 뜻은 ExecuteRequest 의 같은 이름 칸과 같다 (결정 16)
  // udid · farmToken 은 실제 폰 모바일 시나리오(cdpUrl)에도 온다. 그 시나리오에는 앱 · 게임 단계가 못 낀다 — 한 폰을 Appium 과 Chrome 연결이 같이 못 쓴다
  app?: string;
  udid?: string;
  farmToken?: string;
  engine?: 'GAME';
  adminKey?: { header: string; value: string };   // 게임 단계 케이스에만 넘긴다. 부품 기록 · 결과에 안 넣는다
  cdpUrl?: string;                                 // mobile 시나리오만 — ExecuteRequest.cdpUrl 과 같다. 웹 단계가 그 폰 Chrome 의 창 하나 · 탭 하나로 끝까지 돈다 (결정 3)
  baseUrl: string;
  parts: Array<ScenarioPart & { filePath?: string; baseUrl?: string; apiAuths?: ApiAuth[]; apiDoc?: ApiDocRef; appStep?: boolean; procId?: ProcId; cases?: ExecuteCase[] }>;   // case 부품에만 filePath 를 admin 이 채워 보낸다.
                                                   // baseUrl 은 case · api 부품이 돌 주소 — 시작 애플리케이션이 아닌 단계에만 붙는다. 없으면 위 baseUrl (결정 13)
                                                   // apiAuths 는 API 애플리케이션 case 부품과 auth 를 단 api 부품에만 — 그 애플리케이션 · 짝지은 대상 서버의 인증. 부품 기록에는 안 넣는다 (도메인/API §3.8)
                                                   // apiDoc 은 그 case 부품 케이스가 만들어진 판. apiAuths 와 같이 부품 기록에는 안 넣는다
                                                   // appStep 은 앱 · 게임 단계인 case 부품에만 true — admin 이 애플리케이션 종류로 정한다. 그 단계는 창 대신 폰 연결로 돈다 (결정 16)
                                                   // procId · cases 는 프로시저 단계에만 — 그 케이스가 든 프로시저와 그 케이스 전부(도는 차례). 부품의 tcId 케이스 값은 부품 params · expected 와 같다. 부품 기록에는 안 넣는다 (결정 17)
  timeoutMs: number;
  deleteStatuses?: ScenarioDeleteStatus[];         // 미룬 삭제에 줄 응답 코드. 없는 주소는 204 (도메인/시나리오 §3.7 결정 12)
  recordHar?: { jobId: number };                   // 성능 시나리오 녹화 — ExecuteRequest.recordHar 와 같다. 시나리오는 runId null
  live?: string;                                   // 장면 열쇠 — ExecuteRequest.live 와 같다. 시험 실행(runId null)은 테스트 모드, 정식 실행은 늦추지 않고 장면만 찍는다(앱 · 게임 단계 폰 장면 · 실제 폰 Chrome 도 — 2026-11-11, 이전 버전은 웹 단계만). 웹 장면은 웹 단계의 첫 탭이다
}

export interface ScenarioDeleteStatus {            // 정식 실행에서 본 그 서비스의 DELETE 성공 코드 — 서비스 지도 service_api.ok_status
  host: string;                                    // 포트까지
  path: string;                                    // 주소 틀 — 숫자 칸 :n · uuid · 긴 16진 칸 :id
  status: number;                                  // 200 ~ 299
}

export interface ScenarioPartResult {
  seq: number;                                     // 1부터. 부품 순서
  status: ItemStatus;                              // 안 돈 부품은 NA + error.message 'NOT_RUN'
  durationMs: number;
  steps: StepResult[];                             // case 부품만 찬다. 순번은 시나리오 전체에서 이어진다
  mocks: string[];                                 // 이 부품이 도는 동안 걸려 있던 mock 의 urlPattern
  bound?: Record<string, unknown>;                 // 값 꽂기로 넣은 값 (결정 12). API 호출 단계는 값 주입으로 넣은 값 (결정 14)
  error?: { message: string; stack?: string };
  cases?: ScenarioCaseResult[];                    // 프로시저 단계만 — 요청 cases 와 같은 수 · 같은 차례. 절차는 steps 에 그대로 싣고 StepResult.tcId 로 가른다. status 는 다 PASS 일 때만 PASS (결정 17)
}

export interface ScenarioCaseResult {              // 프로시저 단계의 케이스 한 건 (도메인/시나리오 §3.7 결정 17)
  tcId: TcId;
  status: ItemStatus;
  durationMs: number;
  error?: { message: string; stack?: string };    // Blocked 는 message 가 'BLOCKED'
  blockedBy?: TcId;                                // Blocked 일 때만. 막은 케이스
}

export interface ScenarioExecuteResponse {
  status: ItemStatus;                              // 부품이 전부 PASS 일 때만 PASS. 뒷정리 결과는 판정에 안 든다
  durationMs: number;
  parts: ScenarioPartResult[];
  cleanup?: ScenarioCleanup[];                     // 시나리오 끝에 보낸 미룬 삭제, 보낸 순서대로. 제한 시간에 끊기면 없다 (결정 12)
  device?: DeviceInfo;                             // 앱 · 게임 단계가 있고 폰 연결이 열렸을 때 · 실제 폰 모바일 시나리오. 연결이 하나라 시나리오에 한 벌이다 (결정 16)
  error?: { message: string; stack?: string };     // TIMEOUT · 러너 고장
}

export interface ScenarioCleanup {
  fromSeq: number;                                 // 삭제를 미룬 부품
  method: 'DELETE';
  url: string;
  status?: number;                                 // 응답 코드. 못 보냈으면 없고 error 가 찬다
  error?: string;
}

// 표준 기획서 — 서버 · 화면 · 작성 에이전트가 같은 모양을 쓴다. 무엇이고 왜인지는 SPEC 도메인/작성 §3.6 「★ 표준 기획서」
export type PrdStatus = 'CONFIRMED' | 'NEEDS_CHECK';   // 확정 · 확인 필요. 확정은 사람이 판단한 것만이다

export interface PrdBasis {
  from: string;                                    // 자료 이름. 화면에서 본 것이면 '화면'
  ref?: string;                                    // 원본 번호('REQ-HOME-001') 또는 화면 주소. 없으면 키가 없다
  place?: string;                                  // 사람이 보는 화면 이름 — 게임 화면 근거만('메인 메뉴 › 게임 가이드'). 없으면 키가 없다
  quote: string;                                   // 원본 문장 그대로
}

export interface PrdItem {
  reqId: string;                                   // '<접두사>-REQ-<3자리>' — 고정. 지운 번호는 다시 안 준다
  feature: string;                                 // 기능 묶음
  text: string;                                    // 요구 문장 — 규칙 하나. 숫자 · 조건 단어는 원본 글자 그대로
  basis: PrdBasis[];                               // 근거 — 하나 이상. 문서끼리 다르면 둘 다
  status: PrdStatus;
  checkSince?: string;                             // 확인 필요가 된 때(ISO). 확인 필요인 동안 물려받고 확정이면 키가 없다
  byPerson?: true;                                 // 사람이 마지막으로 고친 항목 — 옮기기가 덮지 않는다
  fromIssues?: string[];                           // BTS 이슈 키('DM-12'). PRD 초안에서 온 항목만 · 다음 초안이 같은 항목을 고치면 키를 더한다
  observed?: PrdObserved;                          // 현재 동작 — 확인 필요 항목에만. 확정되면 키가 없다(판정 요청 카드)
  checkReason?: string;                            // 왜 확인이 필요한지와 아직 확인하지 못한 것 — 확인 필요 항목에만. 확정되면 키가 없다(확인 필요 카드 이유 줄)
}

// 작성 · 실행이 본 실제 동작. 기대값이 아니라 사람이 고를 때 볼 재료다 (도메인/작성 §3.6 「★ 결정 목록」 「판정 요청 카드」)
export interface PrdObserved {
  text: string;                                    // 무엇을 했고 무엇이 나왔나 — 「혼자 던전에서 레벨 1 탱커가 임프에게 받은 피해 6」
  proposal: string;                                // 현재 동작으로 고쳐 쓴 요구 문장 — 「현재 동작으로 수정」 칸에 채운다
  where: 'EXPLORE' | 'APP_EXPLORE' | 'APP_STRINGS' | 'APP_TRIAL' | number; // 어디서 봤나 — 게임 탐색 플레이 · 앱 탐색 · 앱 문구 · 앱 폰 돌려 보기 · 실행(RUN) 번호
  build: string | null;                            // 본 빌드 번호. 모르면 null
  count: number;                                   // 같은 동작을 본 횟수
}

// 서비스 가이드 — 서버 · 화면 · 작성 에이전트가 같은 모양을 쓴다. 무엇이고 왜인지는 SPEC 도메인/작성 §3.6 「★ 서비스 가이드」
export type GuideSection = 'intro' | 'policy' | 'rules';   // 서비스 소개 · 정책 · 프로젝트 규칙

export interface GuideFile {
  id: number;
  name: string;                 // 사람이 준 파일 이름
  size: number;                 // 바이트
  section: GuideSection;
  uploadedAt: string;           // ISO
  uploadedByName: string;
}

export interface ServiceGuide {
  version: number;              // 0 이면 가이드가 아직 없다
  intro: string;
  policy: string;
  rules: string;
  files: GuideFile[];           // 올린 차례
  savedAt: string | null;       // 판 0 이면 null
  savedByName: string | null;
}

export interface GuideVersionRow {
  version: number;
  savedAt: string;
  savedByName: string;
  changed: {
    sections: GuideSection[];                               // 글이 바뀐 구획
    added: { name: string; section: GuideSection }[];       // 더한 파일
    removed: { name: string; section: GuideSection }[];     // 뺀 파일
  };
}
