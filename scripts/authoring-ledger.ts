// 원장 — 기획서 글자본에서 요구 번호 목록을 뽑는다. 표와 비교하는 쪽은 authoring-ledger-check.ts 다
// 자식(AI)이 아니라 이 스크립트가 뽑는다 — 같은 글이면 같은 원장이 나와야 대조가 성립한다 (도메인/작성 §3.6 「★ 원장」)

import { createHash } from 'node:crypto';
import { basename, extname } from 'node:path';

import type { 읽을자료 } from './authoring-assets.js';
import { type 설계, 설계하기 } from './authoring-design.js';
import { type 표행, 로그인열, 칸들 } from './authoring-ledger-login.js';

export interface 원장항목 {
  번호: string;
  /** 어느 자료에서 나왔나 — 자료 이름 */
  자료: string;
  /** 문단 모드만 — 첫 80자. 자식이 P-012 가 어느 글인지 알아야 한다 */
  글?: string;
  /** 원본 원장만 — 요구 글 단위의 지문. 단위 가르기는 설계가 읽는 글과 같아 검사가 이것으로 단위를 지킨다 */
  지문?: string;
  /** 표준 기획서 원장만 — 요구 문장. 자식은 원본이 아니라 이 문장으로 표를 쓴다 (§3.6 「작성은 표준 기획서만 읽는다」) */
  문장?: string;
  /** 표준 기획서 원장만 — 확인 필요 항목. 그 항목을 덮는 줄은 화면 기준이라 미확정 표시를 단다 */
  확인필요?: true;
  /** 요구 글에서 코드가 뽑은 경계 · 예외 — 자식이 고르면 요구마다 빠뜨리는 칸이 달라진다. 둘 다 비면 키가 없다 */
  설계?: 설계;
}

export interface 자료원장 {
  모드: '번호' | '문단';
  항목: 원장항목[];
  /** 번호 모드 가족별 개수. 화면 ID · 오류 코드 가족이 섞였으면 사람이 여기서 본다 */
  가족: Record<string, number>;
  경고: string[];
}

// 앞뒤 경계는 [A-Za-z0-9.-] 가 아닌 글자 — 조사 · 괄호 · 표 칸은 잡고 긴 번호 속 짧은 번호는 안 잡는다.
// 뒤쪽 마침표는 숫자가 이어질 때만 번호다(FR-1.2). 문장 끝 마침표는 번호가 아니다
const 번호형태 = String.raw`[A-Z][A-Z0-9]*(?:-[A-Z][A-Z0-9]*)*-\d+(?:\.\d+)*`;
const 번호식 = new RegExp(String.raw`(?<![A-Za-z0-9.\-])(${번호형태})(?![A-Za-z0-9\-]|\.\d)`, 'g');
const 범위뒤식 = new RegExp(String.raw`^\s*[~～]\s*(?:(${번호형태})|(\d+))(?![A-Za-z0-9\-]|\.\d)`);
const 범위상한 = 200;

// API 애플리케이션 원장 줄 — `API POST /v1/pushes 201` (도메인/API §3.8 「작성」 「원장」). 경로에 빈칸 · 표 칸 · 백틱이 없다
const API번호식 = /(?<![A-Za-z0-9])API (?:GET|PUT|POST|DELETE|PATCH|HEAD|OPTIONS|TRACE) \/[^\s|`]* [1-5]\d\d(?!\d)/g;

/** 번호의 가족 — 맨 끝 `-숫자` 앞. `REQ-COM-001` → `REQ-COM`. API 줄은 모두 `API` 가족이다 */
export function 가족(번호: string): string {
  if (번호.startsWith('API ')) return 'API';
  return 번호.slice(0, 번호.lastIndexOf('-'));
}

function 끝숫자(번호: string): string {
  return 번호.slice(번호.lastIndexOf('-') + 1);
}

/** 범위 양 끝을 펼친다. 못 펼치면 null — 부르는 쪽이 양 끝만 두고 경고한다 */
function 펼치기(시작: string, 끝: string): string[] | null {
  if (가족(시작) !== 가족(끝)) return null;
  const [a, b] = [끝숫자(시작), 끝숫자(끝)];
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return null;
  const [s, e] = [Number(a), Number(b)];
  if (e <= s || e - s + 1 > 범위상한) return null;
  // 0 으로 채운 번호(001)만 자릿수를 맞춘다. 채우지 않은 번호(8~10)는 그대로
  const 폭 = a.length > 1 && a.startsWith('0') ? a.length : 0;
  return Array.from({ length: e - s + 1 }, (_, i) => `${가족(시작)}-${String(s + i).padStart(폭, '0')}`);
}

/** 글의 번호를 맞춤표대로 바꾼다 — 임시 번호를 서버가 준 번호로. 경계는 번호찾기와 같아 긴 번호 속 짧은 번호를 안 건드린다 */
export function 번호바꾸기(글: string, 맞춤: ReadonlyMap<string, string>): string {
  return 글.replace(번호식, (m) => 맞춤.get(m) ?? m);
}

/**
 * 글에서 번호를 나온 순서대로 찾는다(중복 포함). 추출과 대조가 이 함수 하나를 쓴다.
 * API 줄을 먼저 찾고 그 자리를 빈칸으로 덮은 글에서 요구 번호를 찾는다 — 경로 속 글자가 요구 번호로 또 잡히지 않게
 */
export function 번호찾기(글: string, api줄도 = true): { 번호들: string[]; 경고: string[] } {
  // 원본 자료(기획서 글자본)의 원장은 API 줄을 안 읽는다 — API 줄은 에이전트가 판에서만 만든다. 기획서에 엔드포인트 목록이 있어도 가족이 생기지 않게
  if (!api줄도) return 요구번호찾기(글, () => 0);
  const api = [...글.matchAll(API번호식)].map((m) => ({ 자리: m.index, 번호: m[0] }));
  if (api.length === 0) return 요구번호찾기(글, () => 0);
  const 덮은글 = 글.replace(API번호식, (m) => ' '.repeat(m.length));
  const 자리들: number[] = [];
  const 요구 = 요구번호찾기(덮은글, (자리) => 자리들.push(자리));
  const 모두 = [...api, ...요구.번호들.map((번호, i) => ({ 자리: 자리들[i] ?? 0, 번호 }))].sort((a, b) => a.자리 - b.자리);
  return { 번호들: 모두.map((x) => x.번호), 경고: 요구.경고 };
}

/** 요구 번호만 찾는다. `자리에` 는 번호 하나를 넣을 때마다 그 번호가 나온 글자 자리로 불린다(범위를 펼친 번호는 시작 자리) */
function 요구번호찾기(글: string, 자리에: (자리: number) => unknown): { 번호들: string[]; 경고: string[] } {
  const 번호들: string[] = [];
  const 경고: string[] = [];
  const 넣기 = (자리: number, ...더할: string[]) => {
    for (const b of 더할) {
      번호들.push(b);
      자리에(자리);
    }
  };
  for (const m of 글.matchAll(번호식)) {
    const 시작 = m[1];
    if (시작 === undefined) continue;
    // 범위의 끝은 이 반복에서 이미 처리했다 — 끝이 온전한 번호면 다음 매치로 다시 나온다.
    // 바로 앞 몇 글자만 본다 — 앞 글 전체를 번호마다 다시 훑으면 번호가 빽빽한 큰 글에서 제곱 시간이 된다 (2026-09-30 보안 검토)
    const 앞 = 글.slice(Math.max(0, m.index - 16), m.index);
    if (/[~～]\s*$/.test(앞)) continue;
    const 뒤 = 범위뒤식.exec(글.slice(m.index + 시작.length));
    if (뒤 === null) {
      넣기(m.index, 시작);
      continue;
    }
    const 끝 = 뒤[1] ?? `${가족(시작)}-${뒤[2] ?? ''}`;
    const 펼친것 = 펼치기(시작, 끝);
    if (펼친것 === null) {
      넣기(m.index, 시작, 끝);
      경고.push(`범위 ${시작}~${끝} 를 펼치지 못해 양 끝만 넣었다`);
    } else {
      넣기(m.index, ...펼친것);
    }
  }
  return { 번호들, 경고 };
}

/** 가족마다 서로 다른 번호가 셋 이상이면 요구 번호 체계로 본다 — 외톨이(UTF-8 · ISO-9001)를 거른다 */
export const 가족하한 = 3;

/** 요구로 셀 만큼 긴가 — 빈칸 뺀 15자. 머리글 · 「필수」 같은 칸 조각을 거른다 */
const 짧은글 = 15;
const 글상한 = 80;
const 테두리 = /^[\s\-=+│|─┼:]+$/;
const 목록항목 = /^\s*(?:[-*•]|\d+[.)])\s+/;
// pandoc 표 행은 칸 사이가 빈칸 여럿이다. 테두리 글자로 시작하는 표도 행마다 가른다
const 표행 = (줄: string) => /^\s*[│|]/.test(줄) || (줄.trim().match(/\S\s{3,}(?=\S)/g) ?? []).length >= 2;

/** 문단 모드 — 빈 줄로 가른 덩이마다, 목록 항목과 표 행은 줄마다 하나. 번호는 나온 순서 */
function 문단들(글: string): string[] {
  const 단위: string[] = [];
  let 모음: string[] = [];
  const 내기 = () => {
    if (모음.length > 0) 단위.push(모음.join(' '));
    모음 = [];
  };
  for (const 날줄 of 글.split(/\r?\n/)) {
    const 줄 = 날줄.trim();
    if (줄 === '' || 테두리.test(줄)) {
      내기();
      continue;
    }
    if (목록항목.test(날줄) || 표행(날줄)) {
      내기();
      단위.push(줄);
      continue;
    }
    모음.push(줄);
  }
  내기();
  return 단위.filter((u) => u.replace(/\s/g, '').length >= 짧은글);
}

/** 빈칸을 하나로 모은 글의 SHA-256 앞 16자 — 서버 변환(pandoc)은 칸 너비가 바뀌면 모든 줄의 빈칸이 달라진다 */
export const 지문내기 = (글: string) => createHash('sha256').update(글.replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 16);

// 장 제목 — 앞 장 마지막 요구에 붙이면 제목만 고쳐도 그 요구가 바뀐 것으로 나온다(2026-10-04 계획 검토 실측).
// md 자료는 `#` 만 제목이다(번호 줄은 목록). 변환한 글자본은 「4. 회원」 · 「2.1 공통」처럼 점 번호 뒤 빈칸 **하나**인 짧은 줄이다 —
// 서버 변환의 본문 목록은 「1.  아이디」(빈칸 둘), 맥 변환은 탭이라 갈린다. 「1. 사용자가 누른다」처럼 문장으로 끝나면 제목이 아니다
const 머리글 = (줄: string, md: boolean) =>
  /^#{1,6}\s/.test(줄) || (!md && /^\d+\.(?:\d+\.?)* \S/.test(줄) && 줄.length <= 40 && !/[.다요]$/.test(줄));

/**
 * 자료의 제목 줄 — 번호(「7.」 · 「4.1」) · md 표시(`#`) · 엑셀 시트 머리(「시트: 」 — authoring-xlsx) · 끝의 영문 코드 괄호(「(ORD)」)를 뗀 글. 표준 기획서 기능 묶음은 이 가운데서 고른다 —
 * 14674 · 14675 가 같은 기획서에서 「주문서」 · 「1:1 문의」 같은 이름을 지어내 판마다 묶음이 달랐다 (작성 §3.6 「항목 — 칸 다섯」 기능 묶음 · PRD-F16-02)
 */
export function 제목들(글: string): string[] {
  // ponytail: 장 제목 판정(머리글)을 그대로 쓴다 — 40자 넘는 제목 · pandoc 이 번호를 떨군 워드 자동 번호 제목은 못 잡는다. 잦으면 변환에서 제목 스타일을 읽는다
  const md = /^#{1,6}\s/m.test(글);
  const 줄들 = 글.split(/\r?\n/).map((줄) => 줄.trim()).filter((줄) => 머리글(줄, md));
  const 다듬은 = 줄들.map((줄) => 줄.replace(/^#{1,6}\s+/, '').replace(/^시트:\s*/, '').replace(/^\d+\.(?:\d+\.?)*\s+/, '').replace(/\s*\([A-Za-z0-9_-]+\)$/, '').trim());
  return [...new Set(다듬은.filter((t) => t !== ''))];
}

// 행 번호 칸 — 「3   REQ-…」 · 「| 3 | REQ-…」. 지문에서 뺀다 — 행 하나를 끼우면 뒤 행 번호가 다 밀린다
const 행번호 = /^(?:[│|]\s*)?\d+(?:\s*[│|]|\s{2,})\s*/;
// 줄 앞 표시 — 표 테두리 · 목록 표시 · 제목 # · 괄호 · 번호 목록(1. · 1))
const 앞표시 = /^(?:[\s│|*•\-#[(【■□▶◦▪○●]+|\d+[.)]\s+)*/u;
// 번호 바로 뒤 조사 — 「REQ-001 을 먼저 거친다」는 다른 요구 글 안의 언급이지 그 번호의 정의가 아니다
const 언급조사 = /^\s*(?:을|를|이|가|은|는|의|에|에서|와|과|로|으로|도|만|부터|까지)(?=$|[\s.,])/;

/** 줄 첫머리(표시 뒤)에 있는 번호. 줄 가운데서 언급한 번호 · 조사가 붙은 언급은 주인이 아니다 */
function 첫머리번호(줄: string): string | null {
  const 뗀것 = 줄.replace(앞표시, '');
  const m = [...뗀것.matchAll(번호식)][0];
  if (m?.[1] === undefined || m.index !== 0) return null;
  return 언급조사.test(뗀것.slice(m[1].length)) ? null : m[1];
}

/**
 * 번호 모드 요구 글 — 줄 첫머리에 원장 번호가 있는 줄부터 다음 그런 줄 전까지가 그 번호의 글이다. 줄 단위라 맥 변환(textutil)처럼
 * 칸마다 줄이 나뉘고 빈 줄이 없는 글자본도 요구마다 갈린다. 머리글은 주인을 끊는다. 표에서 첫 칸이 빈 줄(서버 변환 격자 표의 칸 안 목록)은
 * 그 행 주인에 붙고, 원장 번호 없는 새 행은 주인을 끊는다. 숫자만 있는 줄(행 번호 칸)과 테두리는 어디에도 안 붙는다.
 * 첫머리에 한 번도 안 나온 번호(범위의 가운데 · 언급만 됨)는 그 번호가 나온 줄 전부다.
 * 표 행과 머리 칸도 같이 모아 `로그인` 을 낸다 — 표 「로그인」 열 값이 예 · 필요 · 관리자 · 기호인 번호다(authoring-ledger-login.ts)
 */
function 번호글들(글: string, 원장번호: Set<string>): { 글들: Map<string, string>; 로그인: Map<string, string> } {
  const 모음 = new Map<string, string[]>();
  const 언급 = new Map<string, string[]>();
  const 넣기 = (곳: Map<string, string[]>, 번호: string, 줄: string) => {
    const 줄들 = 곳.get(번호);
    if (줄들 === undefined) 곳.set(번호, [줄]);
    else 줄들.push(줄);
  };
  const md = /^#{1,6}\s/m.test(글);
  let 주인: string | null = null;
  // 지금 표의 머리 칸 — 서버 변환 · md 는 칸 여럿인 한 줄, 맥 변환은 제목 뒤 주인 없는 줄을 하나씩 이어 모은다
  let 머리: string[] = [];
  let 머리이음 = false;
  // ponytail: 맥 변환 행 뒤에 제목 없이 붙은 문단 · 제목 없이 이어진 두 표 · 여러 문단인 칸 · 앞 `|` 없는 md 표는 칸 수가 어긋나 못 읽는다.
  // 잦으면 표 구조를 변환기에서 받는다
  const 행 = new Map<string, 표행>();
  let 지금행: 표행 | undefined;
  for (const 날줄 of 글.split(/\r?\n/)) {
    const 줄 = 날줄.trim().replace(행번호, '');
    if (줄 === '' || 테두리.test(줄) || /^\d+$/.test(줄)) continue;
    const 번호들 = 번호찾기(줄, false).번호들.filter((n) => 원장번호.has(n));
    for (const 번호 of 번호들) 넣기(언급, 번호, 줄);
    const 첫 = 첫머리번호(줄);
    const 표줄 = /^[│|]/.test(줄);
    const 칸 = 칸들(날줄.trim());
    if (첫 !== null && 원장번호.has(첫)) {
      주인 = 첫;
      넣기(모음, 첫, 줄);
      지금행 = { 머리, 칸, 줄마다: 칸.length === 1 };
      // 같은 번호가 줄 첫머리에 또 나오면(뒤의 상세 제목) 먼저 나온 표 행을 둔다
      if (!행.has(첫)) 행.set(첫, 지금행);
      머리이음 = false;
    } else if (머리글(줄, md) || (표줄 && !/^[│|]\s*[│|]/.test(줄) && 번호들.length === 0)) {
      주인 = null;
      머리이음 = 머리글(줄, md);
      머리 = 머리이음 ? [] : 칸;
    } else if (주인 !== null) {
      넣기(모음, 주인, 줄);
      if (지금행?.줄마다 === true) 지금행.칸.push(...칸);
      // 서버 변환은 줄을 안 꺾는다(--wrap=none) — 행 뒤에 붙은 번호 없는 칸 여럿 줄은 제목 없이 이어진 다음 표의 머리다
      else if (!표줄 && 칸.length > 1 && 번호들.length === 0) 머리 = 칸;
    } else {
      머리 = 칸.length === 1 && 머리이음 ? [...머리, ...칸] : 칸;
      머리이음 = 칸.length === 1;
    }
  }
  return { 글들: new Map([...원장번호].map((n) => [n, (모음.get(n) ?? 언급.get(n) ?? []).join('\n')])), 로그인: 로그인열(행) };
}

// 원장 사본 JSON 이 요구마다 빈 설계로 불지 않게 경계 · 예외가 둘 다 비면 키를 안 싣는다
function 설계칸(요구글: string, 로그인?: string, 게임 = false): { 설계?: 설계 } {
  const 설 = 설계하기(요구글, 게임);
  // 비로그인 · 일반 회원 요청이 401 · 403 으로 막히는 묶음이다. PRD 옮기기는 「로그인이 필요하다」로 적어 판정 함수가 같은 기법을 낸다
  if (로그인 !== undefined) 설.예외.push({ 기법: '동등 분할', 근거: `로그인: ${로그인}` });
  return 설.경계.length + 설.예외.length > 0 ? { 설계: 설 } : {};
}

/** 자료 하나의 원장. 번호 가족이 없으면 문단 모드다. `머리` 는 문단 번호 앞말(P · P1 · P2) */
export function 원장뽑기(글: string, 자료: string, 머리 = 'P', 게임 = false): 자료원장 {
  const { 번호들, 경고 } = 번호찾기(글, false);
  const 차례 = [...new Set(번호들)];
  const 셈: Record<string, number> = {};
  for (const 번호 of 차례) 셈[가족(번호)] = (셈[가족(번호)] ?? 0) + 1;
  const 가족들 = Object.fromEntries(Object.entries(셈).filter(([, n]) => n >= 가족하한));
  if (Object.keys(가족들).length > 0) {
    const 원장번호 = 차례.filter((번호) => 가족(번호) in 가족들);
    const { 글들, 로그인 } = 번호글들(글, new Set(원장번호));
    const 항목 = 원장번호.map((번호) => {
      const 요구글 = 글들.get(번호) ?? '';
      return { 번호, 자료, 지문: 지문내기(요구글), ...설계칸(요구글, 로그인.get(번호), 게임) };
    });
    return { 모드: '번호', 항목, 가족: 가족들, 경고 };
  }
  // 설계는 80자로 자른 글이 아니라 문단 전체로 판정한다 — 한도 문장이 80자 뒤에 오면 빠진다
  const 항목 = 문단들(글).map((u, i) => ({ 번호: `${머리}-${String(i + 1).padStart(3, '0')}`, 자료, 글: u.slice(0, 글상한), 지문: 지문내기(u), ...설계칸(u, undefined, 게임) }));
  return { 모드: '문단', 항목, 가족: {}, 경고 };
}

export interface 원장 {
  항목: 원장항목[];
  가족: Record<string, number>;
  /** 자료 이름 → 모드 */
  모드: Record<string, '번호' | '문단'>;
  경고: string[];
  /** 글자본이 없어 원장에 못 넣은 자료 — PR 본문에 싣는다 */
  빠진자료: string[];
  /** 자료 이름 → 글자본 형태(`.docx/pandoc`). 서버와 맥은 같은 워드를 다르게 푼다 — 원장 사본에 실어 사람이 어느 변환으로 뽑았는지 본다 */
  형태: Record<string, string>;
  /** 원본 원장만 — 자료 이름 → 그 자료의 제목 줄(`제목들` · 제목이 있는 자료만). 기능 묶음을 비교하는 데 쓴다. 이 칸이 생기기 전 사본에는 없다 */
  제목?: Record<string, string[]>;
}

/** 글자본으로 읽을 수 있는 자료인가 — 워드는 에이전트가 .txt 로 바꿔 둔다. PDF 는 바꾸지 않는다 */
const 글자본 = (경로: string) => /\.(txt|md)$/i.test(경로);

/**
 * 요청의 자료 전부로 원장을 만든다. 자료마다 모드를 따로 판정하고 겹치는 번호는 하나로 친다.
 * `읽기` 를 받는 이유 — 파일을 읽는 것은 껍데기의 일이고, 이 함수는 같은 글이면 같은 원장을 내야 한다.
 * `읽기` 가 null 이면 그 자료는 못 읽은 것이다 — 빈 글로 치면 요구 0 인 원장이 「빠짐 0」 으로 통과해 보인다
 */
export function 원장만들기(
  계획: 읽을자료[],
  읽기: (경로: string) => string | null,
  /** 종류 「게임」 — 설계에 게임 관점 칸을 더한다(표준 원장과 같은 판정이어야 옮기기 대조가 게임 숫자를 잃은 것을 잡는다) */
  게임 = false,
): { 원장: 원장 } | { 없음: string } {
  const 글자료 = 계획.filter((c): c is Extract<읽을자료, { kind: 'FILE' }> => c.kind === 'FILE' && 글자본(c.읽을자리));
  const 빠진자료 = 계획
    .filter((c) => c.kind === 'FILE' && !글자본(c.읽을자리))
    .map((c) => (c.kind === 'FILE' ? `${c.name}(${c.읽을자리.split('.').pop()?.toUpperCase() ?? ''})` : ''));
  const 뽑은것 = 글자료.flatMap((c) => {
    const 글 = 읽기(c.읽을자리);
    if (글 === null) {
      빠진자료.push(`${c.name}(글자본을 못 읽음)`);
      return [];
    }
    return [{ c, 글, 첫: 원장뽑기(글, c.name, 'P', 게임) }];
  });
  const 피그마 = 계획.filter((c) => c.kind === 'FIGMA').length;
  const 못읽음 = [...빠진자료, ...(피그마 > 0 ? [`피그마 ${String(피그마)}건`] : [])];
  if (뽑은것.length === 0) return { 없음: `글자본이 있는 자료가 없다${못읽음.length > 0 ? ` — ${못읽음.join(' · ')}` : ''}` };

  const 문단자료수 = 뽑은것.filter(({ 첫 }) => 첫.모드 === '문단').length;
  const 합친: 원장 = { 항목: [], 가족: {}, 모드: {}, 경고: [], 빠진자료, 형태: {}, 제목: {} };
  let 문단순번 = 0;
  const 본번호 = new Set<string>();
  for (const { c, 글, 첫 } of 뽑은것) {
    const 하나 = 첫.모드 === '문단' && 문단자료수 > 1 ? 원장뽑기(글, c.name, `P${String(++문단순번)}`, 게임) : 첫;
    합친.모드[c.name] = 하나.모드;
    // 엑셀은 명령이 node 절대 경로라 기계마다 다르다 — 이름만 남긴다
    합친.형태 = { ...합친.형태, [c.name]: `${extname(c.name).toLowerCase()}/${c.변환 === null ? '그대로' : basename(c.변환.명령)}` };
    합친.경고.push(...하나.경고);
    const 이자료제목 = 제목들(글);
    if (이자료제목.length > 0) 합친.제목 = { ...합친.제목, [c.name]: 이자료제목 };
    for (const 항 of 하나.항목) {
      if (본번호.has(항.번호)) continue;
      본번호.add(항.번호);
      합친.항목.push(항);
    }
  }
  // 가족 수는 겹친 번호를 걸러 낸 뒤에 센다 — 자료마다 센 것을 더하면 요약과 셈이 어긋난다 (2026-09-30 코드 검토)
  for (const 항 of 합친.항목) if (항.글 === undefined) 합친.가족[가족(항.번호)] = (합친.가족[가족(항.번호)] ?? 0) + 1;
  return { 원장: 합친 };
}
