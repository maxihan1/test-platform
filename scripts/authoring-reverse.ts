// 역방향 작성의 에이전트 쪽 순수 판정 — 집을 때 재대조 · 자식 환경 · 차이 파일 · 비밀번호 원문 (도메인/작성 §3.6 「★ 역방향」)
// 껍데기(authoring-run · authoring-upload)가 부른다. 여기는 I/O 가 없다

import { dirname, join } from 'node:path';

/** 에이전트가 자료 폴더에 넣는 테스트가 이미 확인한 화면(같은 틀) 목록 — 화면만 요청의 크롤러 `--covered` 가 읽는다 */
export const 덮은파일이름 = 'covered.json';

/** 에이전트가 자료 폴더에 넣는 화면 ↔ 케이스 지도(같은 틀 → tcId 목록) — 크롤러 `--cases` 가 저장본이 바뀐 줄에 그 화면을 쓰는 케이스를 단다 (PRD-F6-04) */
export const 화면케이스파일이름 = 'screen-cases.json';

/** 집기 응답의 `target` (도메인/작성 §7). 대조 행이면 줄이 지워졌어도 오고 그때 서버·계정 칸이 null 이다 */
export interface 대상 {
  env: string;
  baseUrl: string | null;
  startUrl?: string | null;
  loginId?: string | null;
  loginPassword?: string | null;
  /** 「운영 서버」로 체크된 줄 — 서버가 계정을 비워 보낸다 (도메인/작성 §7 claim) */
  isProd?: boolean;
  /** 테스트를 안 만들 화면 틀 — 결정 목록에서 제외한 것과 이 요청에서 고르지 않은 것. 화면만 작성이 확인한 화면으로 본다 (§3.6 「제외한 화면」) */
  skipScreens?: unknown;
}

/**
 * 비밀번호가 이보다 짧으면 새는지 검사할 수 없다 — 짧은 글자는 아무 케이스 글에나 우연히 걸린다.
 * 그렇다고 문턱 아래를 안 보면 짧은 비밀번호는 검사 없이 나간다. 그래서 **돌리지 않는다** (2026-09-26 게이트 1)
 */
export const 비밀최소 = 4;

function 주소(글: unknown): URL | null {
  if (typeof 글 !== 'string') return null;
  try {
    const u = new URL(글);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u : null;
  } catch {
    return null;
  }
}

/**
 * 집을 때 다시 대조한다 — 만든 뒤 설정이 바뀔 수 있다 (§7 집기 ★). 막으면 사유, 아니면 null.
 * **사유에 계정 값을 싣지 않는다** — 사유는 화면과 서버 기록에 남는다.
 * Android 앱 · 게임(`앱`)은 계정이 없어도 된다 — 로그아웃 판만 훑는다 (§3.6 「앱 · 게임 역방향」 1). 계정이 있으면 비밀번호 길이는 웹과 같이 본다
 */
export function 대상점검(t: 대상 | undefined, 앱 = false): string | null {
  if (t === undefined) return null;
  // 계정이 빠졌다고 적으면 사람이 운영 줄에 계정을 다시 넣는다 — 이유를 먼저 말한다
  if (t.isProd === true) return `대상 서버 「${t.env}」 가 「운영 서버」로 체크돼 작성이 가지 않는다 — 다른 대상 서버로 새 요청을 넣어라`;
  const 서버 = 주소(t.baseUrl);
  if (서버 === null) return `대상 서버 「${t.env}」 줄이 없어졌거나 주소가 http·https 가 아니다 — 설정을 확인하고 새 요청으로 넣어라`;
  const 계정없음 = (t.loginId ?? '') === '' || (t.loginPassword ?? '') === '';
  if (계정없음 && !앱) {
    return `대상 서버 「${t.env}」 에 테스트 계정이 빠졌다 — 설정 > 서비스에서 넣고 새 요청으로 넣어라`;
  }
  if (!계정없음 && (t.loginPassword ?? '').length < 비밀최소) {
    return `테스트 계정 비밀번호가 ${비밀최소}자보다 짧아 올리는 글에 새는지 검사할 수 없다 — 더 긴 비밀번호로 바꿔라`;
  }
  if (t.startUrl !== null && t.startUrl !== undefined && 주소(t.startUrl)?.origin !== 서버.origin) {
    return '시작 주소가 대상 서버와 어긋난다(도메인·포트) — 설정이 바뀌었으면 새 요청으로 넣어라';
  }
  return null;
}

/** 자식에게 넘길 환경 변수. **값을 프롬프트·인자에 싣지 않는다** — 셸 글자에 끼우면 해석되고 `ps` 에 보인다 (§7 ★) */
export function 대상환경(t: 대상): Record<string, string> {
  return {
    TARGET_ENV: t.env,
    TARGET_BASE_URL: t.baseUrl ?? '',
    // 돌려 보기 명령 · Playwright 설정 · kit 계정 채우기는 이 이름만 읽는다 — 없으면 보조가 명령마다 손으로 붙이다 빠뜨려 상대 주소가 「Invalid URL」 (PRD-F14-01).
    // 주소가 없으면 빈 값을 싣지 않는다 — 설정된 것처럼 보여 같은 실패를 가린다
    ...(t.baseUrl ? { PLATFORM_BASE_URL: t.baseUrl } : {}),
    ...(t.startUrl ? { TARGET_START_URL: t.startUrl } : {}),
    TARGET_LOGIN_ID: t.loginId ?? '',
    TARGET_LOGIN_PASSWORD: t.loginPassword ?? '',
  };
}

/**
 * 줄 프롬프트에 덧붙이는 역방향 절. **계정 값은 싣지 않는다** — 환경 변수 이름만 알려 준다.
 * 절차의 정본은 `tpx-author` 스킬의 `references/reverse.md` 다. 여기는 그 파일을 열게 하고 이번 건의 자리만 준다
 */
export function 역방향절(입력: { 화면만: boolean; 산출물폴더: string; 요청번호: number; 제외?: readonly string[] }): string[] {
  const 크롤 = join(dirname(입력.산출물폴더), 'crawl');
  const 저장본 = join(dirname(입력.산출물폴더), 'kept', 'index.json');
  const 덮은파일 = join(dirname(입력.산출물폴더), 덮은파일이름);
  const 화면케이스 = join(dirname(입력.산출물폴더), 화면케이스파일이름);
  // 크롤러는 대조도 사이트 전체를 훑어 훑지 않을 경로를 둘 다 붙인다(PRD-F6-02). 값은 규칙으로 이미 걸렀지만 명령줄이라 작은따옴표로 한 겹 더 (§3.6 · #153)
  const 뺄 = 입력.제외 ?? [];
  return [
    '',
    '--- 역방향 ---',
    `이 요청은 작성 요청 ${String(입력.요청번호)} 이다.`,
    입력.화면만
      ? '이 요청은 **화면만**이다 — 기획서가 없다. 크롤러가 찾은 같은 사이트 화면 가운데 **PRD 에 아직 없는 화면만**(list.json 의 `덮음: true` 가 아닌 줄) 로그아웃과 로그인 역할마다(list.json 의 `상태`) 훑어 표준 기획서(항목 전부 확인 필요)로 옮기고, 그 항목으로 케이스(전부 미확정)를 만들어라.'
      : '이 요청은 **실제 화면과 대조**다 — 기획서가 말하는 화면과 그 「한 칸」만 훑어 실제 화면과 비교해 보고 차이마다 처리해라.',
    '- 절차는 tpx-author 스킬의 references/reverse.md 를 Read 로 열어 그대로 따라라.',
    '- 대상 서버·시작 주소·테스트 계정은 환경 변수 TARGET_ENV · TARGET_BASE_URL · TARGET_START_URL(없을 수 있다) · TARGET_LOGIN_ID · TARGET_LOGIN_PASSWORD 에 있다.',
    '- PLATFORM_BASE_URL 도 대상 서버 주소로 이미 있다 — 돌려 보기 명령과 playwright 는 앞에 붙이지 말고 그대로 불러라. 보조 프롬프트의 대상 서버 줄에도 이 이름을 적어라.',
    '- 계정 값을 글·명령 인자·출력에 펼치지 마라. 스크립트 안에서 process.env 로 읽어라.',
    // 역할 계정 — 자식이 PLATFORM_PARAMS 를 손으로 만들지 않게 kit 이 채운다 (§3.6 「★ 역할별 계정」)
    "- 역할 계정(관리자 등)은 환경 변수 PLATFORM_ACCOUNTS(JSON)에 있고 playwright 를 그대로 돌리면 kit 이 PLATFORM_BASE_URL 과 출처가 같은 줄의 계정으로 비밀값 칸을 채운다. 케이스는 `.meta({ secret: true, account: '<역할>' })` 로 역할을 단다. 필요한 역할 계정이 없으면 보류 케이스를 쓰지 말고 요구사항 표 「제외」에 `계정 미등록`(사유 칸 = 역할 이름)으로 적는다. 값을 출력 · 인자 · 파일에 쓰지 않는다.",
    `- 산출물 폴더는 \`${입력.산출물폴더}\` 다. 차이 목록은 diffs.json 으로 거기에 써라.`,
    // 산출물 폴더 옆이다 — 그 폴더의 파일은 에이전트가 읽어 올리므로 화면 기록을 섞지 않는다
    `- 본 화면은 \`${join(dirname(입력.산출물폴더), 'screens')}\` 에 화면마다 파일로 적고 대화에는 한 줄만 남겨라.`,
    // 화면 구조는 기계가 먼저 뽑는다 — AI 는 눌러 봐야 아는 「한 칸」만 연다 (§3.6 「★ 역방향」 크롤러 · 2026-10-04). 대조도 사이트 전체를 찍는다(PRD-F6-02)
    // 대조는 기획서 화면 주소도 시작점으로 준다 — 링크로 안 닿거나 상한에 잘려도 목록에 남는다(시작 주소는 폴더 상한이 안 걸린다)
    // 8분 — 크롤러 기본 10분이 명령 한 번 한도 10분과 같아 목록(list.json)을 쓰기 전에 끊겼다(14670 은 10분을 통째로 잃었다 · PRD-F14-10)
    `- 로그인 상태 파일을 만든 뒤 \`npx tsx scripts/authoring-crawl.ts "\${TARGET_START_URL:-$TARGET_BASE_URL}"${입력.화면만 ? '' : ' <기획서가 말하는 화면 주소들>'} --follow --minutes 8 --state <일반 회원 상태 파일> --login <로그인 스크립트> --keep ${저장본} --cases ${화면케이스}${입력.화면만 ? ` --covered ${덮은파일} --probe` : ''} --out ${크롤}${뺄.map((x) => ` --exclude '${x}'`).join('')}\` 을 한 번 돌려 첫 목록(list.json)을 받아라.`,
    // 역할마다 로그인해 훑는다 — 같은 화면도 관리자에게만 보이는 버튼이 있다 (PRD-F9-30)
    '- 크롤러는 PLATFORM_ACCOUNTS 의 역할마다(`일회용 · <동작>` 역할은 빼고 — 그 역할의 상태 파일이 없는 것이 맞다. 그 계정으로 손수 훑지 마라) 로그인 스크립트를 환경 변수 `CRAWL_ROLE`(역할) · `CRAWL_STATE`(쓸 상태 파일)로 돌려 그 역할로도 훑고, 로그아웃을 누르면 같은 식으로 다시 돌린다 — 그 스크립트가 CRAWL_ROLE 의 계정으로 로그인해 CRAWL_STATE 파일에 쓰는지 본다(reverse.md §2). 역할마다의 상태 파일은 크롤 폴더의 states.json 에 있다.',
    ...(입력.화면만
      ? [
          '- 목록에 `덮음: true` 인 화면은 테스트가 이미 확인한 화면이다 — 훑지 말고 항목 · 새 케이스도 만들지 마라. 훑을 화면이 하나도 없으면 아래 바뀐 화면 케이스만 하고, 표준 기획서 · 표 · 새 케이스는 쓰지 말고 결과 요약 역방향 줄에 「PRD 에 없는 화면 0」을 적고 끝내라.',
          // 크롤러가 실패해 손으로 만든 목록 · 「더 갈 곳」 주소에는 덮음 칸이 없다 — 같은 파일로 거른다 (2026-10-11 spec-review)
          `- 크롤러를 못 돌려 손으로 목록을 만들거나 「더 갈 곳」 주소를 더할 때도 \`${덮은파일}\`(테스트가 이미 확인한 화면의 같은 틀 목록 — 숫자 마디는 \`:n\`, 인자 없는 틀은 같은 경로에 인자가 붙은 주소도 덮는다)에 같은 틀이 있는 주소는 빼라.`,
        ]
      : ['- 크롤러는 사이트 전체를 찍지만 **AI 가 훑는 것은 기획서가 말하는 화면과 그 「한 칸」뿐이다** — list.json 에서 그 화면만 골라 훑어라.']),
    ...(뺄.length === 0
      ? []
      : [`- 서비스 설정의 훑지 않을 경로(뺄 경로): ${뺄.join(' · ')} — 크롤러가 열지 않는다. 목록에 없는 주소 중 이 경로와 그 아래(마디 경계 — 「/a」 는 「/a/b」 를 빼고 「/ab」 는 안 뺀다)는 「더 갈 곳」에도 적지 마라.`]),
    // 저장본은 에이전트가 넣어 준다(없을 수 있다 — 그러면 전부 새 화면) — 목록의 「같음」은 저장 기록을 가져다 쓴다 (2026-10-04)
    `- 목록에 \`저장본: 같음\` 인 화면은 \`${dirname(저장본)}/<저장기록>\` 을 화면 기록 폴더로 복사하고 다시 훑지 마라(tpx-author scan-fanout.md §2).`,
    // 저장본이 바뀐 화면을 쓰는 기존 케이스만 돌려 본다 — 크롤러가 그 줄에 케이스를 단다. 훑기 예산(30분)을 안 먹게 훑기 뒤다 (PRD-F6-04)
    '- 목록에 `케이스` 칸이 있는 줄은 저장본과 달라진 화면이고 그 칸의 기존 케이스가 그 화면을 쓴다 — 훑기를 마친 뒤(훑을 화면이 없어도) 표 · 표준 기획서보다 먼저 reverse.md 「바뀐 화면 케이스」대로 그 케이스만 돌려 보고 화면 구조가 바뀌어 깨진 것만 고쳐라.',
    '- 훑기는 **30분**까지다. 넘으면 더 훑지 말고 본 것까지로 케이스를 만들고 결과 요약에 「예산으로 멈춤」을 적어라.',
  ];
}

/** 차이 한 줄 (§7 `finish` 의 `result.diffs[]`) */
export interface 차이 {
  no: string;
  kind: 'DIFFERENT' | 'SCREEN_ONLY' | 'DOC_ONLY';
  where: string | null;
  doc: string | null;
  screen: string | null;
  tcId: string | null;
  marked: boolean;
  markError: string;
  /**
   * 표시 자리 — 자식이 적은 자료 번호 · 기획서 문장 · 피그마 노드. **서버로는 안 보낸다**(`보낼차이`).
   * 모양이 틀리면 null — 표시만 못 할 뿐 차이는 멀쩡하다
   */
  표시?: { asset: number | null; anchor: string | null; node: string | null };
}

const 문장상한 = 300;

function 표시자리(d: Record<string, unknown>): NonNullable<차이['표시']> {
  const asset = typeof d.asset === 'number' && Number.isSafeInteger(d.asset) && d.asset > 0 ? d.asset : null;
  const anchor = typeof d.anchor === 'string' && d.anchor.trim() !== '' ? d.anchor.slice(0, 문장상한) : null;
  // 피그마 노드는 12:34 · 12-34 둘 다 온다. 숫자 둘만 받는다 — 요청 본문에 그대로 실린다
  const 맞음 = typeof d.node === 'string' ? /^(\d{1,10})[:-](\d{1,10})$/.exec(d.node) : null;
  return { asset, anchor, node: 맞음 === null ? null : `${맞음[1]}:${맞음[2]}` };
}

/** 서버로 보낼 모양 — 표시 자리를 뺀다 (§7 `finish` 의 `result.diffs[]`) */
export function 보낼차이(diffs: 차이[]): Omit<차이, '표시'>[] {
  return diffs.map(({ 표시: _자리, ...나머지 }) => 나머지);
}

const 종류들 = new Set(['DIFFERENT', 'SCREEN_ONLY', 'DOC_ONLY']);
const 글상한 = 2000;
const 줄상한 = 500;

function 글칸(값: unknown): string | null {
  return typeof 값 === 'string' ? 값.slice(0, 글상한) : null;
}

/**
 * 자식이 쓴 차이 파일(`out/diffs.json`)을 좁혀 받는다. 파일이 없으면(`null`) 빈 목록.
 *
 * **서버가 모양을 안 본다**(2026-09-26 게이트 1) — 자식이 아무 키·거대한 글을 넣어도 막을 곳이 여기뿐이다.
 * 허용한 칸만 남기고 종류는 셋만. **표시는 ③-2 전까지 안 하므로 `marked` 는 에이전트가 거짓으로 박는다** —
 * 자식이 「표시했다」고 적어도 믿지 않는다
 */
export function 차이정리(글: string | null): { diffs: 차이[] } | { 사유: string } {
  if (글 === null) return { diffs: [] };
  let 값: unknown;
  try {
    값 = JSON.parse(글);
  } catch {
    return { 사유: '차이 목록 파일(diffs.json)이 JSON 이 아니다' };
  }
  if (!Array.isArray(값)) return { 사유: '차이 목록 파일(diffs.json)이 배열이 아니다' };
  if (값.length > 줄상한) return { 사유: `차이 목록이 ${줄상한}줄을 넘는다` };
  const diffs: 차이[] = [];
  for (const 줄 of 값) {
    if (typeof 줄 !== 'object' || 줄 === null || Array.isArray(줄)) return { 사유: '차이 목록에 객체가 아닌 줄이 있다' };
    const d = 줄 as Record<string, unknown>;
    const no = 글칸(d.no);
    if (no === null || no === '' || typeof d.kind !== 'string' || !종류들.has(d.kind)) {
      return { 사유: '차이 목록 줄에 번호(no)나 종류(kind)가 없거나 틀렸다' };
    }
    diffs.push({
      no,
      kind: d.kind as 차이['kind'],
      where: 글칸(d.where),
      doc: 글칸(d.doc),
      screen: 글칸(d.screen),
      tcId: 글칸(d.tcId),
      marked: false,
      markError: '표시는 아직 안 한다',
      표시: 표시자리(d),
    });
  }
  return { diffs };
}

/**
 * 글 어디에든 비밀번호 원문이 있나. 짧은 비밀번호는 집을 때 이미 걸렀다(`대상점검` · `계정점검`).
 * 목록은 `비밀번호들`(authoring-accounts)로 만든다 — 일반 회원 하나만 넘기면 역할 계정 비밀번호가 그대로 나간다
 */
export function 계정섞였나(글들: readonly string[], 비밀들: readonly string[]): boolean {
  return 비밀들.some((비밀) => 비밀 !== '' && 글들.some((글) => 글.includes(비밀)));
}

/** 가린 비밀번호 자리. 글자본과 워드 사본이 같은 표시를 써야 자식이 베낀 문장으로 원본 문단을 찾는다 */
export const 가림표 = '••••••';

/**
 * 비밀번호 원문을 가림표로 바꾼다 — 자식이 읽기 전에 기획서·앞 실행이 남긴 파일에서 먼저 가린다 (§3.6 「★ 역방향」).
 * JSON 에 이스케이프돼 적힌 형태(따옴표·역슬래시)도 같이 — diffs.json 이 그렇게 적는다. 목록 차례대로 가린다 — `비밀번호들` 이 긴 것부터 준다
 */
export function 비밀가리기(글: string, 비밀들: readonly string[]): string {
  return 비밀들.reduce((acc, 비밀) => {
    if (비밀 === '') return acc;
    const 이스케이프 = JSON.stringify(비밀).slice(1, -1);
    return acc.split(비밀).join(가림표).split(이스케이프).join(가림표);
  }, 글);
}

/**
 * 케이스(`.spec.ts`)·안내도 파일(`.page.ts`·`.component.ts`·`.helper.ts` — 로그인 칸 채우기가 옮겨 갈 수 있다)에 가림표가 남았으면 거절 이유 — 이어받은 실행은 앞 자식이 넣은 원문이 가려진 채 오고,
 * 그대로 두면 로그인 칸에 `••••••` 가 박힌 케이스가 검사를 지나 조용히 깨진다 (2026-09-29 검사). 표·차이는 기획서 문장을 옮길 수 있어 안 본다
 */
export function 가림표케이스(파일들: { 경로: string; 글: string }[]): string | null {
  const 남은 = 파일들.filter((f) => /\.(spec|page|component|helper)\.ts$/.test(f.경로) && f.글.includes(가림표)).map((f) => f.경로);
  if (남은.length === 0) return null;
  return `케이스 · 안내도 파일에 가린 비밀번호 표시(${가림표})가 남았다 — 계정은 params 비밀값 칸(실행 때 채운다)이나 process.env.TARGET_LOGIN_PASSWORD 로 바꿔라: ${남은.join(' · ')}`;
}

/** push 전에 올릴 글 전부를 본다 (§3.6 「남는 한계」 — 올릴 파일 · result(diffs) · 케이스 diff · PR 본문) */
export function 올리기전검사(
  글들: { 케이스: string[]; PR본문: string; 차이: string | null },
  비밀들: readonly string[],
): string | null {
  const 모두 = [...글들.케이스, 글들.PR본문, 글들.차이 ?? ''];
  return 계정섞였나(모두, 비밀들) ? '올릴 것에 테스트 계정 비밀번호가 들어 있다 — 올리지 않는다' : null;
}

/** 실패 사유가 화면·서버 기록으로 나가기 전에 거른다. 자식 stderr 나 도구 오류에 원문이 섞일 수 있다 */
export function 사유거르기(글: string, 비밀들: readonly string[]): string {
  return 계정섞였나([글], 비밀들) ? '실패 사유에 테스트 계정 비밀번호가 섞여 있어 가렸다 — 에이전트 기록을 봐라' : 글;
}

/**
 * 값 안의 글을 전부 모은다 — 되읽은 문서 구조 · 푼 차이 목록. **푼 값에서 찾아야 한다** —
 * 날 글자는 JSON 이스케이프(`\"` · `\u…`)로 따옴표·역슬래시가 든 비밀번호를 가린다 (2026-09-26 검사)
 */
export function 글모두(값: unknown): string[] {
  if (typeof 값 === 'string') return [값];
  if (Array.isArray(값)) return 값.flatMap(글모두);
  if (typeof 값 === 'object' && 값 !== null) return Object.values(값).flatMap(글모두);
  return [];
}

/**
 * pandoc 을 돌릴 환경. **부모 칸을 전부 지운다**(값 `undefined` 는 spawn 이 안 넘긴다) — 맥(자식 uid 없음)에서
 * `친다` 는 준 환경을 부모 위에 얹어서, 그냥 두면 에이전트 토큰·GitHub 자격증명이 믿을 수 없는 원고를 여는 도구에 간다.
 * PATH 만 남긴다 — 맥의 pandoc 은 /opt/homebrew/bin 에 있다
 */
export function 변환환경(
  부모: Record<string, string | undefined>,
  자리: { HOME: string; TMPDIR: string },
): Record<string, string | undefined> {
  const 지움 = Object.fromEntries(Object.keys(부모).map((키) => [키, undefined]));
  return { ...지움, PATH: 부모.PATH ?? '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', ...자리 };
}

/** `outputs` 통로 주소 (§7). 이름은 사람이 안 준 것이지만 퍼센트 인코딩한다 — `&` 가 다른 질의 칸으로 새지 않게 */
export function 산출물주소(
  id: number,
  서비스: string,
  이름: string,
  역할: 'MARKED' | 'REVERSE_SPEC',
  원본?: number,
): string {
  const 질의 = [
    `service=${encodeURIComponent(서비스)}`,
    `name=${encodeURIComponent(이름)}`,
    `role=${역할}`,
    ...(원본 === undefined ? [] : [`source=${String(원본)}`]),
  ];
  return `/api/authoring/requests/${String(id)}/outputs?${질의.join('&')}`;
}
