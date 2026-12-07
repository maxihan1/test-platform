// 게임 화면 파일 열쇠의 무늬(`game:*` 장면 · 이름 안 `:n`)와 요소가 든 위 창 — 같은 화면인가 · 확인했나를 가른다 (도메인/작성 §3.6 「세는 방식」)
// authoring-crawl-rules.ts 가 300줄을 넘어 떼어 냈다. 견주는 함수는 거기 `틀닿나`(같은 화면) · `틀덮나`(확인했나) · `틀케이스` 다

// 무늬인 틀만 담는다 — 웹 주소 · 앱 열쇠 · 무늬 없는 게임 열쇠까지 담으면 오래 도는 admin 에서 끝없이 는다
const 무늬들 = new Map<string, RegExp>();

const 글자로 = (글: string): string => 글.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 뒤에 글자(한글 포함) · 숫자가 붙은 `:n` 은 이름의 일부다(`Gate:north` · `Rank:n위`)
const 번호자리 = /:n(?![\p{L}\p{N}_])/u;

/**
 * 화면 파일 틀이 무늬면 찾은 화면 열쇠에 맞춰 볼 정규식, 아니면 null(글자가 같아야 한다).
 * 장면 자리 `*` 는 아무 장면 하나, 이름 안 `:n` 은 숫자 하나 이상이다.
 * 장면 첫 화면(`game:<장면>`)과 장소(`…/zone:…`)는 무늬로 읽지 않는다 — 장면 하나 · 구역 하나가 그 화면이다.
 * Commander 가 혼자 숫자 · 장면을 무시하면 `Window 1` · `Window 2` 같은 다른 창이 뭉개진다 — 케이스가 표시한 자리만 넓힌다
 */
export function 게임무늬(파일틀: string): RegExp | null {
  const 있던 = 무늬들.get(파일틀);
  if (있던 !== undefined) return 있던;
  const m = /^game:([^/]+)(\/.+)$/.exec(파일틀);
  if (m === null || m[2]!.includes('/zone:') || (m[1] !== '*' && !번호자리.test(m[2]!))) return null;
  const 경로 = m[2]!.split(new RegExp(번호자리.source, 'gu')).map(글자로).join('\\d+');
  const 무늬 = new RegExp(`^game:${m[1] === '*' ? '[^/]+' : 글자로(m[1]!)}${경로}$`, 'u');
  무늬들.set(파일틀, 무늬);
  return 무늬;
}

/**
 * 화면 파일 틀과 그 위 창들(가까운 것부터) — 케이스가 창 안 요소를 읽으면 그 창도 들른 것이다(2026-11-23 사용자).
 * 장면 바로 아래 한 단계(`game:<장면>/<캔버스 · HUD 뿌리>`)와 장면 첫 화면은 넣지 않는다 — 글자 하나 읽고 장면 UI 전체를 덮지 않게.
 * 장소(`zone:` 마디)가 든 틀은 자기만이다
 */
function 덮는후보들(파일틀: string): string[] {
  const m = /^(game:[^/]+)\/(.+)$/.exec(파일틀);
  if (m === null || /(^|\/)zone:/.test(m[2]!)) return [파일틀];
  const 마디 = m[2]!.split('/');
  return [파일틀, ...마디.slice(0, -1).map((_, i) => `${m[1]}/${마디.slice(0, 마디.length - 1 - i).join('/')}`).filter((c) => c.split('/').length > 2)];
}

const 맞나 = (후보: string, 찾은틀: string): boolean => 후보 === 찾은틀 || 게임무늬(후보)?.test(찾은틀) === true;

/** 같은 화면인가 — 찾은 게임 화면 열쇠가 화면 파일 틀들 가운데 무늬 하나에 맞나. 게임 열쇠가 아니면 늘 아니다(바뀐 화면 케이스 · E2E 추천) */
export function 게임무늬닿나(틀: string, 파일틀: Iterable<string>): boolean {
  if (!틀.startsWith('game:')) return false;
  for (const f of 파일틀) if (게임무늬(f)?.test(틀) === true) return true;
  return false;
}

/** 같은 화면인가 — 찾은 게임 화면 열쇠에 무늬로 맞는 화면 파일 틀의 케이스. 같은 글자의 틀은 부르는 쪽이 따로 모은다 */
export function 게임무늬케이스(틀: string, 지도: ReadonlyMap<string, readonly string[]>): string[] {
  if (!틀.startsWith('game:')) return [];
  return [...지도].filter(([k]) => k !== 틀 && 게임무늬(k)?.test(틀) === true).flatMap(([, v]) => v);
}

/** 확인했나 — 찾은 게임 화면 열쇠가 화면 파일 틀들(무늬 · 요소가 든 위 창 포함)에 덮이나(미검증 셈 · 덮음 표시 · 호환성 커버리지) */
export function 게임틀덮나(틀: string, 파일틀: Iterable<string>): boolean {
  if (!틀.startsWith('game:')) return false;
  for (const f of 파일틀) if (덮는후보들(f).some((c) => 맞나(c, 틀))) return true;
  return false;
}

// 창 기록(control-cli crawl 의 `<번호>.yml`)의 본문. 맨 앞 `#` 줄 뒤, 작성 AI 가 덧붙인 `## 정리` 앞이다. 본문 줄은 글자 · 버튼이거나 그런 것이 둘 이상으로 나뉘는 자리다.
// PC 에서 온 기록은 줄 끝이 \r\n 일 수 있다
const 본문줄들 = (기록: string): string[] => {
  const 줄들 = 기록.split(/\r?\n/).map((l) => l.trimEnd());
  const 끝 = 줄들.findIndex((l) => l.startsWith('## 정리'));
  return (끝 === -1 ? 줄들 : 줄들.slice(0, 끝)).filter((l) => /^\s*- /.test(l));
};

/**
 * 화면이 아닌 창인가. 본문 줄이 하나도 없다. 크롤은 버튼을 누른 뒤 새로 생긴 오브젝트를 다 창으로 적어서
 * 장면이 바뀌며 생긴 WindZone · 고른 탭 강조 그림처럼 글자 · 버튼이 없는 것도 창 기록이 된다 (작성-결정 §3.6 "세는 방식")
 */
export const 빈창인가 = (기록: string): boolean => 본문줄들(기록).length === 0;

/**
 * 장면 첫 화면 기록에 든 뿌리 오브젝트 이름. 맨 앞 줄의 이름 주소와 경로 주소(`/뿌리/…`)의 첫 마디이고 같은 이름 형제 순번은 뗀다.
 * 주소가 없는 옛 기록(2026-11-20 전 crawl)은 비어서 `*` 화면 파일이 그 장면 첫 화면을 지나지 않는다
 */
export function 장면뿌리들(기록: string): Set<string> {
  const 모음 = new Set<string>();
  for (const l of 본문줄들(기록)) {
    const 주소 = /\[주소=(.+)\]$/.exec(l)?.[1];
    if (주소 === undefined) continue;
    if (주소.startsWith('/')) 모음.add(주소.slice(1).split('/')[0]!.replace(/\[\d+\]$/, ''));
    else if (l.startsWith('- ')) 모음.add(주소);
  }
  return 모음;
}

/**
 * 화면 파일 틀이 지나는 장면 첫 화면. 호환성만 쓴다(미검증 셈은 장면 첫 화면을 안 덮는다, 2026-12-07 사용자).
 * 장면이 적힌 틀은 그 장면, `*` 틀은 장면 첫 화면 기록에 틀의 첫 마디가 뿌리로 있는 장면이다(첫 마디 안 `:n` 은 숫자 아무거나). 찾은 화면에 있는 것만 낸다.
 * 장소 틀(`…/zone:…`)은 장면 첫 화면을 지나지 않는다. 장소는 장소 줄로 따로 센다.
 * ponytail: `*` 는 같은 뿌리가 있는 장면을 다 지난 것으로 본다(HUD 를 같이 쓰는 튜토리얼 장면도). 장면이 갈려 문제가 되면 화면 파일이 장면을 적는다
 */
export function 지나는장면첫화면(파일틀: string, 찾은: ReadonlySet<string>, 장면뿌리: ReadonlyMap<string, ReadonlySet<string>>): string[] {
  const m = /^game:([^/]+)\/([^/]+)/.exec(파일틀);
  if (m === null || m[2]!.startsWith('zone:')) return [];
  if (m[1] !== '*') return 찾은.has(`game:${m[1]}`) ? [`game:${m[1]}`] : [];
  const 뿌리무늬 = new RegExp(`^${m[2]!.split(new RegExp(번호자리.source, 'gu')).map(글자로).join('\\d+')}$`, 'u');
  return [...장면뿌리].filter(([k, 뿌리]) => 찾은.has(k) && [...뿌리].some((r) => 뿌리무늬.test(r))).map(([k]) => k);
}

/** 화면 파일 틀(무늬 · 요소일 수 있다)이 덮는 찾은 화면 열쇠들 — 호환성이 게임 화면 주소 · 여는 주소 대신 이것을 화면으로 센다 */
export function 닿는찾은화면(파일틀: string, 찾은: ReadonlySet<string>): string[] {
  const 모음 = new Set<string>();
  for (const c of 덮는후보들(파일틀)) {
    if (찾은.has(c)) 모음.add(c);
    const 무늬 = 게임무늬(c);
    if (무늬 !== null) for (const k of 찾은) if (무늬.test(k)) 모음.add(k);
  }
  return [...모음];
}
