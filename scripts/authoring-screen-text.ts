// Fail 한 케이스의 화면 파일(앱은 Fail 한 순간의 화면 구조, 웹은 Fail 한 순간의 접근성 트리, 게임은 케이스가 끝난 때의 오브젝트 목록)에서 확인 문장의 글을 찾아 Fail 줄 밑에 붙일 말을 만든다 (도메인/작성-에이전트 §3.6 "Fail 기록")
// 참 · 거짓만 남긴 확인 문장은 "기대 true · 화면 false" 라 무엇이 떠 있었는지 몰라 수정 없이 다시 실행했다(MDA 12-08 · 09 Fail 1,027번 중 458번). 보여 주기만 하고 판정에는 쓰지 않는다

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { GAME_TREE_FILE, 케이스오브젝트목록파일 } from '@platform/kit/protocol';

import { APP_SCREEN_FILE, 케이스화면구조파일 } from '../packages/kit/src/runtime/appEvidence.js';
import { 낱말이차례로있다 } from '../packages/kit/src/runtime/verify.js';
import { WEB_SCREEN_FILE } from '../packages/kit/src/runtime/webEvidence.js';
import { 닮음 } from './authoring-app-judge.js';
import { type 확인글, 값꼬리 } from './authoring-fail-step.js';

export interface 화면글 {
  글: string;
  /** 게임만 — 그 글이 든 오브젝트 주소 */
  경로?: string;
}

const 글자표: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const 풀기 = (글: string): string =>
  글.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (그대로, 십: string | undefined, 십육: string | undefined, 이름: string | undefined) =>
    십 !== undefined ? String.fromCodePoint(Number(십)) : 십육 !== undefined ? String.fromCodePoint(parseInt(십육, 16)) : (글자표[이름!] ?? 그대로),
  );
const 한줄 = (글: string): string => 글.replace(/\s+/g, ' ').trim();

/** 앱 화면 구조(Appium page source)의 요소 글 · 설명 · 안내 글. 비밀번호 입력칸은 뺀다 */
export const 앱화면글 = (xml: string): 화면글[] =>
  [...xml.matchAll(/<[\w.$-]+((?:\s+[\w:.-]+="[^"]*")*)/g)].flatMap(([, 속성 = '']) =>
    /\spassword="true"/.test(속성) ? [] : [...속성.matchAll(/\s(?:text|content-desc|hint)="([^"]+)"/g)].map((m) => ({ 글: 한줄(풀기(m[1]!)) })).filter((x) => x.글 !== ''),
  );

/** 게임 오브젝트 목록의 `/경로 "글자"` 줄. 글자에 섞인 글꼴 표시(`<font-weight="600">`)는 뺀다 */
export const 게임화면글 = (목록: string): 화면글[] =>
  목록.split('\n').flatMap((줄) => {
    const m = /^(\/.*?) ("(?:[^"\\]|\\.)*")(?: 잠김)?$/.exec(줄);
    const 글 = m === null ? '' : 한줄((JSON.parse(m[2]!) as string).replace(/<[^<>]*>/g, ''));
    return 글 === '' ? [] : [{ 글, 경로: m![1]! }];
  });

// 따옴표 안 글. JSON 으로 못 푸는 escape(YAML 의 \x0b 같은 것)는 뒤 글자만 남긴다
const 따옴표풀기 = (안: string): string => {
  try {
    return JSON.parse(`"${안}"`) as string;
  } catch {
    return 안.replace(/\\(.)/g, '$1');
  }
};

/**
 * 웹 접근성 트리(Playwright ariaSnapshot) 줄의 이름(따옴표 안)과 글(콜론 뒤). 안내 글(`/placeholder`)은 넣고 주소(`/url`) 같은 다른 속성 줄은 뺀다.
 * 이름에 `: ` 같은 YAML 기호가 있으면 Playwright 가 줄 앞부분을 작은따옴표로 싼다
 */
export const 웹화면글 = (구조: string): 화면글[] =>
  구조.split('\n').flatMap((줄) => {
    const 몸 = /^\s*- (.+)$/.exec(줄)?.[1];
    if (몸 === undefined) return [];
    const 싼 = /^'((?:[^']|'')*)'(.*)$/.exec(몸);
    const 앞 = 싼 === null ? 몸 : 싼[1]!.replace(/''/g, "'");
    const 머리 = /^(?:[a-z]+|\/placeholder)(?: "((?:[^"\\]|\\.)*)")?(?: \[[^\]]*\])*/.exec(앞);
    if (머리 === null) return [];
    const 값 = /^: (.+)$/.exec(싼 === null ? 앞.slice(머리[0].length) : 싼[2]!)?.[1];
    return [머리[1] === undefined ? '' : 따옴표풀기(머리[1]), 값 === undefined ? '' : /^".*"$/.test(값) ? 따옴표풀기(값.slice(1, -1)) : 값]
      .map(한줄)
      .filter((글) => 글 !== '')
      .map((글) => ({ 글 }));
  });

const 뼈 = (글: string): string => 글.replace(/[\s\p{P}]/gu, '');
// 같은 자리의 다른 글로 볼 만큼 겹치는 비율. #16848 에서 "이 사용자명은 …" ↔ "이 사용자 …" 는 0.94, 관련 없는 글은 0.43 이하였다
const 비슷한비율 = 0.6;

/** 화면 글에서 찾는다. 띄어쓰기 · 구두점만 다르면 같은 글이고(verify 글 비교와 같다), 들은 가까운 것부터다 */
export function 글찾기(찾을: string, 화면: readonly 화면글[]): { 상태: '있음' | '다른 글 안' | '비슷한 글' | '없음'; 들: 화면글[] } {
  const 같은 = 화면.filter((x) => 뼈(x.글) === 뼈(찾을));
  const 안 = 화면.filter((x) => !같은.includes(x) && (낱말이차례로있다(x.글, 찾을) || 뼈(x.글).includes(뼈(찾을))));
  const 비슷 = 화면
    .filter((x) => !같은.includes(x) && !안.includes(x))
    .map((x) => ({ x, 비율: 닮음(x.글, 찾을) }))
    .filter((y) => y.비율 >= 비슷한비율)
    .sort((a, b) => b.비율 - a.비율)
    .map((y) => y.x);
  return { 상태: 같은.length > 0 ? '있음' : 안.length > 0 ? '다른 글 안' : 비슷.length > 0 ? '비슷한 글' : '없음', 들: [...같은, ...안, ...비슷] };
}

// 큰따옴표 글과 [ ] 버튼 · 탭 · 메뉴 · 링크 이름은 화면에 그대로 보이는 글이다. "[프로필] 화면" 은 화면 이름이라 글자로 안 보일 수 있어 뺀다
const 문장글형태 = /"([^"]+)"|\[([^\]]+)\](?=\s*(?:버튼|탭|메뉴|링크))/g;
/** 값을 못 읽었다 — 없거나 빈 값 */
export const 빈값인가 = (v: unknown): boolean => v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

/** 화면에 있었는지 볼 글. 기대가 글이면 그 글, 참 · 거짓만 남았으면 확인 문장의 가장 긴 화면 글이다. 볼 글이 없으면 null */
export function 찾을글(a: 확인글): string | null {
  const 들 = typeof a.expected === 'string' ? [a.expected] : typeof a.actual === 'boolean' ? [...String(a.statement ?? '').matchAll(문장글형태)].map((m) => m[1] ?? m[2]!) : [];
  const 글 = 들.reduce((가, 나) => (나.length > 가.length ? 나 : 가), '');
  return 뼈(글).length < 2 ? null : 한줄(글);
}

const 짧게 = (글: string): string => (글.length > 80 ? `${글.slice(0, 80)}…` : 글);
const 파일이름 = {
  앱: (tcId: string | null) => (tcId === null ? APP_SCREEN_FILE : 케이스화면구조파일(tcId)),
  게임: (tcId: string | null) => (tcId === null ? GAME_TREE_FILE : 케이스오브젝트목록파일(tcId)),
  웹: () => WEB_SCREEN_FILE,
};

/**
 * Fail 사진 옆 화면 파일(앱 화면 구조 · 웹 접근성 트리 · 게임 오브젝트 목록)의 글 전체. 파일이 없으면 null.
 * 기획서와 다름 이어받기(authoring-diff-carry)는 에이전트(root)가 읽어서 링크를 따라가지 않는 `읽기` 를 넘긴다
 */
export function 사진옆화면글(
  종류: '앱' | '게임' | '웹',
  사진: string,
  tcId: string | null,
  읽기: (파일: string) => string | null = (파일) => (existsSync(파일) ? readFileSync(파일, 'utf8') : null),
): 화면글[] | null {
  const 글 = 읽기(join(dirname(사진), 파일이름[종류](tcId)));
  return 글 === null ? null : { 앱: 앱화면글, 게임: 게임화면글, 웹: 웹화면글 }[종류](글);
}

/**
 * Fail 한 확인 문장의 글이 그 순간 화면에 있었나. 화면 파일은 단계 사진과 같은 폴더에 있다(kit 이 남긴다).
 * 다른 값을 읽은 확인은 기대 글이 화면의 다른 자리에 있을 때만 알린다 — 읽는 자리가 틀린 것일 수 있다. 화면 파일이나 볼 글이 없으면 null
 */
export function 화면글말(종류: '앱' | '게임' | '웹', 확인: 확인글 | undefined, 사진: string, tcId: string | null): string | null {
  const 찾을 = 확인 === undefined ? null : 찾을글(확인);
  const 화면 = 확인 === undefined || 찾을 === null ? null : 사진옆화면글(종류, 사진, tcId);
  if (확인 === undefined || 찾을 === null || 화면 === null) return null;
  const { 상태, 들 } = 글찾기(찾을, 화면);
  const 못읽음 = typeof 확인.actual === 'boolean' || 빈값인가(확인.actual);
  if (!못읽음 && 상태 !== '있음' && 상태 !== '다른 글 안') return null;
  const 머리 = `화면 글 ${화면.length}건에`;
  // 게임은 같은 글이 여러 오브젝트에 있어 주소까지 보여야 읽는 자리를 고칠 수 있다
  if (종류 === '게임') return [`${머리} "${짧게(찾을)}" ${상태 === '다른 글 안' ? '다른 글 안에 있음' : 상태}`, ...들.slice(0, 3).map((x) => `    화면에 있던 가까운 글: ${x.경로!} "${짧게(x.글)}"`)].join('\n');
  if (상태 === '비슷한 글') return `${머리} 비슷한 글${값꼬리({ expected: 찾을, actual: 들[0]!.글 })}`;
  return `${머리} "${짧게(찾을)}" ${상태 === '다른 글 안' ? `다른 글 안에 있음: "${짧게(들[0]!.글)}"` : 상태}`;
}
