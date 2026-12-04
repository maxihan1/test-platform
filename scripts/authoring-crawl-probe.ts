// 크롤러의 「넣어 보기 · 저장 해 보기」 — 웹 화면만(기획서 없음) 작성에서 입력칸 한도를 재고 폼을 한 번 제출해 크롤 파일 머리 줄로 남긴다 (도메인/작성 §3.6 「화면 기록과 크롤러」)
// 판정 · 줄 만들기는 순수 함수, 쪽 다루기는 탐침하기 하나. 결과는 기대값의 근거가 아니라 표준 기획서 `확인 필요` 항목의 재료다
import type { Page, Response } from '@playwright/test';

import { 열기, type 입력칸 } from './authoring-crawl-page.js';
import { 로그아웃인가, 탈퇴말인가, 탈퇴주소인가 } from './authoring-crawl-press.js';
import { 풀기, 틀키 } from './authoring-crawl-rules.js';
import { 뜬창 } from './authoring-crawl-session.js';

/** 한도가 안 보이는 칸에 넣는 긴 글 길이 — JS 로 자르는 칸 · 서버 한도를 보려는 것이라 흔한 글 한도(수백 자)를 넘는 값 */
export const 긴글길이 = 500;
const 한도상한 = 5_000; // 이보다 큰 maxlength 는 한도 + 1 을 넣지 않고 긴 글로 잰다
export const 칸상한 = 6; // 화면 하나에서 넣어 볼 칸
export const 폼상한 = 3; // 화면 하나에서 저장 해 볼 폼
const 안내상한 = 3;
const 간격 = 1_000; // 크롤러 다른 요청처럼 1초 이상 띄운다
const 글칸종류 = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'textarea']);

export interface 칸 extends Pick<입력칸, '종류' | '이름' | '라벨' | '안내' | '필수' | '읽기전용' | '최대글자' | '최소글자'> {
  번호: number;
  /** 속한 폼 번호. 폼 밖이면 -1 */
  폼: number;
}
export interface 폼 { 번호: number; 제출이름: string; 액션: string; 비밀번호칸: number; 이메일칸: number }
/** 같은 칸 · 같은 폼을 화면마다 되풀이하지 않게 — 머리 검색창이 화면마다 같다. 상태(로그아웃 · 로그인)마다 하나 */
export interface 기억 { 칸: Set<string>; 폼: Set<string> }
export const 새기억 = (): 기억 => ({ 칸: new Set(), 폼: new Set() });

const 칸이름 = (x: Pick<칸, '라벨' | '이름' | '안내'>): string => (x.라벨 || x.이름 || x.안내 || '이름 없음').replace(/\s+/g, ' ').trim().slice(0, 40);

/** 넣어 볼 글 — 한도가 읽히면 한도 + 1 글자, 아니면 긴 글 */
export const 넣을글 = (최대글자: number | null): string => 'a'.repeat(최대글자 !== null && 최대글자 <= 한도상한 ? 최대글자 + 1 : 긴글길이);

export function 넣어보기줄(x: Pick<칸, '종류' | '이름' | '라벨' | '안내' | '최대글자'>, 넣은수: number, fill남음: number, 한글자씩남음: number | null): string {
  const 한도 = x.최대글자 === null ? '한도 안 보임' : `한도 ${x.최대글자}`;
  return `# 넣어 보기: 「${칸이름(x)}」 ${x.종류} · ${한도} → ${넣은수}자 넣음 · fill 남은 길이 ${fill남음} · ${한글자씩남음 === null ? '한 글자씩은 안 잼(검색칸)' : `한 글자씩 남은 길이 ${한글자씩남음}`}`;
}

// 검색 · 자동완성 칸은 글자마다 추천 요청이 나가 한 글자씩 500자를 치면 대상 서버에 수백 번 요청이 간다 — fill 한 번만 잰다
export const 검색칸인가 = (x: Pick<칸, '종류' | '이름' | '라벨' | '안내'>): boolean => x.종류 === 'search' || /검색|search|query|keyword|^q$/i.test(`${x.이름} ${x.라벨} ${x.안내}`.trim());

/** 한도 안에서 통과할 만한 값 — 칸 종류와 이름표로 고른다. 최소 · 최대 글자는 맞춘다 */
export function 채울값(x: Pick<칸, '종류' | '이름' | '라벨' | '안내' | '최대글자' | '최소글자'>): string {
  const 글 = `${x.라벨} ${x.이름} ${x.안내}`;
  let 값 = '점검용 글';
  if (x.종류 === 'email' || /이메일|e-?mail/i.test(글)) 값 = 'qa-probe@example.com';
  else if (x.종류 === 'url') 값 = 'https://example.com';
  else if (x.종류 === 'tel' || /전화|휴대폰|연락처|phone|mobile/i.test(글)) 값 = '01012345678';
  else if (x.종류 === 'number') 값 = '1';
  else if (x.종류 === 'password') 값 = 'Qa-probe1234!';
  else if (x.종류 === 'date') 값 = '2025-01-15';
  if (x.최소글자 !== null && 값.length < x.최소글자) 값 = 값.padEnd(x.최소글자, '1');
  return x.최대글자 === null ? 값 : 값.slice(0, x.최대글자);
}

const 가입말 = /가입|sign\s?-?up|regist|join|create\s*account/i;
const 로그인말 = /로그인|log\s?-?in|sign\s?-?in/i;
// 로그인 계정의 이메일 · 프로필을 바꾸는 폼 — 테스트 계정의 로그인 이메일이 바뀌면 뒤 로그인 · 실행이 다 깨진다
const 계정말 = /회원\s?정보|내\s?정보|프로필|계정|profile|account|settings?|설정|이메일\s?변경/i;
// 관리자 화면에서 남의 계정 하나나 역할 하나에 거는 폼(역할 변경 · 정지 · 메모 · 역할 권한 편집) — 테스트 회원이 중재자가 되거나 정지되거나 역할 권한이 바뀌면 그 계정으로 도는 훑기 · 케이스가 깨진다 (AFX-F6-01)
// ponytail: 관리자 영역을 주소 마디로만 가른다. 관리자 전용 도메인(admin.<호스트>)은 못 가른다 — 그런 대상이 나오면 출처 호스트도 본다
const 남의계정경로 = /(?:^|\/)(?:admin|manage|management|backoffice|관리자?)\/(?:[^/]+\/)*(?:users?|accounts?|members?|roles?|permissions?|회원|사용자|역할|권한)\/[^/]+/i;
// 관리자 화면의 사이트 설정 폼(사이트 소개 · 브랜딩 · 가입 설정 · 서버 규칙 · 공지 · 차단 목록 · 커스텀 이모지). 같은 대상 서버를 쓰는 다른 애플리케이션 화면에도 그 값이 보이고, 차단은 테스트 요청까지 막는다.
// 테스트 계정 프로필 폼(/settings/profile)은 관리자 마디가 없어 그대로 제출한다 (LEFT-F1-12)
const 사이트설정경로 = /(?:^|\/)(?:admin|manage|management|backoffice|관리자?)\/(?:[^/]+\/)*(?:settings?|config(?:uration)?|site|설정|환경설정|rules?|announcements?|(?:[a-z]+_)*blocks?|custom_emojis?)(?:\/|$)/i;

/** 저장 해 보지 않을 폼인가 — 탈퇴 · 로그인 · 비밀번호 바꾸기(계정이 바뀌면 뒤 훑기가 깨진다) · 관리자 화면의 남의 계정 폼 · 사이트 설정 폼. 이유를 돌려주고 해도 되면 null */
export function 빼는폼(x: { 제출이름: string; 액션: string; 주소: string; 제목: string; 비밀번호칸: number; 이메일칸: number }): string | null {
  if (탈퇴말인가(x.제출이름) || 탈퇴말인가(x.제목) || 탈퇴주소인가(x.액션) || 탈퇴주소인가(x.주소)) return '탈퇴';
  // 로그아웃 단추가 제출인 폼(머리의 로그아웃 폼)을 누르면 로그인 판 가운데 세션이 끊긴다
  if (로그아웃인가(x.제출이름, x.액션 || null, x.주소)) return '로그아웃';
  let 액션경로 = '';
  try {
    액션경로 = 풀기(new URL(x.액션, x.주소).pathname);
  } catch {
    // 못 읽는 액션은 경로 없이 이름만으로 판정한다
  }
  if (로그인말.test(x.제출이름) || 로그인말.test(액션경로)) return '로그인';
  // 가입 폼도 비밀번호 칸이 있다 — 가입은 새 계정을 만들 뿐 지금 계정을 안 건드려 한다
  if (x.비밀번호칸 > 0 && !가입말.test(`${x.제출이름} ${액션경로} ${x.제목}`)) return '비밀번호';
  let 화면경로 = '';
  try {
    화면경로 = 풀기(new URL(x.주소).pathname);
  } catch {
    // 못 읽는 화면 주소는 경로 없이 판정한다 — 폼마다 부르는 함수라 던지면 그 화면 탐침이 통째로 멈춘다
  }
  if (x.이메일칸 > 0 && !가입말.test(`${x.제출이름} ${액션경로} ${x.제목}`) && 계정말.test(`${x.제출이름} ${액션경로} ${x.제목} ${화면경로}`)) return '계정 정보';
  // 화면 주소도 본다 — 계정 상세 화면의 메모 폼처럼 액션에는 계정 번호가 없고 숨은 칸으로 보내는 폼이 있다
  if (남의계정경로.test(액션경로) || 남의계정경로.test(화면경로)) return '남의 계정';
  if (사이트설정경로.test(액션경로) || 사이트설정경로.test(화면경로)) return '사이트 설정';
  return null;
}

/** 화면에 뜬 안내 문구 — 제출 전에 있던 것은 빼고 · 줄바꿈은 공백으로 · 같은 글은 한 번 · 60자 · 세 개까지 */
export function 안내거르기(후: readonly string[], 전: readonly string[]): string[] {
  const 정리 = (글: string): string => 글.replace(/\s+/g, ' ').trim().slice(0, 60);
  const 앞 = new Set(전.map(정리));
  return [...new Set(후.map(정리).filter((글) => 글 !== '' && !앞.has(글)))].slice(0, 안내상한);
}

export function 저장줄(x: { 이름: string; 칸수: number; 채운수: number; 응답: readonly string[]; 안내: readonly string[]; 이동: string | null }): string {
  const 칸말 = x.칸수 === x.채운수 ? `칸 ${x.채운수}개 채움` : `칸 ${x.칸수}개 중 ${x.채운수}개 채움`;
  return (
    `# 저장 해 보기: 「${x.이름.replace(/\s+/g, ' ').trim().slice(0, 40) || '이름 없음'}」 · ${칸말} · 응답 ${x.응답.length === 0 ? '요청 없음' : x.응답.join(' → ')}` +
    ` · 안내 ${x.안내.length === 0 ? '없음' : x.안내.map((글) => `「${글}」`).join(' ')}${x.이동 === null ? '' : ` · 이동 ${x.이동}`}`
  );
}

const 안내고르개 = '[role="alert"], [role="status"], [aria-live]:not([aria-live="off"]), [class*="error" i], [class*="toast" i], [class*="snack" i], [class*="invalid" i], [class*="feedback" i]';
const 주소풀기 = (액션: string, 기준: string): URL | null => {
  try {
    return new URL(액션, 기준);
  } catch {
    return null; // 못 읽는 액션은 어디로 가는지 모르니 제출하지 않는다
  }
};
const 쉬기 = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 쪽의 보이는 입력칸과 제출 버튼이 있는 폼을 읽고 요소에 표시를 단다 — 이름 붙은 도우미를 두지 않는다(authoring-crawl-page.ts 와 같은 까닭) */
async function 읽기(쪽: Page): Promise<{ 칸들: 칸[]; 폼들: 폼[] }> {
  return 쪽.evaluate(() => {
    document.querySelectorAll('[data-crawl-probe]').forEach((el) => el.removeAttribute('data-crawl-probe'));
    document.querySelectorAll('[data-crawl-submit]').forEach((el) => el.removeAttribute('data-crawl-submit'));
    const 칸들 = [...document.querySelectorAll('input, select, textarea')]
      .filter((el) => (el as HTMLInputElement).type !== 'hidden' && el.getClientRects().length > 0)
      .map((el, 번호) => {
        const e = el as HTMLInputElement;
        el.setAttribute('data-crawl-probe', String(번호));
        return {
          번호,
          종류: e.tagName.toLowerCase() === 'input' ? e.type : e.tagName.toLowerCase(),
          이름: e.name || e.id || '',
          라벨: (e.labels?.[0]?.innerText ?? e.getAttribute('aria-label') ?? '').trim().slice(0, 40),
          안내: e.placeholder ?? '',
          필수: e.required,
          읽기전용: e.readOnly || e.disabled,
          최대글자: e.maxLength > 0 ? e.maxLength : null,
          최소글자: e.minLength > 0 ? e.minLength : null,
          폼: e.form === null ? -1 : [...document.forms].indexOf(e.form),
        };
      });
    const 폼들 = [...document.forms].flatMap((f, 번호) => {
      const 제출 = [...f.querySelectorAll<HTMLInputElement>('button, input[type="submit"], input[type="image"]')].find(
        (b) => b.getClientRects().length > 0 && !b.disabled && (b.tagName === 'INPUT' || (b.getAttribute('type') ?? 'submit').toLowerCase() === 'submit'),
      );
      if (제출 === undefined) return [];
      제출.setAttribute('data-crawl-submit', String(번호));
      return [
        {
          번호,
          제출이름: [제출.innerText, 제출.getAttribute('aria-label'), 제출.value, 제출.getAttribute('title')].find((x) => typeof x === 'string' && x.trim() !== '')?.trim().slice(0, 60) ?? '',
          액션: f.getAttribute('action') ?? '',
          비밀번호칸: [...f.querySelectorAll<HTMLInputElement>('input[type="password"]')].filter((x) => x.getClientRects().length > 0).length,
          이메일칸: [...f.querySelectorAll<HTMLInputElement>('input[type="email"], input[name*="mail" i], input[id*="mail" i]')].filter((x) => x.getClientRects().length > 0).length,
        },
      ];
    });
    return { 칸들, 폼들 };
  });
}

async function 안내읽기(쪽: Page, 폼번호: number): Promise<string[]> {
  return 쪽
    .evaluate(
      ([고르개, 번호]) => {
        const 글 = [...document.querySelectorAll<HTMLElement>(고르개)].filter((el) => el.getClientRects().length > 0).map((el) => el.innerText);
        // 브라우저 검증이 막았으면 요청이 안 나가고 칸 옆 말풍선만 뜬다 — 그 글도 읽는다
        const f = document.forms[번호];
        if (f !== undefined && !f.checkValidity()) {
          for (const el of f.querySelectorAll<HTMLInputElement>(':invalid')) 글.push(`${el.labels?.[0]?.innerText || el.name || el.id}: ${el.validationMessage}`);
        }
        return 글;
      },
      [안내고르개, 폼번호] as const,
    )
    .catch(() => []);
}

async function 넣어보기(쪽: Page, 칸들: 칸[], 기억: 기억): Promise<string[]> {
  const 줄들: string[] = [];
  for (const x of 칸들) {
    if (줄들.length >= 칸상한) break;
    if (!글칸종류.has(x.종류) || x.읽기전용) continue;
    const 키 = `${x.종류}|${x.이름}|${x.라벨}|${x.안내}|${x.최대글자}`;
    if (기억.칸.has(키)) continue;
    기억.칸.add(키);
    const 글 = 넣을글(x.최대글자);
    const 칸 = 쪽.locator(`[data-crawl-probe="${x.번호}"]`);
    try {
      // fill 과 한 글자씩은 남는 길이가 다를 수 있다 — 둘 다 잰다(「★ 테스트 두 갈래」 탐침)
      await 칸.fill(글, { timeout: 3_000 });
      const fill남음 = (await 칸.inputValue()).length;
      await 칸.fill('');
      let 한글자씩남음: number | null = null;
      if (!검색칸인가(x)) {
        await 칸.pressSequentially(글, { delay: 0, timeout: 10_000 });
        한글자씩남음 = (await 칸.inputValue()).length;
        await 칸.fill('');
      }
      줄들.push(넣어보기줄(x, 글.length, fill남음, 한글자씩남음));
    } catch (e) {
      줄들.push(`# 넣어 보기: 「${칸이름(x)}」 ${x.종류} · 못 넣음 — ${(e instanceof Error ? e.message : String(e)).split('\n')[0]!.slice(0, 80)}`);
    }
  }
  return 줄들;
}

/** 폼 하나를 한도 안 값으로 채워 제출하고 줄 하나로 남긴다 */
async function 제출하기(쪽: Page, 폼: 폼, 칸들: 칸[], 이전주소: string): Promise<string> {
  const 채울것 = 칸들.filter((x) => x.폼 === 폼.번호 && !x.읽기전용 && !['file', 'color', 'range', 'submit', 'button', 'image', 'reset'].includes(x.종류));
  let 채움 = 0;
  for (const x of 채울것) {
    const 칸 = 쪽.locator(`[data-crawl-probe="${x.번호}"]`);
    try {
      if (x.종류 === 'checkbox' || x.종류 === 'radio') {
        if (!x.필수) continue; // 필수가 아닌 선택은 건드리지 않는다
        await 칸.check({ timeout: 1_500 });
      } else if (x.종류 === 'select') {
        await 칸.evaluate((el) => {
          const s = el as HTMLSelectElement;
          const 고른 = s.value === '' ? [...s.options].find((o) => o.value !== '' && !o.disabled) : undefined;
          if (고른 !== undefined) {
            s.value = 고른.value;
            s.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      } else await 칸.fill(채울값(x), { timeout: 3_000 });
      채움++;
    } catch {
      // 못 채운 칸은 줄에 「N개 중 M개」로 남는다
    }
  }
  const 전 = await 안내읽기(쪽, 폼.번호);
  뜬창.get(쪽)?.splice(0);
  const 응답: string[] = [];
  const 듣기 = (r: Response): void => {
    const q = r.request();
    if (q.isNavigationRequest() ? q.frame() === 쪽.mainFrame() : ['fetch', 'xhr'].includes(q.resourceType()) && q.method() !== 'GET') {
      const 말 = `${q.method()} ${r.status()}`;
      if (응답.at(-1) !== 말 && 응답.length < 4) 응답.push(말);
    }
  };
  // 가입 뒤 바로 로그인시키는 사이트 · 세션을 바꾸는 폼이 있다 — 제출 전 쿠키로 되돌려 로그아웃 판이 로그인 상태로 이어지지 않게 한다
  const 맥락 = 쪽.context();
  const 쿠키 = await 맥락.cookies().catch(() => null);
  쪽.on('response', 듣기);
  try {
    // 새 창으로 열지 않게 target 을 뗀다
    await 쪽.evaluate((번호) => document.forms[번호]?.removeAttribute('target'), 폼.번호);
    const 제출 = 쪽.locator(`[data-crawl-submit="${폼.번호}"]`);
    await 제출.click({ timeout: 2_000 }).catch(() => 제출.dispatchEvent('click', undefined, { timeout: 1_500 }));
    await 쪽.waitForLoadState('domcontentloaded', { timeout: 5_000 }).catch(() => undefined);
    // 이미 load 가 끝난 쪽은 networkidle 을 바로 돌려준다 — 화면 안 요청(fetch)과 안내 문구가 뜰 때까지 1초 둔다
    await 쉬기(간격);
  } finally {
    쪽.off('response', 듣기);
  }
  const 후 = await 안내읽기(쪽, 폼.번호);
  if (쿠키 !== null) {
    // ponytail: 쿠키만 되돌린다. localStorage 토큰으로 로그인을 잡는 사이트는 못 되돌린다 — 그런 사이트가 나오면 storageState 를 통째로 되돌린다
    await 맥락.clearCookies().catch(() => undefined);
    await 맥락.addCookies(쿠키).catch(() => undefined);
  }
  const 창들 = 뜬창.get(쪽)?.splice(0) ?? [];
  const 뒤 = 쪽.url();
  return 저장줄({
    이름: 폼.제출이름,
    칸수: 채울것.filter((x) => !(['checkbox', 'radio'].includes(x.종류) && !x.필수)).length,
    채운수: 채움,
    응답,
    안내: 안내거르기([...후, ...창들], 전),
    이동: 틀키(뒤) === 틀키(이전주소) ? null : 틀키(뒤),
  });
}

/**
 * 화면 하나의 넣어 보기 · 저장 해 보기 — 지금 쪽에 열려 있는 화면에서 한다. 줄을 돌려주고 쪽은 어디에 있든 상관없다(다음 화면은 새로 연다).
 * 저장 해 보기는 폼마다 한 번이고 다른 출처 · 훑지 않을 경로로 가는 폼과 빼는 폼(탈퇴 · 로그인 · 비밀번호)은 안 한다
 */
export async function 탐침하기(쪽: Page, 화면: { 주소: string; 제목: string; 탈퇴흐름: boolean }, 설정: { 출처: string; 허용: (주소: string) => boolean; 기억: 기억 }): Promise<string[]> {
  let 읽음 = await 읽기(쪽).catch(() => null);
  if (읽음 === null) return [];
  const 줄들 = await 넣어보기(쪽, 읽음.칸들, 설정.기억);
  if (읽음.폼들.length === 0) return 줄들;
  const 틀림 = (f: 폼): string => `${f.제출이름}|${f.액션}|${읽음!.칸들.filter((x) => x.폼 === f.번호).map((x) => x.이름 || x.라벨).join(',')}`;
  for (let n = 0; n < 폼상한 && !화면.탈퇴흐름; n++) {
    if (n > 0 || 줄들.length > 0) {
      // 넣어 본 값 · 앞 폼의 제출을 지우려고 화면을 새로 연다
      await 쉬기(간격);
      if (typeof (await 열기(쪽, 화면.주소)) !== 'number') break;
      읽음 = await 읽기(쪽).catch(() => null);
      if (읽음 === null) break;
    }
    const 고른 = 읽음.폼들.find((f) => {
      if (설정.기억.폼.has(틀림(f)) || 빼는폼({ ...f, 주소: 화면.주소, 제목: 화면.제목 }) !== null) return false;
      const 가는곳 = 주소풀기(f.액션, 화면.주소);
      return 가는곳 !== null && 가는곳.origin === 설정.출처 && 설정.허용(가는곳.toString()) && 읽음!.칸들.some((x) => x.폼 === f.번호 && !x.읽기전용);
    });
    if (고른 === undefined) break;
    설정.기억.폼.add(틀림(고른));
    줄들.push(await 제출하기(쪽, 고른, 읽음.칸들, 화면.주소));
  }
  return 줄들;
}
