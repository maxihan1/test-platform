import { defineConfig, devices } from '@playwright/test';

import { PC_PLATFORMS } from './packages/kit/src/types.js';

// /tests는 컨테이너에 읽기 전용으로 마운트되므로 산출물은 반드시 그 밖에 쌓아야 한다 (SPEC §9)
const testsDir = process.env.PLATFORM_TESTS_DIR ?? './tests';
const artifactsDir = process.env.PLATFORM_ARTIFACTS_DIR ?? './artifacts';
// Playwright 는 시작할 때 출력 폴더를 통째로 지운다. 실행이 나란히 돌면 남의 trace 를 지우므로 러너가 실행마다 이름을 주고
// 끝나면 지운다. 워커도 이 파일을 다시 읽지만 환경값을 물려받아 같은 폴더를 본다. 사람이 직접 돌리면 예전처럼 한 폴더다 (도메인/러너 §5.2)
const outputDir = `${artifactsDir}/playwright/${process.env.PLATFORM_OUTPUT_ID ?? 'local'}`;
// 러너가 정식 실행에만 켠다. 단계 스크린샷이 이미 있어 화면 녹화 · 소스는 뺀다 (도메인/실행 §3.2 「trace」)
const trace = process.env.PLATFORM_TRACE === '1' ? { trace: { mode: 'on', snapshots: true, screenshots: false, sources: false } as const } : {};
// 러너가 테스트 모드(장면 열쇠가 온 케이스 테스트 실행 · E2E 시험 실행)에만 준다. 창이 뜨는지는 안 본다 — 장면을 웹에서 보며 따라가게 동작마다 쉰다 (도메인/러너 §5.2 「테스트 모드 — 실시간 장면」)
const slowMoMs = Number(process.env.PLATFORM_SLOW_MO);
const 늦추기 = slowMoMs > 0 ? { slowMo: slowMoMs } : {};
const slowMo = slowMoMs > 0 ? { launchOptions: 늦추기 } : {};
// 창을 띄우면 PC 창은 늘 같은 자리 · 크기로 연다. E2E 는 2026-11-03 부터 창 하나로 끝까지 돌지만(도메인/시나리오 §3.7 결정 3) 케이스가 직접 만드는 창은 새로 뜨고,
// Chromium 은 그냥 두면 새 창을 비켜 띄워 창이 여러 개로 보였다 — 같은 자리에 뜨면 한 창이 이어지는 것처럼 보인다(2026-10-29 사용자). 모바일은 WebKit 이라 Chromium 인자를 안 넘긴다.
// project 의 launchOptions 는 위 것을 통째로 덮으므로 slowMo 도 같이 싣는다
const pc창 = process.env.PLATFORM_HEADED === '1'
  ? { launchOptions: { ...늦추기, args: ['--window-position=40,40', '--window-size=1280,800'] } }
  : {};
// 성능 시나리오 녹화 — 러너가 recordHar 요청에만 파일 경로를 준다. 없으면 아무것도 더하지 않는다 (공통/3-공유계약 「성능 테스트 타입」)
const recordHar = process.env.PLATFORM_RECORD_HAR
  ? { contextOptions: { recordHar: { path: process.env.PLATFORM_RECORD_HAR, content: 'embed' as const } } }
  : {};

export default defineConfig({
  testDir: testsDir,
  outputDir,
  // 테스트 실행기 없이 돈 실행(작성 실행 확인 · 손으로 실행)은 kit 이 케이스 회차 출력 폴더에 사진 · Fail 기록을 둔다.
  // 통과한 회차 폴더는 Playwright 가 지워 기록이 쌓이지 않게 한다. 테스트 실행기 실행은 리포터가 trace 를 옮겨야 해서 그대로 둔다 (도메인/작성 §3.6 "Fail 기록")
  preserveOutput: process.env.PLATFORM_HISTORY_ID === undefined ? 'failures-only' : 'always',
  // 케이스 1건 = Playwright 프로세스 1개. 동시 실행은 Execution의 동시성(2)으로만 제어한다 (SPEC §5.2)
  workers: 1,
  // 자동 재시도를 쓰지 않는다. 실패를 가려서 초록불을 만드는 것과, 불안정한지 보려고 일부러
  // 여러 번 돌리는 것은 다른 일이다. 여러 번 돌리는 쪽은 실행 요청의 repeat 가 맡는다.
  // 켜려면 SPEC §5.2 의 그 문장을 먼저 고친다
  retries: 0,
  reporter: 'line',
  // 결과 json 의 config.metadata 에 실린다. 작성 에이전트가 끝 3회를 느린 망으로 돌렸는지 이것으로 본다 (도메인/작성 §3.6 「느린 망」)
  metadata: { slowApi: process.env.PLATFORM_SLOW_API === '1' },
  // 러너가 실행마다 PLATFORM_BASE_URL 로 넘긴다. 한 번 정하는 설정이 아니라 실행마다 바뀌는 값이다 (§5.2)
  // 내 컴퓨터 러너(npm run runner:local)만 창을 띄운다. 컨테이너 러너는 이 값이 없어 그대로 headless 다
  use: { baseURL: process.env.PLATFORM_BASE_URL, ...(process.env.PLATFORM_HEADED === '1' ? { headless: false } : {}), ...slowMo, ...trace, ...recordHar },
  projects: [
    // 이름이 Platform 타입 값과 철자까지 같아야 한다. 러너가 그대로 --project 인자로 넘긴다
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...pc창 } },
    { name: 'mobile', use: { ...devices['iPhone 14'] } },
    // 브라우저를 안 띄운다 — kit 이 Appium 으로 폰에 붙는다 (SPEC 도메인/러너 §5.2)
    // 기다림은 단계마다 조건 기반이고 이건 케이스 전체 상한이다. 앱은 화면 여럿을 지나 정상으로도 30초를 넘긴다 (§5.2 「앱 실행」).
    // 러너가 프로세스째 끊는 timeoutMs(기본 5분)보다 짧아야 kit 이 Appium 연결을 닫고 결과를 남긴다
    { name: 'android', timeout: 120_000 },
    // 윈도우 PC 게임 — 브라우저 없이 kit 이 VISION 에 게임을 켜고 붙는다. 패드마다 프로젝트 하나다 (도메인/러너 §5.2 「윈도우 PC 게임 항목」).
    // 한도는 10분이다. 게임은 지기 · 웨이브처럼 실시간으로 기다리는 케이스가 많아 2분에 끊겼다(2026-11-30 사용자 · 정식 실행 21244)
    ...PC_PLATFORMS.map((name) => ({ name, timeout: 600_000 })),
  ],
});
