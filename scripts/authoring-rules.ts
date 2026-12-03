// 작성 에이전트의 순수 판정 — 과금 안전핀·자식 인자·줄 프롬프트·서버 응답 판정. 껍데기(authoring-agent.ts)가 부른다
// authoring-agent.ts 가 478줄이 되어 나눴다 (2026-09-23)

import { type 권한설정, type 자료, 셸허용됐나 } from './authoring-assets.js';
import { 크레딧키검사, 크레딧키이름 } from './authoring-billing.js';
import { type 모델, 모델인자 } from './authoring-model.js';
import type { 계정줄, 어드민키줄 } from './authoring-accounts.js';
import type { API작성 } from './authoring-api.js';
import { type 대상 } from './authoring-reverse.js';

/** 설정 파일에서 우리가 보는 부분만. 나머지 키는 이 스크립트가 알 바가 아니다 */
export interface 설정 extends 권한설정 {
  apiKeyHelper?: string;
  env?: Record<string, string>;
}

/** 설정 하나와 그것이 어디서 왔는지. 어디서 걸렸는지를 사람에게 알려야 고칠 수 있다 */
export interface 설정자리 {
  어디: string;
  값: 설정;
}

/** 환경에 있으면 구독이 아니라 실비로 청구되는 것들 */
const 실비청구_환경변수 = [
  // OAuth 를 건너뛴다. 이틀에 $1,800 청구 사례가 있다 (anthropics/claude-code#37686)
  'ANTHROPIC_API_KEY',
  'ANTHROPIC_AUTH_TOKEN',
  // 구독이 아니라 AWS·GCP·Azure 계정에 청구된다
  'CLAUDE_CODE_USE_BEDROCK',
  'CLAUDE_CODE_USE_VERTEX',
  'CLAUDE_CODE_USE_FOUNDRY',
] as const;

/**
 * 돈이 새는 경로를 전부 모아 돌려준다. 빈 배열이면 구독 한도로 돈다.
 *
 * **환경변수만 보면 부족하다** — 설정 파일의 `apiKeyHelper` 와 `env` 블록은
 * `process.env` 에 안 보이는데 CLI 는 읽는다.
 *
 * **설정 파일도 한 곳이 아니다.** CLI 는 user·project·local 을 다 읽고,
 * 이 저장소 문서(`docs/SETUP.md`)가 직접 `.claude/settings.local.json` 의 `env` 를 쓰라고 가르친다.
 * 한 곳만 보면 **막힌 줄 알고 열려 있다** (2026-09-21 검토 지적).
 */
export function 과금위험(env: Record<string, string | undefined>, 설정들: 설정자리[]): string[] {
  const 걸린것: string[] = [];

  for (const 이름 of 실비청구_환경변수) {
    // 빈 문자열은 위험이 아니다 — `ANTHROPIC_API_KEY=` 로 지운 환경을 막으면 쓸 수가 없다
    if (env[이름]) 걸린것.push(이름);
  }

  for (const { 어디, 값 } of 설정들) {
    if (값.apiKeyHelper) 걸린것.push(`${어디} 설정의 apiKeyHelper`);

    for (const [이름, 값2] of Object.entries(값.env ?? {})) {
      // 환경변수 경로와 **같은 목록**을 본다. 접두사로만 거르면 3P 제공자 셋이 그대로 샌다
      if (값2 && (실비청구_환경변수 as readonly string[]).includes(이름)) {
        걸린것.push(`${어디} 설정의 env.${이름}`);
      }
    }
  }

  return 걸린것;
}

/**
 * `claude` 에 거는 인자. **과금 안전핀의 둘째 문이다.**
 *
 * `--bare` 를 절대 넣지 않는다 — 그 깃발은 OAuth 와 keychain 을 아예 안 읽고
 * `ANTHROPIC_API_KEY` 만 쓴다. 구독이 실비로 바뀐다.
 *
 * `--permission-mode acceptEdits` 가 없으면 **쓰기가 자동 거부되는데 종료 코드는 0** 이다
 * (2026-09-21 실측). 산출물 0 인데 성공으로 보고된다.
 *
 * **프롬프트는 여기 안 싣는다.** `--disallowedTools` 가 가변 인자라 **뒤따르는 것을 전부 삼킨다** —
 * 프롬프트가 도구 이름 목록으로 먹혀 `Input must be provided...` 로 죽었다 (2026-09-21 실측).
 * 프롬프트는 stdin 으로 넘긴다. 셸 따옴표 문제도 같이 사라진다.
 *
 * `--add-dir` 로 자료를 받아 둔 임시 폴더를 연다. 작업 폴더 밖이라 안 열면 자식이 자료를 못 읽는다.
 * `더열폴더` 는 자식의 임시 자리(`TMPDIR` · `AUTHORING_GATE3_DIR`)다 — 팬아웃 보조가 거기 둔 맡은 줄 · 결과 파일을 못 읽어
 * R1 에서 셋이 다시 떴다(PRD-F9-14).
 * **`--add-dir` 도 가변 인자다** — 그래서 `--disallowedTools` 앞에 두고, 마지막은 여전히 `--disallowedTools` 다.
 * `Bash(git:*)`·`Bash(gh:*)` 처럼 **이름으로 막는 것은 실수 방지일 뿐**이다 — `/usr/bin/git`·`sh -c` 로 비껴간다.
 * 막는 것은 자격증명을 뺀 환경이다 (`authoring-chain` 의 `자식환경`).
 */
export function 클로드인자(폴더: string, 모델: 모델, ...더열폴더: string[]): string[] {
  const 막을것 = ['AskUserQuestion', 'Bash(git:*)', 'Bash(gh:*)'];
  // stream-json 은 턴마다 사용량을 내서 시간초과로 끊겨도 센다 (작성 §7 「토큰 사용량」). -p 와 쓰려면 --verbose 가 필수다
  return [
    '-p',
    ...모델인자(모델),
    '--output-format',
    'stream-json',
    '--verbose',
    '--permission-mode',
    'acceptEdits',
    '--add-dir',
    폴더,
    ...더열폴더,
    '--disallowedTools',
    ...막을것,
  ];
}

/**
 * 자식에 QA Hub 조회 도구(`/mcp`)를 붙인다 — 집기 응답에 일마다 열쇠(`mcpKey`)가 왔을 때만 (도메인/BTS 「열쇠 표」 · BTS-F4-02).
 * 기존 깃발은 그대로 두고 `--disallowedTools` 바로 앞에 끼운다 — 둘 다 가변 인자라 그 자리가 아니면 뒤 것을 삼킨다.
 * `-p` 는 허용 안 된 도구를 묻지 못하고 거절하므로 그 서버 도구를 같이 연다.
 * 열쇠는 인자에 싣지 않고 설정 파일(authoring-child `MCP설정쓰기`) 경로만 싣는다 — 다른 자리 자식이 `ps` 로 읽는다
 */
export function MCP붙이기(인자: string[], 설정파일: string | undefined): string[] {
  if (설정파일 === undefined) return 인자;
  const 자리 = 인자.indexOf('--disallowedTools');
  // 없으면 끼울 자리를 모른다 — 엉뚱한 자리에 끼우면 가변 인자가 폴더 · 도구 이름을 삼킨다
  if (자리 < 0) throw new Error('클로드인자에 --disallowedTools 가 없어 MCP 깃발을 끼울 자리가 없다');
  return [...인자.slice(0, 자리), '--mcp-config', 설정파일, '--allowedTools', 'mcp__qa-hub', ...인자.slice(자리)];
}

/** 그 설정 파일의 글 — 열쇠가 없으면 undefined */
export function MCP설정글(admin주소: string, 열쇠: string | undefined): string | undefined {
  if (열쇠 === undefined) return undefined;
  return JSON.stringify({ mcpServers: { 'qa-hub': { type: 'http', url: `${admin주소}/mcp`, headers: { Authorization: `Bearer ${열쇠}` } } } });
}

/**
 * `claude` 를 부르기 전에 봐야 할 것 전부. **순서가 계약이다** — 돈이 가장 앞이다.
 *
 * 순수 함수로 뽑아 둔 이유는 **순서를 검사가 붙잡게** 하기 위해서다.
 * 껍데기 안에 있으면 누가 `spawnSync` 를 과금 검사 위로 올려도 검사가 전부 초록이고,
 * **진짜 키가 있는 환경에서 그 요청이 실제로 나간다** (2026-09-21 검토 지적).
 */
export function 선행검사(입력: {
  env: Record<string, string | undefined>;
  설정들: 설정자리[];
}): string | null {
  const 위험 = 과금위험(입력.env, 입력.설정들);
  if (위험.length > 0) {
    return [
      '실비 청구로 도는 설정이 있다. 구독 한도로만 돈다는 전제가 깨진다.',
      `걸린 것: ${위험.join(' · ')}`,
      '그 값을 지우고 다시 실행해라.',
    ].join('\n');
  }
  const 크레딧 = 크레딧키검사(입력.env[크레딧키이름]);
  if (크레딧 !== null) return 크레딧;

  // 토큰을 묻기 **전에** 본다. 물어 놓고 「사실 못 돈다」고 하면 그 입력이 헛것이 된다
  if (!셸허용됐나(입력.설정들)) {
    return [
      '자식 세션이 셸 명령을 못 돈다. 피그마를 못 읽고 관문도 못 돌아 한도만 쓰고 멈춘다.',
      '~/.claude/settings.json 의 permissions.allow 에 Bash(*) 를 넣고 다시 실행해라 (docs/SETUP.md §8).',
    ].join('\n');
  }
  return null;
}

/** 줄에서 집어 온 한 건. 화면이 넣고 서버가 돌려주는 것 중 맥이 쓰는 칸만 */
export interface 집은것 {
  id: number;
  kind: 'AUTHOR' | 'RERUN' | 'MERGE' | 'EDIT' | 'NOTE' | 'PRD_DRAFT' | 'BUGFIX';
  sourceId?: number | null;
  /** 고치기 실행(EDIT · 원본이 EDIT 인 재실행)에만 온다 — 행의 params.edits 그대로. 모양은 authoring-edit 의 `편집들` 이 본다 (§3.6 「★ 케이스 고치기」) */
  edits?: unknown;
  /** 옛 행만 있다. 새 작성 요청은 자료로 온다 */
  specText?: string | null;
  prUrl?: string | null;
  /** 서비스의 케이스 영역 목록 — 서버가 비지 않을 때만 싣는다 */
  caseAreas?: { code: string; name: string }[];
  /** 이 행 자기 자료. 재실행 행은 비어 있고 원본의 자료를 따로 읽는다 */
  assets?: 자료[];
  /** 요청한 사람의 표시 이름(행의 requested_by_name) — 자식 환경 PLATFORM_APPIUM_REQUESTED_BY 로 넘겨 VISION 에 보인다 (러너 §5.2 "요청한 사람 · 용도") */
  requestedByName?: string;
  /** 피그마 자료가 있을 때만 온다. **자식 환경에만** 넘기고 어디에도 안 찍는다 */
  figmaToken?: string;
  /** 대조 행이면 온다 — 대상 서버와 테스트 계정 (도메인/작성 §7). 피그마 토큰과 같은 규칙: 자식 환경에만 */
  target?: 대상;
  /**
   * 역할별 계정 — 대조 행 · 값을 채운 보류가 있는 머지 · 반영 행(화면이 맞음 포함)에만 온다 (도메인/작성 §7 · §3.6 「★ 역할별 계정」).
   * **이것이 있다고 대조가 아니다** — 역방향은 `target` 으로만 가른다. 자식 · 3회 실행 환경에만 넘기고 비밀번호는 모두 가린다
   */
  accounts?: 계정줄[];
  /** 그 줄에 키가 있을 때 — 앱 · 게임은 앱 줄, 웹은 계정을 선택한 줄, API 는 대상 서버 줄의 어드민 키 (도메인/작성 §7 claim). 자식 · 돌려 보기 환경에만 넘기고 값은 비밀번호처럼 가린다 */
  adminKey?: 어드민키줄;
  /** 게임 애플리케이션만 — 'windows' 면 PC 게임이다. 집을 때의 애플리케이션 값 (도메인/작성 §7 claim · 게임 §3.10 「윈도우 PC」 「작성」) */
  gamePlatform?: 'android' | 'windows';
  /** PC 게임의 지원 패드('ps5' · 'ps4' · 'switch' · 'xbox') — 자식 프롬프트의 버튼 그림 · 패드 조작 케이스 선언에 쓴다. PC 게임이 아니면 [] */
  gamePads?: string[];
  /** 게임 애플리케이션이고 코드 저장소가 있을 때만 — 에이전트가 자료 폴더에 받아 두고 자식이 가이드와 맞춰 본다 (도메인/작성 §7 claim · §3.6 「가이드와 게임 코드 맞춰 보기」) */
  codeRepos?: { name: string; url: string }[];
  /** 이어서 작성이면 이어받은 중단 요청 (도메인/작성 §7 「이어하기」). 그 행의 보관 폴더를 넘겨받는다 */
  resumeFrom?: number | null;
  /** 남은 요구로 이어 작성한 원본 뿌리 (도메인/작성 §3.6 「★ 원장」). 작성 요청에만 온다 — 재실행 · 이어서 작성은 원본 상세에서 읽는다 */
  continueFrom?: number | null;
  /** 반영 행이고 보류 입력이 있을 때만 온다 — 모양은 authoring-held-apply 의 `보류있나` 가 본다 (§3.6 「★ 보류 케이스」) */
  held?: unknown;
  /** 행의 params 그대로 — 반영 요청(`prdApply`)인지 본다. 재실행 · 이어서 작성 행에는 서버가 원본 것을 물려 둔다 (§7 「표준 기획서 통로」) */
  params?: unknown;
  /** 받는 줄은 도메인/BTS 「열쇠 표」 — 작성 · 그 재실행은 늘, 초안 · 노트 · 수정은 BTS 이은 프로젝트만. 자식이 Test Commander 조회 도구를 쓰는 일마다 열쇠(mcj_). 자식 인자에만 싣고 어디에도 안 찍는다 */
  mcpKey?: string;
  /** 프로젝트 노트 일(NOTE · 원본이 NOTE 인 재실행)에만 온다 — 모양은 authoring-note-prompt 의 `노트일인가` 가 본다 (도메인/BTS 「맥락 — 프로젝트 노트」) */
  note?: unknown;
  /** PRD 초안 일(PRD_DRAFT)에만 온다 — 모양은 authoring-draft-prompt 의 `초안일인가` 가 본다 (도메인/BTS 「PRD 초안 → 결정 필요」) */
  draft?: unknown;
  /** 수정 AI 일(BUGFIX)에만 온다 — 모양은 authoring-bugfix-prompt 의 `수정일인가` 가 본다 (도메인/BTS 「수정 AI」) */
  bugfix?: unknown;
  /** 반영 행에만 온다 — 원본의 겹침 결정 전부. 모양은 authoring-conflicts-io 의 `결정들` 이 본다 (§3.6 「★ 반영 때 겹침 검사」) */
  conflicts?: unknown;
  /**
   * 서버가 싣지 않는다 — API 애플리케이션 행의 `target` · `apiDoc` 을 에이전트가 `API떼기` 로 옮겨 담은 것 (도메인/API §3.8 「작성」).
   * 그때 `target` 은 지운다 — `target` 은 역방향 표지다
   */
  api?: API작성;
}

// 줄 프롬프트는 authoring-prompt.ts 로 뗐다 (2026-09-30 — 300줄). 부르는 쪽을 안 바꾸려고 다시 내보낸다
export { 줄프롬프트 } from './authoring-prompt.js';

/** 머지 요청을 실제로 칠 수 있나. 올릴 PR 주소가 없으면 할 일이 없다 */
export function 머지할수있나(것: { kind: 집은것['kind']; prUrl?: string | null }): boolean {
  return 것.kind === 'MERGE' && typeof 것.prUrl === 'string' && 것.prUrl !== '';
}

/** 에이전트가 admin 을 부를 주소. 서버 author 컨테이너는 compose 가 http://admin:3000 을 준다. 안 주면(맥) compose 의 기본 포트를 본다 */
export function admin주소(env: Record<string, string | undefined>): string {
  return env.PLATFORM_ADMIN_URL ?? 'http://localhost:3000';
}

/**
 * 그 주소로 에이전트 토큰을 보내도 되나. 막으면 사유를, 괜찮으면 `null`.
 *
 * **평문(`http://`)으로 남의 기계에 토큰을 보내면 사내망에 그대로 흐른다**
 * (2026-09-23 검토가 잡았다). 같은 기계(`localhost`·`127.0.0.1`)는 망을 안 타므로 예외다.
 */
export function 주소안전한가(주소: string): string | null {
  let 판: URL;
  try {
    판 = new URL(주소);
  } catch {
    return `PLATFORM_ADMIN_URL 이 주소 모양이 아니다: ${주소}`;
  }
  if (판.protocol === 'https:') return null;
  if (판.hostname === 'localhost' || 판.hostname === '127.0.0.1' || 판.hostname === '::1') return null;
  // 서버 컨테이너의 에이전트는 compose 망 안의 admin 을 부른다 — 망 밖으로 안 나간다.
  // 점 없는 이름 전부가 아니라 이 이름 하나만이다. `http://qaserver` 같은 사내 평문 주소는 막아야 한다
  if (판.hostname === 'admin') return null;
  return [
    `${주소} 는 평문(http)이다. 토큰이 망에 그대로 흐른다.`,
    'https 주소를 쓰거나, 같은 기계에서 띄웠으면 localhost 를 써라.',
  ].join('\n');
}

/**
 * 다시 물어도 소용없는 답인가.
 *
 * **거절은 기다린다고 안 풀린다.** 세션이 끊겼거나 등급이 모자란 것이고, 둘 다 사람이 손대야 한다.
 * 그런데 이 프로그램은 **사람이 없을 때 돈다** — 조용히 루프를 계속 돌면 요청마다 실패가 쌓이고
 * 아침에 와서 보면 줄 전체가 빨갛다. 그래서 그 자리에서 멈추고 왜인지 찍는다.
 * 서버가 잠깐 흔들린 것(5xx)은 다시 물어볼 만하므로 여기 안 넣는다.
 */
export function 거절인가(status: number): boolean {
  return status === 401 || status === 403;
}

/**
 * 집기 응답이 **진짜 집은 한 건**인가.
 *
 * **「204 가 아니면 집은 것」으로 가르면 안 된다** (2026-09-23 검토가 잡았다).
 * 서버가 500 을 내면 Fastify 가 오류 본문을 JSON 으로 실어 보내는데, 그것이
 * 「집은 한 건」으로 통과해 **번호가 `undefined` 인 채로 빈 기획서를 `claude` 에 먹인다.**
 * DB 가 죽어 있는 동안 그 짓을 **쉬지도 않고 반복**한다 — 이 저장소가 과금 안전핀에
 * 들인 공이 그 문 뒤에서 통째로 샌다.
 *
 * 그래서 **200 이고 번호가 숫자일 때만** 받는다.
 */
export function 집은것인가(status: number, 몸: unknown): 몸 is 집은것 {
  if (status !== 200 || 몸 === null || typeof 몸 !== 'object') return false;
  const id = (몸 as { id?: unknown }).id;
  return typeof id === 'number' && Number.isInteger(id);
}

/**
 * 다시 물어볼 만한 실패인가.
 *
 * **서버가 잠깐 죽었다고 맥까지 죽으면 안 된다** (2026-09-23 검토가 잡았다).
 * `docker compose restart` 한 번이나 네트워크가 잠깐 흔들린 것만으로 맥이 끝나는데,
 * **사람이 와서 다시 켤 때까지 아무도 못 되살린다.**
 * 밤새 켜 두는 프로그램이라는 전제와 정면으로 어긋난다.
 *
 * 던져서 끝내는 것은 **거절(401·403)뿐**이다 — 그것만이 기다린다고 안 풀린다.
 */
export function 기다렸다다시인가(status: number): boolean {
  return status >= 500;
}

/**
 * 「끝났다」 보고를 다시 보내기 전에 기다릴 시간(ms). 더 안 보내면 `null`.
 *
 * **보고 한 번을 잃으면 그 요청은 아무도 끝내지 않는 RUNNING 으로 영원히 남는다** (2026-09-23 한 바퀴 실측).
 * 40분 쉬던 서버 연결이 끊겨 있어 `fetch failed` 한 번에 보고가 사라졌다.
 * 끝없이 붙잡지도 않는다 — 밤새 도는 줄이 한 건에 묶이면 뒤의 요청이 전부 선다.
 */
export function 보고간격(시도: number): number | null {
  const 간격들 = [2_000, 5_000, 15_000, 30_000, 60_000];
  return 간격들[시도] ?? null;
}
