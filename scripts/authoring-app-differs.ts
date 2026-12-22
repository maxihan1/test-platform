// 기획서와 달라 Fail 인 케이스의 표시 — 작성 AI 가 결과 폴더 spec-differs.txt 에 tcId 한 줄씩 적는다. 앱 · 게임은 디바이스 돌려 보기 도중에 다시 안 돌리고, 웹 · API 는 [결함 판정]에 싣기만 한다(2026-12-20 AHI-F2-08).
// 앱은 기획서 비교 표(app-compare.json)에서 다름인 요구사항만 커버하는 케이스를 실행 명령이 spec-differs-compare.txt 에 같이 적는다(2026-12-09 사용자)
// 값 다름은 케이스를 고칠 일이 없는데 같은 Fail 3회차 규칙에 걸릴 때까지 매번 다시 돌았다(MTA 지난 작성 49건). 표시한 케이스는 다시 실행하지 않는다.
// 그 프로시저의 최종 확인이 남았으면 같이 한 번 돌지만 그 확인 문장 Fail 은 Fail 누적에 안 센다 (2026-12-07 사용자 · ARL D1 · D6)
// 수정한 뒤 같은 확인 문장이 또 Fail 한 케이스는 실행 명령이 spec-differs-refail.txt 에 적어 더 수정하지 않고 사용자에게 묻는다 (2026-12-18 사용자 · 작성-앱-배우기.md "네 가지 확인")

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join } from 'node:path';

import { 값꼬리떼기 } from './authoring-fail-step.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 못읽은이유들 } from './authoring-fail-why.js';
import { 백틱벗기기, 표읽기 } from './authoring-md-table.js';
import { 케이스조각들 } from './authoring-proc-pieces.js';
import { type 멈춘케이스, type 빨강줄, 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';
import { 옛칸읽기 } from './authoring-old-keys.js';

/** 결과 폴더의 표시 파일 — phone-split-off.txt 처럼 기록(.json) 이 아니라 돌린 기록으로 안 읽힌다 */
export const 다름이름 = 'spec-differs.txt';
export const 다름파일 = (결과폴더: string): string => join(결과폴더, 다름이름);
/** 실행 명령이 앱 기획서 비교 표에서 가려 적는 표시 파일. AI 가 적는 파일과 따로 둬 AI 의 줄을 덮지 않는다 */
export const 비교다름이름 = 'spec-differs-compare.txt';
const 비교다름파일 = (결과폴더: string): string => join(결과폴더, 비교다름이름);
/** 앞 작성이 정한 기획서와 다름 가운데 빌드 · 기획서 문장 · 케이스가 그대로라 이어받은 표시. 에이전트가 자식을 띄우기 전에 저장본으로 새로 쓴다(authoring-diff-carry) */
export const 이어받은다름이름 = 'spec-differs-carried.txt';
export const 이어받은다름파일 = (결과폴더: string): string => join(결과폴더, 이어받은다름이름);
/** 수정한 뒤 같은 확인 문장이 또 Fail 해 실행 명령이 적는 표시. 실행을 마칠 때마다 판정 줄로 다시 써서 AI 가 취소하지 못한다(또Fail적기) */
export const 또Fail다름이름 = 'spec-differs-refail.txt';
const 또Fail다름파일 = (결과폴더: string): string => join(결과폴더, 또Fail다름이름);

// 에이전트(root)도 끝낼 때 읽는다. 자식이 링크 · FIFO 로 바꿔 둔 파일은 따라가지 않는다
const 첫단어들 = (파일: string): string[] => (안전히읽기(dirname(파일), basename(파일), 4_000_000) ?? '').split('\n').map((줄) => 줄.trim().split(/\s+/)[0] ?? '').filter((t) => t !== '');

/** 표시한 tcId — AI 가 적은 것, 실행 명령이 비교 표에서 가린 것, 앞 작성에서 이어받은 것, 수정한 뒤 또 Fail 해 명령이 적은 것을 합친다. 한 줄에 하나고 첫 단어만 본다(뒤에 메모를 붙여도 된다). 파일이 없으면 빈 목록 */
export function 다름읽기(결과폴더: string): Set<string> {
  return new Set([...첫단어들(다름파일(결과폴더)), ...첫단어들(비교다름파일(결과폴더)), ...첫단어들(이어받은다름파일(결과폴더)), ...첫단어들(또Fail다름파일(결과폴더))]);
}

/** 앞 작성에서 이어받은 tcId */
export const 이어받은다름읽기 = (결과폴더: string): Set<string> => new Set(첫단어들(이어받은다름파일(결과폴더)));
/** 수정한 뒤 또 Fail 해 명령이 적은 tcId. 그 수가 완료 보고 result.trials.refailAsked 다 */
export const 또Fail읽기 = (결과폴더: string): Set<string> => new Set(첫단어들(또Fail다름파일(결과폴더)));

// 요구사항 번호 형태(공유 타입 PrdItem.reqId `<접두사>-REQ-<3자리>`) — 접두사로 docs/cases/<접두사>.md 를 찾는다
const 요구번호형태 = /^([A-Z][A-Z0-9]*)-REQ-\d{3}$/;
const tcId형태 = /^[A-Z][A-Z0-9]*-[A-Z]/;

/**
 * 비교 표에서 "다름"인 요구사항만 커버하는 tcId 와 그 요구사항들. 요구사항 표(`docs/cases/<접두사>.md`)의 출처 칸으로 잇는다.
 * 케이스 하나가 "같음" · "기획서에만" 요구사항도 커버하면 뺀다 — 그 Fail 이 기획서와 다름 때문인지 모른다. 보류 줄은 케이스가 없어 안 본다
 */
export function 비교다름들(비교글: string | null, 케이스표: (접두사: string) => string | null): Map<string, string[]> {
  let 항목: unknown;
  try {
    항목 = (JSON.parse(비교글 ?? 'null') as { 항목?: unknown } | null)?.항목;
  } catch {
    return new Map();
  }
  if (!Array.isArray(항목)) return new Map();
  const 다름 = new Set(항목.map((x: Record<string, unknown>) => 옛칸읽기(x)).flatMap((x: { 요구?: unknown; 종류?: unknown }) => (x?.종류 === '다름' && typeof x.요구 === 'string' && 요구번호형태.test(x.요구) ? [x.요구] : [])));
  const 출처들 = new Map<string, string[]>();
  for (const 접두사 of new Set([...다름].map((r) => 요구번호형태.exec(r)![1]!))) {
    const 표글 = 케이스표(접두사);
    if (표글 === null) continue;
    for (const 줄 of 표읽기(표글, '요구사항')) {
      const tcId = 백틱벗기기(줄['tcId'] ?? '');
      const 출처 = 줄['출처'] ?? '';
      if (!tcId형태.test(tcId) || 출처.includes('보류 — ')) continue;
      출처들.set(tcId, [...(출처들.get(tcId) ?? []), ...출처.split(/\s*·\s*/).filter((t) => 요구번호형태.test(t))]);
    }
  }
  return new Map([...출처들].filter(([, 요구들]) => 요구들.length > 0 && 요구들.every((r) => 다름.has(r))).map(([t, 요구들]) => [t, [...new Set(요구들)]]));
}

// 출처 칸 표시 — 이 줄의 기대 결과는 기획서가 아니라 점검 목록 · 보류 · 가짜 응답에서 왔다 (tpx-cases wording.md "출처 칸의 상태 표시")
const 표시밖줄: readonly [RegExp, string][] = [
  [/오류 추정 — /, '오류 추정 줄이다. 결과 요약 "오류 추정:" 줄에 싣는다'],
  [/보류 — /, '보류 줄이다'],
  [/모킹 — /, '모킹 줄이다'],
];

/** 케이스의 요구사항 표 출처 칸들 — 접두사마다 docs/cases/<접두사>.md 를 한 번만 읽는다 */
export function 출처읽개(트리: string): (tcId: string) => string[] {
  const 표들 = new Map<string, Record<string, string>[]>();
  return (tcId) => {
    const 접두사 = tcId.split('-')[0]!;
    if (!표들.has(접두사)) 표들.set(접두사, 표읽기(안전히읽기(join(트리, 'docs', 'cases'), `${접두사}.md`, 4_000_000) ?? '', '요구사항'));
    return 표들.get(접두사)!.filter((r) => 백틱벗기기(r['tcId'] ?? '') === tcId).map((r) => r['출처'] ?? '');
  };
}

const 케이스상한 = 4_000_000;

/**
 * 케이스가 아직 트리에 있나 묻는 함수. Fail 줄의 파일을 열어 그 안 케이스(프로시저는 cases, 옛 형태는 파일 하나)에 tcId 가 있는지 본다. 파일마다 한 번만 읽는다.
 * AI 가 케이스를 삭제하거나 번호를 변경해도 옛 Fail 줄은 기록에 남는다. 이것을 안 보면 없는 케이스가 [결함 판정]에 실린다. 파일 이름은 자식이 쓴 줄에서 오므로 tests 밖을 가리키면 없는 것으로 본다
 */
export function 케이스남았나개(트리: string): (파일: string, tcId: string) => boolean {
  const 표 = new Map<string, ReadonlySet<string>>();
  return (파일, tcId) => {
    if (!표.has(파일)) {
      const 글 = isAbsolute(파일) || 파일.split(/[\\/]/).includes('..') ? null : 안전히읽기(join(트리, 'tests'), 파일, 케이스상한);
      표.set(파일, new Set(글 === null ? [] : 케이스조각들(글).map((c) => c.tcId)));
    }
    return 표.get(파일)!.has(tcId);
  };
}

// 출처 칸의 요구사항 번호. 이번 작성이 옮긴 신규 항목은 서버 번호 전이라 임시 번호(`<접두사>-NEW-001`)로 적힌다
const 출처번호 = /[A-Z][A-Z0-9]*-(?:REQ|NEW)-\d{3}/g;
// 결함으로 보이는 동작 때문에 묻는 확인 필요 항목의 이유 앞 글자(도메인/작성-기획서 "확인 필요 이유")
// 앞뒤 띄어쓰기 · 전각 콜론 차이로 표시가 빠지지 않게 느슨하게 본다
const 결함이유 = /^\s*결함으로 보임\s*[:：]\s*\S/;

/**
 * 자료 폴더의 요구사항 가운데 근거가 모두 화면이고 아직 사람이 확정하지 않은 번호. 이번 옮기기 결과(out/prd.json)가 지금 버전(prd-current.json)보다 이긴다.
 * 옮기기 결과는 근거가 화면뿐이면 에이전트가 확인 필요로 올리니 상태를 보지 않는다(authoring-prd 옮긴것읽기). 자료 폴더가 없거나 파일이 깨졌으면 그 파일은 없는 것으로 본다.
 * 확인 필요 이유가 `결함으로 보임:` 으로 시작하는 항목은 빼지 않는다. 기대 결과가 그 항목 문장(정상이라면 어때야 하나)이고 Fail 을 [결함 판정]에 보내야 해서다(2026-12-20 사용자 · 점검 D8)
 */
export function 배운값만번호들(자료: string | undefined): Set<string> {
  const 표 = new Map<string, boolean>();
  for (const [이름, 상태봄] of [['prd-current.json', true], [join('out', 'prd.json'), false]] as const) {
    let 몸: unknown = null;
    try {
      몸 = 자료 ? JSON.parse(안전히읽기(자료, 이름, 8_000_000) ?? 'null') : null;
    } catch {
      // 깨진 파일은 빠른 검사가 따로 알린다. 여기서는 그 파일로 빼지 않을 뿐이다
    }
    const 항목들 = (몸 as { items?: unknown } | null)?.items;
    for (const x of Array.isArray(항목들) ? (항목들 as { reqId?: unknown; basis?: unknown; status?: unknown; checkReason?: unknown }[]) : []) {
      if (typeof x?.reqId !== 'string' || !Array.isArray(x.basis) || x.basis.length === 0) continue;
      const 결함 = typeof x.checkReason === 'string' && 결함이유.test(x.checkReason);
      표.set(x.reqId, !결함 && x.basis.every((b: { from?: unknown } | null) => b?.from === '화면') && (!상태봄 || x.status !== 'CONFIRMED'));
    }
  }
  return new Set([...표].filter(([, 배운값만]) => 배운값만).map(([번호]) => 번호));
}

/** 기준을 볼 판정 줄. 머리는 그 줄의 기록 종류(gate3-app · gate3-game)이고 Fail 이유를 어느 표로 읽을지 정한다 */
export type 기준줄 = Pick<빨강줄, '오류' | '이유'> & { 머리?: string };

const 기록종류: Record<string, keyof typeof 못읽은이유들> = { 'gate3-app': '앱', 'gate3-game': '게임' };
// 값 꼬리(값꼬리)의 화면 값이 빈 값(빈값인가 · 앱 이유 "값을 못 읽음")인 Fail 줄
const 빈화면꼬리 = / · 화면 (?:null|undefined|"\s*"|\[\])\)$/;

/**
 * 기획서와 다름 표시가 기준 밖인 이유. 기준 안이면 null. 기준은 정본 6-gates.md "Fail 을 가르는 순서" 3 — 가장 늦은 판정이 확인 문장 Fail(`검증 실패:` · 게임 미션은 앞에 `Error: `)이고 출처가 기획서 항목인 줄이다.
 * 네 가지 확인 전에 명령이 먼저 빼는 둘도 여기서 본다(작성-앱-배우기.md "네 가지 확인"). 화면 값을 못 읽은 Fail 과, 출처가 모두 화면에서 배운 값뿐인 케이스(`배운값만`)다.
 * 줄 undefined 는 실행 기록이 아직 없는 케이스라 판단할 수 없어 기준 안으로 본다(첫 실행 뒤에 본다)
 */
export function 다름기준밖이유(줄: 기준줄 | undefined, 출처들: readonly string[], 배운값만: ReadonlySet<string> = new Set()): string | null {
  const 밖 = 표시밖줄.find(([식]) => 출처들.some((출처) => 식.test(출처)))?.[1];
  if (밖 !== undefined) return 밖;
  const 번호들 = 출처들.flatMap((출처) => 출처.match(출처번호) ?? []);
  if (번호들.length > 0 && 번호들.every((r) => 배운값만.has(r))) return '출처 요구사항이 모두 화면에서 배우기만 한 확인 필요 항목이다. 비교할 기획서 문장이 없어 기획서 원문에 그 결과가 있으면 그 문장대로 기대 결과를 다시 쓴다. 결함으로 보이는 동작을 확인하는 케이스면 그 항목의 확인 필요 이유를 "결함으로 보임: <본 동작>" 으로 시작한다';
  if (줄 === undefined) return null;
  if (줄.오류 === null) return '마지막 판정이 Pass 다';
  if (!/^(?:Error: )?검증 실패:/.test(줄.오류)) return `마지막 Fail 이 확인 문장 Fail 이 아니다(${줄.오류.split('\n')[0]!.slice(0, 80)})`;
  const 종류 = 기록종류[줄.머리 ?? ''];
  return 종류 !== undefined && 줄.이유 !== undefined && 못읽은이유들[종류].has(줄.이유) ? `화면 값을 읽지 못한 Fail 이다(${줄.이유}). 기획서 값과 비교할 수 없어 읽는 자리 · 시점 · 준비를 수정한다` : null;
}

/**
 * AI 가 적은 기획서와 다름 표시 가운데 기준 밖 줄을 표시 파일에서 빼고 `<tcId> — <이유>` 를 돌려준다. 앱 · 게임은 디바이스 실행 명령이 부를 때마다 먼저 한 번, 웹 · API 는 실행 명령이 호출을 마친 뒤 부른다(authoring-run3-web-fail 웹다름말).
 * 뺀 케이스는 다시 실행되고 Fail 로 센다. 그대로 두면 [결함 판정]에 "기획서와 다름" 으로 올라가 [화면이 맞음]이 엉뚱한 PRD 수정 요청을 만든다(MDA #16272 28건 중 5건 · 2026-12-09 사용자).
 * 앞 작성에서 이어받은 표시도 같은 기준으로 거른다 — 최종 확인에서 다시 실행해 Pass 하면 빠진다
 */
export function 다름표시거르기(결과폴더: string, 트리: string, 기록머리: string, 자료?: string): string[] {
  const 늦은 = new Map(빨강줄읽기(결과폴더, 기록머리).map((x) => [x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, ''), { ...x, 머리: 기록머리 }] as const));
  const 출처들 = 출처읽개(트리);
  const 배운값만 = 배운값만번호들(자료);
  const 첫단어 = (줄: string) => 줄.trim().split(/\s+/)[0] ?? '';
  return [다름파일(결과폴더), 이어받은다름파일(결과폴더)].flatMap((파일) => {
    if (!existsSync(파일)) return [];
    const 뺀 = new Map<string, string>();
    for (const 줄 of readFileSync(파일, 'utf8').split('\n')) {
      const tcId = 첫단어(줄);
      const 이유 = tcId === '' || 뺀.has(tcId) ? null : 다름기준밖이유(늦은.get(tcId), 출처들(tcId), 배운값만);
      if (이유 !== null) 뺀.set(tcId, 이유);
    }
    // 판단하는 사이에 AI 나 같은 때 끝난 다른 보조의 실행 명령이 적은 줄을 잃지 않게, 쓰기 직전에 다시 읽어 뺄 케이스만 뺀다(code-review)
    if (뺀.size > 0) writeFileSync(파일, readFileSync(파일, 'utf8').split('\n').filter((l) => 첫단어(l) !== '' && !뺀.has(첫단어(l))).map((l) => `${l}\n`).join(''));
    return [...뺀].map(([tcId, 이유]) => `${tcId} — ${이유}`);
  });
}

/**
 * 가장 늦은 판정이 확인 문장 Fail 이고, 그 앞 마지막 Pass 뒤에 수정 시각이 다른 실행에서 같은 확인 문장(값 꼬리를 뗀 첫 줄)으로 Fail 한 케이스를 표시 파일에 다시 쓰고, 이번에 신규로 적은 tcId 를 돌려준다.
 * AI 가 테스트 문제로 보고 수정했는데 또 Fail 한 것이라 더 수정하지 않고 사용자에게 묻는다(2026-12-18 사용자 답 ②). 기준 밖(다름기준밖이유) · 전제 확인 Fail 은 적지 않는다.
 * 이미 기획서와 다름으로 표시한 케이스(AI · 비교 표 · 이어받은 표시)도 적지 않는다. AI 가 수정하지 않은 케이스라 같은 프로시저의 다른 케이스를 수정해 다시 실행돼도 묻는 대상이 아니다. 한 번 적은 케이스는 그 뒤 표시를 더해도 남긴다
 * 수정 시각은 파일 단위라 같은 파일의 다른 케이스만 수정해도 수정으로 본다. 수정은 차수가 완료된 뒤 모아서 하니 그 차수의 Fail 은 그때 다 본 것으로 둔다(작성-앱-배우기.md "네 가지 확인").
 * 그 뒤 AI 가 삭제했거나 번호를 변경한 케이스는 적지 않는다(케이스남았나개). 이 파일은 실행할 때마다 다시 써서 AI 가 줄을 삭제할 수 없다.
 * 웹 · API 기록은 Fail 이유가 없어 다름기준밖이유가 화면 값을 못 읽은 Fail 을 모른다. 가장 늦은 Fail 의 값 꼬리에서 화면 값이 비었으면 적지 않는다.
 * AI 가 적는 표시는 케이스 리뷰 에이전트가 네 가지 확인 ② 로 보지만 이 표시는 아무도 보지 않아, 요소 주소가 틀린 Fail 이 [결함 판정]에 실린다(code-review)
 */
export function 또Fail적기(결과폴더: string, 트리: string, 기록머리: string, 자료: string | undefined): string[] {
  const 앞 = 또Fail읽기(결과폴더);
  const 이미표시 = new Set([다름파일(결과폴더), 비교다름파일(결과폴더), 이어받은다름파일(결과폴더)].flatMap(첫단어들));
  const 케이스마다 = new Map<string, 빨강줄[]>();
  for (const x of 빨강줄읽기(결과폴더, 기록머리)) {
    const t = x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, '');
    케이스마다.set(t, [...(케이스마다.get(t) ?? []), x]);
  }
  const 출처들 = 출처읽개(트리);
  const 배운값만 = 배운값만번호들(자료);
  const 남았나 = 케이스남았나개(트리);
  const 문장 = (오류: string) => 값꼬리떼기(오류.split('\n')[0]!);
  const 못읽음 = (오류: string) => 기록종류[기록머리] === undefined && 빈화면꼬리.test(오류.split('\n')[0]!);
  const 적을 = [...케이스마다].flatMap(([t, 줄들]): [string, string][] => {
    const 늦은 = 줄들.at(-1)!;
    if (늦은.오류 === null || 늦은.준비 !== undefined || 못읽음(늦은.오류) || (이미표시.has(t) && !앞.has(t)) || 다름기준밖이유({ ...늦은, 머리: 기록머리 }, 출처들(t), 배운값만) !== null) return [];
    const 늦은문장 = 문장(늦은.오류)!;
    const 앞Fail들 = 줄들.slice(줄들.map((x) => x.오류).lastIndexOf(null) + 1, -1);
    return 앞Fail들.some((x) => x.오류 !== null && x.준비 === undefined && x.수정 !== 늦은.수정 && 문장(x.오류) === 늦은문장) && 남았나(늦은.파일, t) ? [[t, 늦은문장]] : [];
  });
  writeFileSync(또Fail다름파일(결과폴더), 적을.map(([t, 늦은문장]) => `${t} 수정한 뒤 같은 확인 문장이 또 Fail: ${늦은문장}\n`).join(''));
  return 적을.map(([t]) => t).filter((t) => !앞.has(t));
}

/** 실행 명령이 비교 표에서 가려 적은 tcId */
export const 비교표시읽기 = (결과폴더: string): Set<string> => new Set(첫단어들(비교다름파일(결과폴더)));

// 화면에서 값을 읽었는데 기대와 달랐다는 Fail 줄 — 실행 명령이 붙인 두 값(authoring-proc-run 값꼬리)에서 화면 값이 글 · 숫자다.
// 화면 값이 null · undefined(요소 없음) · true · false(참/거짓 확인)면 주소가 틀린 케이스와 구별이 안 돼 표시하지 않는다
const 값다른줄 = /^(?:Error: )?검증 실패: .* \(기대 .* · 화면 (?!(?:null|undefined|true|false)\)$).+\)$/;

/**
 * 비교 표의 다름 케이스 가운데 가장 늦은 판정이 화면 값이 기대와 다른 확인 문장 Fail 인 것을 표시 파일에 적고, 이번에 새로 적은 tcId 를 돌려준다. 앱 작성만이다(자료 폴더가 없으면 파일을 안 건드린다).
 * 부를 때마다 새로 써서 표의 종류를 고치면 다음 실행부터 빠진다. 한 번은 실행해 그렇게 Fail 한 것만 적는다 — 깨진 케이스를 실행 없이 가리지 않게.
 * 가장 늦은 판정만 본다 — 수정해 Pass 한 케이스가 옛 Fail 줄로 계속 표시되지 않게. 참/거짓 · 못 찾음 Fail 은 지금처럼 AI 가 가른다(검증실패안내).
 * AI 가 spec-differs.txt 에 적기를 기다리지 않는다(MDA 2026-12-09 — 표에 다름이라 적은 항목을 실행 명령이 안 읽어 그 케이스를 다시 실행했다)
 */
export function 비교다름적기(결과폴더: string, 트리: string, 자료: string | undefined): string[] {
  if (자료 === undefined || 자료 === '') return [];
  const 앞 = 비교표시읽기(결과폴더);
  const 표 = 비교다름들(안전히읽기(자료, 'app-compare.json', 1_000_000), (접두사) => 안전히읽기(join(트리, 'docs', 'cases'), `${접두사}.md`, 4_000_000));
  // 판정 줄은 늦은 것이 뒤에 쌓인다(Pass 는 오류 null) — 케이스마다 마지막 줄이 가장 늦은 판정이다
  // 전제 확인 Fail 은 앱이 틀린 것이 아니라 기획서와 다름으로 표시하지 않는다
  const 늦은 = new Map(빨강줄읽기(결과폴더, 'gate3-app').map((x) => [x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, ''), x.준비 === undefined ? x.오류 : null] as const));
  const 적을 = [...표].filter(([t]) => 값다른줄.test(늦은.get(t) ?? ''));
  writeFileSync(비교다름파일(결과폴더), 적을.map(([t, 요구들]) => `${t} 기획서 비교 표에서 다름: ${요구들.join(' · ')}\n`).join(''));
  return 적을.map(([t]) => t).filter((t) => !앞.has(t));
}

/**
 * 표시한 tcId 가 든 이번 대상 파일의 케이스 — 3번 Fail 로 제외한 케이스와 같은 형태라 멈춘파일들이 그대로 다룬다.
 * 프로시저는 `cases` 안 케이스, 옛 형태는 파일 이름(`<tcId>.spec.ts`)이 케이스 번호다. 보류로 돌린 케이스는 뺀다(멈춘것들과 같다).
 * 옛 형태 파일은 멈춘파일들이 파일째 멈추고 최종 확인도 프로시저만 실행해서, 가장 늦은 기록이 Fail 하기 전에 표시한 것은 안 센다 — 한 번은 돌아 봐야 한다.
 * 앞 작성에서 이어받은 것은 이번 기록이 없어도 뺀다 — 앞 작성이 같은 빌드 · 기획서 문장 · 케이스로 실행해 Fail 을 봤다
 */
export function 다름케이스들(표시: ReadonlySet<string>, 대상: Record<string, number>, 목록: (파일: string) => string[] | null, 보류: (파일: string) => ReadonlySet<string>, 판들: ReadonlyMap<string, readonly 돌린판[]>, 이어받은: ReadonlySet<string> = new Set()): 멈춘케이스[] {
  if (표시.size === 0) return [];
  const 빨간가 = (파일: string) => [...(판들.get(파일) ?? [])].sort((a, b) => b.시작 - a.시작)[0]?.상태들.includes('unexpected') === true;
  return Object.keys(대상).flatMap((파일): 멈춘케이스[] => {
    const 케이스들 = 목록(파일);
    const 이름 = 파일.split('/').pop()!.replace(/\.spec\.ts$/, '');
    if (케이스들 === null) return 표시.has(이름) && 보류(파일).size === 0 && (빨간가(파일) || 이어받은.has(이름)) ? [{ 파일, tcId: null, 오류: '기획서와 다름 표시' }] : [];
    return 케이스들.filter((t) => 표시.has(t) && !보류(파일).has(t)).map((tcId) => ({ 파일, tcId, 오류: '기획서와 다름 표시' }));
  });
}

/** 명령 출력에 한 줄 — 어느 파일에 적었는지 같이 알려 AI 가 틀리게 표시했으면 줄을 지우게 한다. `비교` 는 그 가운데 실행 명령이 비교 표에서 가린 건수, `이어받은` 은 앞 작성에서 이어받은 건수, `또` 는 수정한 뒤 또 Fail 해 명령이 적은 건수다 */
export const 다름말 = (건수: number, 결과폴더: string, 비교 = 0, 이어받은 = 0, 또 = 0): string =>
  `기획서와 다름 ${건수}건은 다시 실행하지 않는다. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다. 표시 파일: ${다름파일(결과폴더)} (표시를 취소하려면 그 줄을 지운다)` +
  (비교 === 0 ? '' : `. 그 가운데 ${비교}건은 기획서 비교 표(app-compare.json)에서 다름인 요구사항만 커버하는 케이스라 명령이 ${비교다름파일(결과폴더)} 에 적었다. spec-differs.txt 에 다시 적지 않는다. 취소하려면 비교 표의 갈래를 수정한다`) +
  (이어받은 === 0 ? '' : `. 그 가운데 ${이어받은}건은 앞 작성이 정한 것을 빌드 · 기획서 문장 · 케이스 내용이 그대로라 이어받았다(${이어받은다름파일(결과폴더)}). 취소하려면 그 파일의 줄을 삭제한다`) +
  (또 === 0 ? '' : `. 그 가운데 ${또}건은 수정한 뒤 같은 확인 문장이 또 Fail 해 명령이 ${또Fail다름파일(결과폴더)} 에 적었다. 취소하지 못하고 작성이 완료되면 사용자가 [결함 판정]에서 정한다`);
