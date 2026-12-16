// 맥이 들고 다니는 에이전트 토큰 — 파일 자리 · 모양 · 읽기 · 한 번 묻고 저장 · /api/auth/me 풀기 (SPEC 도메인/인증 §7)
// 비밀번호를 켤 때마다 치던 것을 대신한다 (2026-09-23). 운영체제 키체인을 안 쓴다 — 윈도우에서도 같은 방식이어야 한다

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';

import { 제외경로정리 } from '../apps/admin/src/settings/rules.js';

/** 홈 아래 한 곳. 저장소 밖이라 커밋에 섞일 일이 없다 */
export function 토큰자리(집: string): string {
  return join(집, '.test-platform', 'agent-token');
}

/** 서버가 주는 모양만 받는다 — 엉뚱한 값(비밀번호 등)을 서버에 들고 가지 않게 */
export function 토큰모양인가(값: string): boolean {
  return /^tpa_[A-Za-z0-9_-]{43}$/.test(값);
}

/** 파일이 없으면 `null`. 있는데 모양이 아니면 그 자리를 알려 주며 던진다 */
export function 토큰읽기(자리: string): string | null {
  if (!existsSync(자리)) return null;
  const 값 = readFileSync(자리, 'utf8').trim();
  if (!토큰모양인가(값)) {
    throw new Error(`${자리} 의 값이 에이전트 토큰 형태가 아니다. 그 파일을 삭제하고 다시 켜면 다시 묻는다.`);
  }
  return 값;
}

/**
 * 어느 토큰을 쓸까. **서버 컨테이너는 `.env` 의 `AUTHORING_AGENT_TOKEN`**, 맥은 홈 폴더 파일이다 (SPEC 도메인/인증 §7).
 * 둘 다 없으면 `null` — 맥이면 그때 한 번 묻는다. 환경값은 파일에 옮겨 적지 않는다 — 열쇠가 두 곳이 된다
 */
export function 토큰고르기(
  env: Record<string, string | undefined>,
  파일값: string | null,
): { 토큰: string; 어디: '환경' | '파일' } | null {
  const 환경값 = env.AUTHORING_AGENT_TOKEN ?? '';
  if (환경값 !== '') {
    if (!토큰모양인가(환경값)) {
      throw new Error('AUTHORING_AGENT_TOKEN 이 에이전트 토큰 모양이 아니다 (tpa_ 로 시작한다). 설정 화면에서 발급한 값을 넣어라.');
    }
    return { 토큰: 환경값, 어디: '환경' };
  }
  return 파일값 === null ? null : { 토큰: 파일값, 어디: '파일' };
}

/**
 * 본인만 읽게 저장한다. `mode` 는 **새로 만들 때만** 걸리므로 이미 있던 파일은 따로 좁힌다.
 * 윈도우는 이 권한 비트를 무시한다 — 사용자 프로필 폴더의 기본 접근 권한에 기댄다 (docs/SETUP.md §8)
 */
export function 토큰저장(자리: string, 토큰: string): void {
  mkdirSync(dirname(자리), { recursive: true, mode: 0o700 });
  writeFileSync(자리, `${토큰}\n`, { mode: 0o600 });
  chmodSync(자리, 0o600);
}

/**
 * 터미널에서 한 번 묻는다. 글자가 화면에 안 찍히게 출력을 가로챈다 — 어깨너머로 보이고 터미널 기록에 남는다.
 * **파이프로 먹이는 것은 막는다** — 토큰을 다른 파일에 두고 흘려 넣는 길이 생기면 열쇠가 두 곳이 된다
 */
export async function 토큰묻기(): Promise<string> {
  if (process.stdin.isTTY !== true) {
    throw new Error('에이전트 토큰은 처음 한 번 터미널에서 붙여넣는다. 파일이나 파이프로 먹이지 마라.');
  }
  const 물음 = '에이전트 토큰 (설정 > 계정 > 에이전트 토큰에서 발급): ';
  process.stdout.write(물음);

  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const 원래 = (rl as unknown as { _writeToOutput?: (글: string) => void })._writeToOutput;
  (rl as unknown as { _writeToOutput: (글: string) => void })._writeToOutput = (글: string) => {
    // 물음 자체는 그대로 두고 입력 글자만 지운다
    if (글.includes(물음)) 원래?.call(rl, 물음);
  };

  try {
    return (await new Promise<string>((resolve) => rl.question('', resolve))).trim();
  } finally {
    rl.close();
    process.stdout.write('\n');
  }
}

type 서버 = { env: string; baseUrl: string };

/** 폴더를 받았거나, 못 받은 까닭 */
export type 폴더자리 = { 폴더: string } | { 사유: string };

/**
 * 서비스 설정의 테스트 폴더(`testsDir`). **한 칸 이름만 받는다** — 자식 프롬프트에 `tests/<폴더>` 로 박히므로
 * `..`·`/` 가 섞이면 저장소 밖이나 남의 폴더를 가리킨다. 옛 서버라 칸이 없어도 여기서 사유가 된다
 */
function 폴더고르기(prefix: string, 값: unknown): 폴더자리 {
  if (typeof 값 === 'string' && /^[A-Za-z0-9._-]+$/.test(값) && 값 !== '.' && 값 !== '..') return { 폴더: 값 };
  return { 사유: `${prefix} 의 테스트 폴더 설정이 비었거나 한 칸 이름이 아니다 (설정 화면에서 수정한다)` };
}

/**
 * 서비스 설정의 훑지 않을 경로(`crawlExclude`). 값이 자식 프롬프트의 크롤러 명령줄에 들어가므로 설정 화면과 같은 규칙으로 한 번 더 거른다.
 * 틀리거나 없으면(옛 서버) 빈 목록 — 다 훑을 뿐 작성은 계속 간다 (SPEC 도메인/인증 §7 · #153)
 */
function 제외고르기(값: unknown): string[] {
  if (!Array.isArray(값) || !값.every((x): x is string => typeof x === 'string')) return [];
  const 정리 = 제외경로정리(값);
  if ('값' in 정리) return 정리.값;
  // 한 줄만 틀려도 목록을 버린다 — 조용히 다 훑으면 사람이 모르니 남긴다
  console.warn(`[작성] 훑지 않을 경로가 규칙에 안 맞아 버렸다(${정리.까닭}) — 이번 건은 다 훑는다`);
  return [];
}

/** 서비스 하나의 작성 설정 — 대상 서버 · 테스트 폴더 · 훑지 않을 경로 */
export interface 서비스설정 {
  서버들: 서버[];
  폴더: 폴더자리;
  제외: string[];
  /** 종류 「게임」 — 게임 첫 화면 통로가 실패해도 게임 절 · 게임 지도 · 창 기록 올리기를 붙인다 (도메인/게임 §3.10 「작성 — 한 바퀴」) */
  게임?: boolean;
  /** 「프로시저 작성」 스위치(me 의 procedureMode) — 켜졌으면 자식이 테스트 프로시저로 쓴다 (도메인/작성 §3.6 「★ 테스트 프로시저 작성」) */
  프로시저?: boolean;
  /** 애플리케이션 종류(me 의 kind) — PRD 초안 자식이 웹일 때만 브라우저로 화면을 연다 (도메인/BTS 「PRD 초안 → 결정 필요」). Android 앱 대조는 appium-cli 절을 받고 계정 없이도 간다 (작성 §3.6 「앱 · 게임 역방향」) */
  종류?: string;
}

/**
 * `/api/auth/me` 응답에서 작성 에이전트가 쓸 것. 모양이 틀렸거나 작성 쓰기 권한이 어디에도 없으면 사유 글.
 * 대상 서버와 테스트 폴더는 자식(tpx-author)이 입력으로 기대한다 — 둘 다 이 응답에 실려 온다. 새 통로가 필요 없다
 */
export function 나풀기(몸: unknown): { username: string; 서비스들: string[]; 설정표: Record<string, 서비스설정> } | string {
  const user = (몸 as { user?: unknown } | null)?.user as
    | {
        username?: unknown;
        role?: unknown;
        services?: { prefix: string; kind?: unknown; procedureMode?: unknown; envs?: 서버[]; testsDir?: unknown; crawlExclude?: unknown; permissions?: { authoring?: unknown } }[];
      }
    | undefined;
  if (user === undefined || typeof user.username !== 'string' || !Array.isArray(user.services)) {
    return '/api/auth/me 응답이 예상한 모양이 아니다. 서버 판이 맞는지 봐라.';
  }
  // 작성 에이전트 계정은 맡은 서비스에서 작성 쓰기 권한이 있는 member 다 (SPEC 도메인/작성 §3.6)
  if (user.role !== 'admin' && !user.services.some((s) => s.permissions?.authoring === 'write')) {
    return '이 계정은 어느 서비스에도 작성 쓰기 권한이 없어 줄을 집을 수 없다. 설정 > 계정에서 맡을 서비스의 작성 쓰기 권한을 켜라.';
  }
  // 작성 읽기만인 애플리케이션까지 실으면 그 줄은 집을 때마다 403 을 받는다
  const 맡은것 = user.role === 'admin' ? user.services : user.services.filter((s) => s.permissions?.authoring === 'write');
  return {
    username: user.username,
    서비스들: 맡은것.map((s) => s.prefix),
    설정표: Object.fromEntries(
      맡은것.map((s) => [s.prefix, { 서버들: s.envs ?? [], 폴더: 폴더고르기(s.prefix, s.testsDir), 제외: 제외고르기(s.crawlExclude), 게임: s.kind === 'GAME', ...(s.procedureMode === true && { 프로시저: true }), ...(typeof s.kind === 'string' && { 종류: s.kind }) }]),
    ),
  };
}

/**
 * 건을 가져갈 때 다시 읽은 me 로 그 서비스의 훑지 않을 경로와 「프로시저 작성」 스위치만 바꾼다(작성 §3.6 「프로시저 절 · 프로시저 번호」 — 스위치는 집을 때 값이다) — 설정을 바꾸면 에이전트를 다시 켜지 않아도 다음 건부터 먹는다.
 * 못 읽었거나 그 서비스가 빠졌으면 켤 때 것. 대상 서버 · 테스트 폴더는 켤 때 것 그대로다 (SPEC 도메인/인증 §7 · #153)
 */
export function 건설정(몸: unknown, 서비스: string, 켤때: 서비스설정): 서비스설정 {
  const 새것 = 나풀기(몸);
  const 그것 = typeof 새것 === 'string' ? undefined : 새것.설정표[서비스];
  return 그것 === undefined ? 켤때 : { ...켤때, 제외: 그것.제외, 프로시저: 그것.프로시저 };
}

/**
 * 거절(401·403)이 왜 왔나 — me 를 다시 읽어 가린다 (2026-12-07 BRPC 하나를 비활성으로 변경하자 실행 중이던 MDA · BRO 까지 중단됐다).
 * `빠짐` 그 애플리케이션만 빠졌다(비활성 · 배정 해제 · 작성 권한 해제) · `계정` me 도 거절되거나 작성 쓰기가 어디에도 없다 ·
 * `맡음` 지금은 맡고 있다(비활성을 바로 되돌렸거나 다른 문제) · `모름` me 를 못 읽었다(서버가 다시 뜨는 중일 수 있다)
 */
export async function 거절원인(읽기: () => Promise<unknown>, 서비스: string): Promise<'빠짐' | '계정' | '맡음' | '모름'> {
  try {
    const 새것 = 나풀기(await 읽기());
    if (typeof 새것 === 'string') return '계정';
    return 새것.서비스들.includes(서비스) ? '맡음' : '빠짐';
  } catch (err) {
    return err instanceof Error && err.message.includes('서버가 거절했다') ? '계정' : '모름';
  }
}

/**
 * 켠 뒤 새로 맡은 애플리케이션 줄을 연다 — 간격마다 me 를 다시 읽어 아직 줄이 없는 것만 `열기` 로 넘긴다.
 * 빠진 애플리케이션의 줄은 여기서 건드리지 않는다 — 다음 집기가 403 을 받고 스스로 닫는다(`거절원인`). 못 읽으면 까닭만 남기고 다음 차례에 다시 읽는다.
 * 줄이 던지며 끝나면 다음 차례에 다시 연다 — 켤 때 줄은 던지면 에이전트가 서서 다시 뜨는데, 나중 줄만 조용히 사라지면 안 된다
 * (SPEC 도메인/작성 §3.6 · 2026-10-25 GAME-F2-14 — 새 프로젝트를 배정해도 author 를 다시 켜야 가져갔다)
 */
export function 새줄보기(
  읽기: () => Promise<unknown>,
  도는것: Set<string>,
  열기: (서비스: string, 설정: 서비스설정) => Promise<void>,
  멈췄나: () => boolean,
  간격 = 60_000,
): void {
  setInterval(() => {
    if (멈췄나()) return;
    읽기().then(
      (몸) => {
        const 새것 = 나풀기(몸);
        if (typeof 새것 === 'string') {
          console.error(`[작성] 맡은 애플리케이션을 다시 못 풀었다: ${새것}`);
          return;
        }
        for (const 서비스 of 새것.서비스들) {
          if (멈췄나() || 도는것.has(서비스)) continue;
          도는것.add(서비스);
          열기(서비스, 새것.설정표[서비스]!).catch((err: unknown) => {
            도는것.delete(서비스);
            console.error(`[작성] ${서비스} 줄이 멈췄다 — 다음 차례에 다시 연다: ${err instanceof Error ? err.message : String(err)}`);
          });
        }
      },
      (err: unknown) => console.error(`[작성] 맡은 애플리케이션을 다시 못 읽었다: ${err instanceof Error ? err.message : String(err)}`),
    );
  }, 간격).unref();
}
