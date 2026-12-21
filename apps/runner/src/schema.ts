// 러너 HTTP 계약(SPEC §5.2)의 요청 모양 — 입구가 이 형태로 거른다. 라우트 처리는 routes.ts 가 한다

import { PC_PLATFORMS, PC항목인가, 앱파일값인가, type ScenarioLink, type ScenarioPart, type ScenarioResponseRef } from '@platform/kit';
import { 값주입이름 } from '@platform/kit/protocol';
import { z } from 'zod';

import { 앱단계에못거는것 } from './scenarioGate.js';

// 주소는 http(s) 만 받는다 — 규칙은 admin 설정과 같은 kit 의 것이다 (러너 §5.2 「대상 서버마다 다른 앱 파일」)
const 앱파일경로 = z.string().min(1).refine(앱파일값인가, 'app 은 파일 경로나 http(s) 주소여야 한다');
// 자식 환경변수와 HTTP 머리로 간다 — 줄바꿈 · 공백이 섞이면 머리가 깨지고 다른 머리를 끼워 넣을 수 있다. admin 은 Auth 가 준 공백 없는 pat_ 만 싣는다(auth/delegatedPat.ts)
const 팜토큰 = z.string().min(1).max(200).regex(/^\S+$/);

// 비밀값 원문이 지나간다. 모양만 보고 그대로 kit 에 넘긴다 — 토큰 받기는 kit 이 맡는다 (SPEC 도메인/러너 §5.2 「API 케이스 실행」)
const apiAuths = z
  .array(
    z.object({
      name: z.string().min(1).max(20),
      tokenUrl: z
        .string()
        .refine((u) => (u.startsWith('/') && !u.startsWith('//')) || /^https?:\/\//.test(u), '토큰 주소는 / 로 시작하거나 http(s) 주소여야 한다'),
      clientId: z.string().min(1),
      clientSecret: z.string(),
    }),
  )
  .optional();

// 케이스가 만들어진 판 원문. 모양 확인은 kit 이 맡아서 버전 번호만 본다 (SPEC 도메인/러너 §5.2 「API 케이스 실행」)
const apiDoc = z.object({ version: z.number().int().min(1), doc: z.record(z.string(), z.unknown()) }).optional();

// 판 원문이 5MB 까지라 Fastify 기본 상한(1MiB)이면 413 이 난다 (SPEC 도메인/러너 §5.2 「API 케이스 실행」)
export const 판상한 = { bodyLimit: 16 * 1024 * 1024 };

// 성능 시나리오 녹화 — 오면 HAR 를 artifacts/perf-record/<jobId>/ 에 남긴다 (공통/3-공유계약 「성능 테스트 타입」)
const recordHar = z.object({ jobId: z.number().int().positive() }).optional();

// 게임 · API 애플리케이션 항목만. 원문이 지나간다 — 머리는 kit 이 admin 요청에 넣는다 (공통/3-공유계약 「게임 테스트 타입」)
const adminKey = z.object({ header: z.string().min(1), value: z.string().min(1) }).optional();

// 게임 항목의 돌발 팝업 — 자식 환경값 하나(PLATFORM_GAME_POPUPS)로 가서 환경값 한 칸 상한(128KiB)에 걸리지 않게 줄 수 · 글 길이를 묶는다.
// 글 길이는 조작 맵 열쇠 · 동작 칸 상한과 같다 (도메인/게임 §3.10 결정 31 · apps/admin/src/prd/gameRoute.ts 상한)
export const 돌발팝업상한 = { 줄: 100, 글: 200 } as const;
const 주소글 = z.string().min(1).max(돌발팝업상한.글).refine((v) => ![...v].some((c) => c < ' '), '돌발 팝업 주소에 제어 문자가 있다');
const gamePopups = z.array(z.object({ window: 주소글, close: 주소글 })).max(돌발팝업상한.줄).optional();

// 장면 열쇠. 장면 파일 이름(live/<열쇠>.jpg)에 그대로 들어가 UUID 가 아니면 ../ 로 빠져나갈 수 있다 (SPEC 도메인/러너 §5.2 「테스트 모드 — 실시간 장면」)
const live = z.string().uuid().optional();
// 정식 실행은 장면만 찍는다(늦추기는 runId 로 가른다 — live.ts 장면환경). 앱 · 게임 항목도 받는다 — 2026-11-11 사용자가 정식 실행에도 폰 화면을 보이게 했다
// (SPEC 도메인/실행 §3.2 「정식 실행 항목도 화면을 찍는다」)

// VISION 이 켜 준 폰 Chrome 의 DevTools 연결 주소. 자식 환경값으로 간다 — 공백이 섞이면 다른 값을 끼워 넣을 수 있다 (SPEC 도메인/러너 §5.2 「모바일 웹 — 실제 폰 Chrome」)
const cdpUrl = z.string().max(2000).regex(/^wss?:\/\/\S+$/, 'cdpUrl 은 ws(s) 주소여야 한다').optional();
// 기기 칸 · logcat 을 그 폰 번호로 VISION 에서 받는다
const 실제폰은모바일만 = (r: { cdpUrl?: string; platform: string; udid?: string }): boolean => r.cdpUrl === undefined || (r.platform === 'mobile' && r.udid !== undefined);
const 실제폰은모바일만글 = '디바이스 Chrome 주소(cdpUrl)는 mobile 항목에 그 디바이스 번호(udid)와 같이 온다';
// 윈도우 PC 항목은 VISION 이 잡아 준 PC · 거기 깐 게임 이름 · 게임 엔진이 다 있어야 돈다 — 내 컴퓨터 러너의 USB 길이 PC 에는 없다 (도메인/러너 §5.2 「윈도우 PC 게임 항목」)
const PC는셋이다 = (r: { platform: string; engine?: string; udid?: string; app?: string }): boolean =>
  !PC항목인가(r.platform) || (r.engine === 'GAME' && r.udid !== undefined && r.app !== undefined);
const PC는셋이다글 = '윈도우 PC 항목(windows*)은 engine GAME · udid(VISION 이 할당한 PC) · app(VISION 에 설치한 게임 이름)이 같이 온다';
// 폰 항목의 app 은 파일 경로 · 주소 · 패키지 이름이고 PC 항목은 VISION 게임 이름이다 — 자식 환경값으로 가니 제어 문자만 막는다
const 앱값 = (r: { platform: string; app?: string }): boolean => r.app === undefined || (PC항목인가(r.platform) ? r.app.length <= 200 && ![...r.app].some((c) => c < ' ') : 앱파일값인가(r.app));
const 앱값글 = 'app 은 파일 경로나 http(s) 주소여야 한다(윈도우 PC 항목은 VISION 게임 이름)';
// 멀티 디바이스 케이스의 둘째 폰은 android 항목에만 온다. 같은 폰에 연결 둘이 겹치면 뒤 연결이 앞 연결을 가로챈다 — 러너는 케이스 선언을 몰라
// devices: 2 가 아닌 케이스에 와도 거절하지 않는다. 둘째 연결을 열지는 kit 이 선언을 보고 정한다 (도메인/러너 §5.2 「멀티 디바이스 케이스」)
const 둘째폰 = (r: { platform: string; udid?: string; udid2?: string }): boolean => r.udid2 === undefined || (r.platform === 'android' && r.udid2 !== r.udid);
const 둘째폰글 = '두 번째 디바이스(udid2)는 android 항목에만 오고 첫 번째 디바이스(udid)와 달라야 한다';
// 게임을 이어 쓰는 것은 게임 항목뿐이다 — 앱 항목에 오면 끄고 켜기를 건너뛸 길이 없다 (공통/3-공유계약 "성능 테스트 타입")
const 이어쓰기는게임만 = (r: { platform: string; engine?: string; keepGame?: string }): boolean => r.keepGame === undefined || (r.engine === 'GAME' && (r.platform === 'android' || PC항목인가(r.platform)));
const 이어쓰기는게임만글 = 'keepGame 은 디바이스 게임 항목(android · windows* 에 engine GAME)에만 온다';
// 설치 기록을 맞추는 것은 Android 빌드 맞추기뿐이다 (공통/3-공유계약 "성능 테스트 타입")
const 설치됨은폰만 = (r: { platform: string; app?: string; appInstalled?: true }): boolean => r.appInstalled === undefined || (r.platform === 'android' && r.app !== undefined);
const 설치됨은폰만글 = 'appInstalled 는 app 이 있는 android 항목에만 온다';

// 실행 단위에 한 벌인 칸
const 실행칸 = {
  runId: z.number(),
  historyId: z.number(),
  platform: z.enum(['desktop', 'mobile', 'android', ...PC_PLATFORMS]),
  filePath: z.string(),
  baseUrl: z.string(),
  // 0 은 한도 없음 — 게임 시나리오 항목이다 (공통/3-공유계약 「게임 시나리오 도구」)
  timeoutMs: z.number().int().nonnegative().default(300_000),
  app: z.string().min(1).optional(),
  // 빌드 목록의 앞 빌드 — 안 적으면 z.object 가 버려 옛판에서올리기 가 「앞 빌드가 없다」로 던진다 (도메인/러너 §5.2 「범용 앱 부품」 APP-F3-08)
  previousApp: 앱파일경로.optional(),
  udid: z.string().min(1).optional(),
  // 안 적으면 z.object 가 버려 멀티 디바이스 케이스가 둘째 폰 없이 실패한다
  udid2: z.string().min(1).optional(),
  // 누른 사람의 팜 토큰. 안 적으면 버려져 서버 계정 토큰으로 붙고, 그 사람이 잡은 폰을 팜이 거절한다 (도메인/러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
  farmToken: 팜토큰.optional(),
  // z.object 는 모르는 칸을 버린다 — 여기 안 적으면 게임 항목이 앱처럼 돈다 (도메인/러너 §5.2 종류 결정 3)
  engine: z.literal('GAME').optional(),
  // 호환성 실행 항목 — 안 적으면 z.object 가 버려 팜 AI 점검이 안 켜진다 (도메인/호환성 §7 「러너 · kit」)
  uiCheck: z.literal(true).optional(),
  // 정기 실행 android · windows* 항목. 안 적으면 z.object 가 버려 android 는 통과 항목 logcat 을 안 받고, 게임은 kit 이 통과 항목 게임 오류 파일을 안 남긴다 (도메인/안정화 §3.15 결정 3 · 15)
  stability: z.literal(true).optional(),
  // 기기 성능 측정이 VISION 에 설치한 빌드 — 안 적으면 z.object 가 버려 kit 이 1회차에 다시 지우고 깐다 (도메인/성능 §3.9 "업로드한 빌드")
  appInstalled: z.literal(true).optional(),
  // 게임 성능 측정 — 안 적으면 z.object 가 버려 회차마다 게임을 끄고 켠다 (도메인/성능 §3.9 "게임을 한 번 켜고 이어 간다")
  keepGame: z.enum(['attach', 'relaunch']).optional(),
  adminKey,
  // 안 적으면 z.object 가 버려 끼어든 창을 못 닫는다
  gamePopups,
  apiAuths,
  apiDoc,
  recordHar,
  live,
  cdpUrl,
};
const 케이스값 = z.record(z.string(), z.unknown());

// 케이스가 없거나 같은 번호가 둘이면 거절한다 (SPEC 도메인/러너 §5.2 「프로시저 실행」 「거절」). E2E 프로시저 단계도 같은 목록이다
const 케이스목록 = z
  .array(z.object({ tcId: z.string().min(1), params: 케이스값, expected: 케이스값 }))
  .min(1)
  .refine((cases) => new Set(cases.map((c) => c.tcId)).size === cases.length, 'cases 에 같은 tcId 가 둘 이상이다');

// 파일 하나 + 케이스 목록 — 옛 형태 파일은 케이스 1건짜리 목록이다
export const executeRequest = z
  .object({ ...실행칸, procId: z.string().min(1).optional(), cases: 케이스목록 })
  .refine(실제폰은모바일만, 실제폰은모바일만글)
  .refine(PC는셋이다, PC는셋이다글)
  .refine(앱값, 앱값글)
  .refine(둘째폰, 둘째폰글)
  .refine(이어쓰기는게임만, 이어쓰기는게임만글)
  .refine(설치됨은폰만, 설치됨은폰만글);

// farmToken 은 admin 이 그 폰을 잡은 팜 토큰이다 — 연결 열기 · 닫기 · 게임 명령이 같은 주인이어야 팜이 받는다 (러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
export const appScreenRequest = z.object({ app: 앱파일경로.optional(), udid: z.string().min(1).optional(), farmToken: 팜토큰.optional() });

// `//host` 는 / 로 시작해도 다른 호스트로 풀린다. 대상 주소 밖으로 못 나가게 여기서 막는다
const 대상경로 = z.string().startsWith('/').refine((p) => !p.startsWith('//'), '경로가 // 로 시작한다');
const scenarioMethod = z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
// 0번 부품은 없다. 부품 번호는 1부터다
const 부품번호 = z.number().int().positive();
const responseRef = z.object({
  fromSeq: 부품번호,
  method: scenarioMethod,
  urlPattern: z.string().min(1),
  jsonPath: z.string().min(1),
});

// 이어 주기 종류의 정본은 SPEC 도메인/시나리오 §3.7 결정 12 「이어 주기」 표다.
// 넘겨받기를 끈 부품에 이어 주기가 달렸는지는 admin 조립 검사가 본다 — 입구는 모양만 본다
const scenarioLink = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('reuse'), method: scenarioMethod, urlPattern: z.string().min(1), fromSeq: 부품번호 }),
  z.object({ kind: z.literal('block'), method: scenarioMethod, urlPattern: z.string().min(1) }),
  z.object({
    kind: z.literal('rewrite'),
    method: scenarioMethod,
    urlPattern: z.string().min(1),
    // {} 자리가 없으면 앞 데이터가 아니라 모음 주소(PUT /api/todos)로 가고, 둘이면 첫 자리만 바뀐다 — 꼭 하나 (SPEC 도메인/시나리오 §3.7 결정 12 「값 꺼내기」)
    to: z.object({ method: z.enum(['PUT', 'PATCH']), path: 대상경로.refine((p) => p.split('{}').length === 2, '수정 요청 경로에 {} 자리가 꼭 하나 있어야 한다'), value: responseRef }),
  }),
  z.object({ kind: z.literal('bind'), param: z.string().min(1), value: responseRef }),
]);

// E2E 시나리오 조립 목록. 부품 종류와 대기 상한의 정본은 SPEC 도메인/시나리오 §3.7 「부품」 표다 — 여기는 그것을 옮긴 것이다
const scenarioPart = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('case'),
    tcId: z.string().min(1),
    params: z.record(z.string(), z.unknown()),
    expected: z.record(z.string(), z.unknown()),
    skipSteps: z.array(z.string()),
    // z.object 는 모르는 칸을 오류 없이 버린다. 여기 안 적으면 admin 이 실어 보낸 이어 주기가 러너에서 조용히 사라진다
    carryOver: z.boolean().optional(),
    links: z.array(scenarioLink).optional(),
    filePath: z.string().min(1),
    // 시작 애플리케이션이 아닌 단계가 돌 주소. 없으면 요청 전체 baseUrl (SPEC 도메인/시나리오 §3.7 결정 13)
    baseUrl: z.string().url().optional(),
    apiAuths,
    apiDoc,
    // 앱 · 게임 단계 — admin 이 애플리케이션 종류로 정해 싣는다. 창 대신 폰 연결로 돈다 (SPEC 도메인/시나리오 §3.7 결정 16)
    appStep: z.boolean().optional(),
    // 프로시저 단계 — 그 케이스가 든 프로시저와 케이스 전부(도는 차례). 둘은 같이 오고 목록에 그 부품 케이스가 든다 (SPEC 도메인/시나리오 §3.7 결정 17)
    procId: z.string().min(1).optional(),
    cases: 케이스목록.optional(),
  }).refine((p) => (p.procId === undefined) === (p.cases === undefined), 'procId 와 cases 는 같이 온다')
    .refine((p) => p.cases === undefined || p.cases.some((c) => c.tcId === p.tcId), 'cases 에 그 단계의 tcId 가 없다'),
  z.object({
    kind: z.literal('api'),
    method: scenarioMethod,
    path: 대상경로,
    body: z.unknown().optional(),
    expectStatus: z.number().int(),
    baseUrl: z.string().url().optional(),
    // API 인증 이름 · 값 주입 · 응답 값 확인 (SPEC 도메인/시나리오 §3.7 결정 14). 이름이 인증 목록에 있는지는 부를 때 본다
    auth: z.string().min(1).max(20).optional(),
    values: z.array(z.object({ name: z.string().regex(값주입이름), value: responseRef })).optional(),
    expectJson: z.array(z.object({ jsonPath: z.string().min(1), equals: z.unknown() })).optional(),
    apiAuths,
  }),
  z.object({
    kind: z.literal('mock'),
    urlPattern: z.string().min(1),
    status: z.number().int(),
    contentType: z.string(),
    body: z.string(),
  }),
  z.object({ kind: z.literal('unmock'), urlPattern: z.string().min(1) }),
  z.object({ kind: z.literal('wait'), ms: z.number().int().positive().max(60_000) }),
]);

// kit 에 칸이 더해졌는데 여기 안 적으면 입구가 그 칸을 조용히 버린다 — 빠진 칸 이름이 typecheck 오류로 뜬다.
// case 종류는 kit 에 없는 filePath 를 더 가지므로 「kit 에 있는데 zod 에 없는 칸」 쪽만 본다
type 빠진칸<K, Z> = Exclude<keyof K, keyof Z>;
type 입구이어주기<K> = Extract<z.infer<typeof scenarioLink>, { kind: K }>;
({}) satisfies Record<
  | 빠진칸<Extract<ScenarioPart, { kind: 'case' }>, Extract<z.infer<typeof scenarioPart>, { kind: 'case' }>>
  // service 는 admin 이 baseUrl 로 풀어 보낸다 — 러너는 안 받는다
  | Exclude<빠진칸<Extract<ScenarioPart, { kind: 'api' }>, Extract<z.infer<typeof scenarioPart>, { kind: 'api' }>>, 'service'>
  | 빠진칸<Extract<ScenarioLink, { kind: 'reuse' }>, 입구이어주기<'reuse'>>
  | 빠진칸<Extract<ScenarioLink, { kind: 'block' }>, 입구이어주기<'block'>>
  | 빠진칸<Extract<ScenarioLink, { kind: 'rewrite' }>, 입구이어주기<'rewrite'>>
  | 빠진칸<Extract<ScenarioLink, { kind: 'rewrite' }>['to'], 입구이어주기<'rewrite'>['to']>
  | 빠진칸<Extract<ScenarioLink, { kind: 'bind' }>, 입구이어주기<'bind'>>
  | 빠진칸<ScenarioResponseRef, z.infer<typeof responseRef>>,
  never
>;

// 조립 목록은 환경변수 하나로 넘긴다. 리눅스는 값 하나를 128KiB **바이트**로 자른다 — 넘으면 자식을 못 띄워 500 이 된다.
// 한글은 한 글자가 3바이트라 글자 수로 재면 빠져나간다. 절대 경로로 풀고 판 원문을 경로로 바꾼 뒤에 잰다
export const 목록상한 = 120_000;


export const scenarioRequest = z
  .object({
    runId: z.number().nullable(),
    // 사진 폴더 경로(runs/trial/<trialId>/)에 그대로 들어간다. UUID 가 아니면 ../ 로 빠져나갈 수 있다
    trialId: z.string().uuid().optional(),
    platform: z.enum(['desktop', 'mobile', 'android']),
    // 폰 연결이 시나리오에 하나라 요청에 한 벌이다. 뜻은 /execute 의 같은 칸과 같다 (SPEC 도메인/시나리오 §3.7 결정 16)
    app: 앱파일경로.optional(),
    udid: z.string().min(1).optional(),
    farmToken: 팜토큰.optional(),
    engine: z.literal('GAME').optional(),
    adminKey,
    baseUrl: z.string(),
    parts: z.array(scenarioPart).min(1),
    // 시나리오 제한 시간은 60분을 넘지 않는다 (SPEC 도메인/시나리오 §3.7 「동시성 · 시간」)
    timeoutMs: z.number().int().positive().max(3_600_000),
    // 서비스 지도가 본 DELETE 마다 한 줄이다. 자식 환경변수로 가므로 줄 수를 막는다 — 1000줄이면 약 60KB
    deleteStatuses: z
      .array(z.object({ host: z.string().max(255), path: z.string().max(2000), status: z.number().int().min(200).max(299) }))
      .max(1000)
      .optional(),
    recordHar,
    live,
    cdpUrl,
  })
  .refine((r) => r.runId !== null || r.trialId !== undefined, '시험 실행에는 trialId 가 있어야 한다')
  .refine(실제폰은모바일만, 실제폰은모바일만글)
  // 앱 단계의 Appium 연결과 폰 Chrome 연결이 한 폰을 같이 못 쓴다 — VISION 이 둘 중 하나를 거절한다
  .refine((r) => r.cdpUrl === undefined || !r.parts.some((p) => p.kind === 'case' && p.appStep === true), '디바이스 Chrome 시나리오(cdpUrl)에는 앱 · 게임 단계를 넣지 못한다')
  .superRefine((r, ctx) => {
    const 까닭 = 앱단계에못거는것(r.parts);
    if (까닭 !== undefined) ctx.addIssue({ code: 'custom', message: 까닭 });
  });

// 실행 묶음 전체를 끊는 일은 admin이 자기가 아는 historyId를 하나씩 부르는 것으로 한다.
// runId 단위 중단을 여기 두면 러너가 실행 묶음을 알아야 한다 (SPEC §5.2)
// 시나리오는 historyId 가 없어 정식 실행은 runId, 시험 실행은 trialId 로 지목한다 (SPEC 도메인/러너 §5.2 「시나리오 진행 · 중단」). 셋 중 하나만 받는다
export const abortRequest = z.union([
  z.strictObject({ historyId: z.number() }),
  z.strictObject({ scenarioRunId: z.number() }),
  z.strictObject({ scenarioTrialId: z.string() }),
]);
