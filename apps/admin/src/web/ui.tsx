// 모든 화면이 함께 쓰는 조각. 판정 배지·디바이스 이름·시간 표기와 데이터 읽기 훅
// 화면 표기는 PC / 모바일이다. desktop / mobile은 코드 안에서만 쓴다 (SPEC §2)

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { t, use말, use언어, type 언어 } from './i18n.js';
import { ApiError, type ItemStatus, type Platform } from './api.js';
import { use올라가기 } from './dashboardView.js';
import { 요청오류문장 } from './errorText.js';
import { 서울 } from './seoul.js';
import type { PcPlatform } from '@platform/kit/types';

// PC 게임 디바이스 이름은 kit 의 PC_PLATFORM_LABEL 과 같은 글자를 여기 글자로 둔다 — 영어 표(messages)가 화면 소스의 글자를 키로 찾아서다. 둘이 같은지는 ui.test 가 본다
const PC디바이스글: Record<PcPlatform, string> = {
  windows: 'Windows',
  'windows-ps5': 'Windows · PS5 패드',
  'windows-ps4': 'Windows · PS4 패드',
  'windows-switch': 'Windows · Switch 패드',
  'windows-xbox': 'Windows · Xbox 패드',
};
/** 좁은 자리(실행 기록 줄)의 이름 — PC 게임 앱 안에서는 「Windows ·」를 빼도 패드로 읽힌다 (도메인/게임 §3.10 「패드별 결과」) */
const 짧은PC글: Record<PcPlatform, string> = { windows: 'Windows', 'windows-ps5': 'PS5 패드', 'windows-ps4': 'PS4 패드', 'windows-switch': 'Switch 패드', 'windows-xbox': 'Xbox 패드' };

export const PLATFORM_LABEL: Record<Platform, string> = { desktop: 'PC', mobile: '모바일', android: 'Android 앱', ...PC디바이스글 };
/** 좁은 자리(실행 기록 줄)의 디바이스 이름. PC 게임 값만 짧고 나머지는 PLATFORM_LABEL 그대로 */
export const 짧은디바이스글 = (p: Platform): string => (p in 짧은PC글 ? 짧은PC글[p as PcPlatform] : PLATFORM_LABEL[p]);
export const PLATFORMS: Platform[] = ['desktop', 'mobile'];
/** 결과 화면이 디바이스를 늘어놓는 차례. 카드 안 줄과 옆 칸이 같은 순서를 쓴다 */
export const 디바이스순서: Platform[] = ['desktop', 'mobile', 'android', 'windows', 'windows-ps5', 'windows-ps4', 'windows-switch', 'windows-xbox'];

/**
 * 결과 칸과 디바이스 칩이 그 실행에 든 디바이스를 따르게 한다 (도메인/실행 §8.3).
 * 브라우저 칸은 한쪽만 돌았어도 둘 다 둔다 — 「PC 는 되는데 모바일만 깨짐」이 한 줄에서 보여야 한다.
 */
/** 실제로 돈 디바이스만 화면 차례로 — 디바이스별 실패 단추 · 카드 꼬리표가 쓴다. 칩 칸(아래)은 PC 만 돌아도 모바일 칸을 둔다 (도메인/실행 §8.3) */
export function 돈디바이스들(items: { platform: Platform }[]): Platform[] {
  return 디바이스순서.filter((p) => items.some((i) => i.platform === p));
}

export function 실행디바이스들(items: { platform: Platform }[]): Platform[] {
  const 앱 = items.some((it) => it.platform === 'android');
  // PC 게임은 돈 값마다 칸 하나다 — 「Windows」 · 「Windows · PS5 패드」 · … (도메인/게임 §3.10 「윈도우 PC」 「패드별 결과」)
  const PC = 디바이스순서.filter((p) => p in PC디바이스글 && items.some((it) => it.platform === p));
  const 브라우저 = (!앱 && PC.length === 0) || items.some((it) => it.platform === 'desktop' || it.platform === 'mobile');
  return [...(브라우저 ? PLATFORMS : []), ...(앱 ? (['android'] as Platform[]) : []), ...PC];
}

export const STATUS_LABEL: Record<ItemStatus, string> = { PASS: 'Pass', FAIL: 'Fail', NA: 'Not tested' };
const STATUS_CLASS: Record<ItemStatus, string> = { PASS: 'v-pass', FAIL: 'v-fail', NA: 'v-na' };
export const STATUS_COLOR: Record<ItemStatus, string> = {
  PASS: 'var(--pass)',
  FAIL: 'var(--fail)',
  NA: 'var(--na)',
};
/** 글자로 쓸 때는 밝은 판이다 — 어두운 바탕에서 도형 색을 글자에 쓰면 줄 hover 위에서 4.5 를 못 넘는다 (DESIGN.md 「두 벌 토큰」) */
export const STATUS_TEXT_COLOR: Record<ItemStatus, string> = {
  PASS: 'var(--pass-text)',
  FAIL: 'var(--fail-text)',
  NA: 'var(--na-text)',
};

/** @param blocked 앞 케이스에 막혀 못 간 미실행 — 판정값이 아니라 Not tested 의 사유라 색은 그대로이고 글자만 「Blocked」다 (DESIGN.md 「판정」) */
export function Verdict({ status, big, blocked = false }: { status: ItemStatus; big?: boolean; blocked?: boolean }) {
  const t = use말();
  return (
    <span
      className={`verdict ${STATUS_CLASS[status]}`}
      style={big === true ? { fontSize: '13px', padding: '7px 16px' } : undefined}
    >
      {blocked && status === 'NA' ? 'Blocked' : t(STATUS_LABEL[status])}
    </span>
  );
}

/** 목록의 소요시간. 초 단위로 훑을 수 있게 맞춘다 */
export function seconds(ms: number | null, 언어: 언어): string {
  if (ms === null) return '—';
  return t('{초}초', 언어, { 초: (ms / 1000).toFixed(2) });
}

/**
 * 시각을 그 언어의 관례대로 적는다.
 *
 * **형식을 손으로 짜지 않는다.** `2026년 9월 22일 14:05` 를 문자열로 조립하면
 * 영어에서도 그 순서가 그대로 나온다. 표준이 이미 언어마다 다르게 적어 준다 (SPEC §8 「다국어」).
 */
export function when(iso: string | null, 언어: 언어): string {
  if (iso === null) return '—';
  return new Intl.DateTimeFormat(언어 === 'en' ? 'en-US' : 'ko-KR', {
    dateStyle: 'long',
    timeStyle: 'short',
    hour12: false,
    timeZone: 서울,
  }).format(new Date(iso));
}

/** 「11월 11일」 꼴 — 연도 · 시각 없이 날만 (도메인/BTS §8.15 「자동 수정 표시」) */
export function 월일(iso: string, 언어: 언어): string {
  return new Intl.DateTimeFormat(언어 === 'en' ? 'en-US' : 'ko-KR', { month: 'long', day: 'numeric', timeZone: 서울 }).format(new Date(iso));
}

export function message(err: unknown, 언어: 언어): string {
  // 서버가 낸 코드를 사람 말로 옮긴다. 모르는 코드면 서버가 준 설명이 그대로 남는다.
  // 안 옮기면 SERVICE_FORBIDDEN 이 화면에 접두사 글자 하나(`XFS3B`)로 뜬다
  if (err instanceof ApiError) return 요청오류문장(err.code, 언어, err.message);
  return err instanceof Error ? err.message : String(err);
}

// 글자 한 줄 대신 목록 줄 모양을 먼저 깔아 둔다 — 다 오면 그 자리에 줄이 들어와 화면이 덜 튄다 (⑬-7)
/**
 * 숫자 칸 하나의 값 — 0 에서 올라간다 (원칙 4 「숫자 · 막대 · 선」 · 성능 숫자 칸 WEB-F7-18). 소수 한 자리를 살리려고 열 배로 올리고,
 * 다 올라가면 반올림하지 않은 값의 글자로 끝난다 — 반올림한 값으로 끝내면 1023.96MB 가 1.00GB 로 보인다
 */
export function 올라가는값({ 수, 글 }: { 수: number | null; 글: (n: number) => string }) {
  const 끝 = 수 === null ? 0 : Math.round(수 * 10);
  const 지금 = use올라가기(끝);
  return <b>{수 === null ? '-' : 지금 === 끝 ? 글(수) : 글(지금 / 10)}</b>;
}

/**
 * 데이터가 없을 때의 한 모양. 왜 비었나 한 줄 · 무엇을 하면 되나 한 줄 · 다음 행동 버튼 하나.
 * 같은 행동이 화면 헤더에 있으면 빈 동안은 헤더에서 뺀다. 한 화면에 같은 단추가 둘이면 어느 쪽인지 망설인다
 */
export function 빈화면({ 제목, 설명, 행동 }: { 제목: string; 설명?: string; 행동?: ReactNode }) {
  return (
    <div className="empty-state">
      <p className="empty-state-title">{제목}</p>
      {설명 === undefined ? null : <p className="empty-state-desc">{설명}</p>}
      {행동 === undefined || 행동 === null ? null : <div className="empty-state-act">{행동}</div>}
    </div>
  );
}

export function Loading() {
  const t = use말();
  return (
    <div className="skel">
      <span className="sr-only">{t('불러오는 중입니다.')}</span>
      {[0, 1, 2, 3].map((i) => (
        <div className="skel-row" key={i} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

/**
 * 서버를 기다리는 버튼의 글자. 안 보이는 쪽 글자를 CSS 가 같은 칸에 숨겨 겹쳐서 버튼 폭이 바뀌지 않는다 (⑬-7).
 * 숨은 글자는 data-other 에만 있어 버튼의 글자와 접근 이름에 안 섞인다
 */
export function 기다림글자({ 중, 평소, 기다림 }: { 중: boolean; 평소: string; 기다림: string }) {
  return (
    <span className="busy-label" data-busy={중 || undefined} data-other={중 ? 평소 : 기다림}>
      <span>
        {중 ? <span className="pulse" aria-hidden="true" /> : null}
        {중 ? 기다림 : 평소}
      </span>
    </span>
  );
}

export function Failed({ error }: { error: string }) {
  return <div className="empty" style={{ color: 'var(--fail-text)' }}>{error}</div>;
}

export interface Async<T> {
  data: T | null;
  error: string | null;
  /** 다시 읽고, 그 결과가 화면에 들어간 뒤 성공 여부로 풀린다. 도착한 뒤에 할 일(고친 글자 비우기 등)이 있을 때 기다린다 */
  reload: () => Promise<boolean>;
}

/** 화면마다 같은 모양의 useEffect를 다섯 번 쓰지 않으려고 한 곳에 모았다 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): Async<T> {
  const 언어 = use언어();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const 기다림 = useRef<((ok: boolean) => void)[]>([]);

  useEffect(() => {
    // 앞선 요청이 늦게 도착해 새 결과를 덮어쓰지 않게 막는다
    let live = true;
    load()
      .then((result) => {
        if (live) {
          setData(result);
          setError(null);
          for (const 풀기 of 기다림.current.splice(0)) 풀기(true);
        }
      })
      .catch((err: unknown) => {
        if (!live) return;
        setError(message(err, 언어));
        for (const 풀기 of 기다림.current.splice(0)) 풀기(false);
      });
    return () => {
      live = false;
    };
  }, [...deps, tick]);

  const reload = useCallback(
    () =>
      new Promise<boolean>((풀기) => {
        기다림.current.push(풀기);
        setTick((n) => n + 1);
      }),
    [],
  );
  return { data, error, reload };
}

/** Content-Disposition 에서 파일 이름. 한글 이름은 filename* 에만 온다 */
// 따옴표를 \x27·\x22 로 적는다 — messages.test 의 소스 훑개가 정규식 안 따옴표를 문자열 시작으로 읽는다
export function 받을이름(머리: string | null, 기본: string): string {
  const 인코딩 = /filename\*=UTF-8\x27\x27([^;]+)/i.exec(머리 ?? '')?.[1];
  if (인코딩 !== undefined) {
    try {
      return decodeURIComponent(인코딩);
    } catch {
      // 깨진 인코딩이면 ASCII 이름으로 물러선다
    }
  }
  return /filename=\x22([^\x22]+)\x22/i.exec(머리 ?? '')?.[1] ?? 기본;
}

/** 받은 파일을 브라우저 내려받기로 넘긴다 — 케이스 엑셀 · 「PRD 관리」 워드 */
export function 파일로저장(파일: Blob, 이름: string): void {
  const 주소 = URL.createObjectURL(파일);
  const a = document.createElement('a');
  a.href = 주소;
  a.download = 이름;
  a.click();
  // 바로 풀면 일부 브라우저가 받기를 시작하기 전에 주소를 잃는다
  setTimeout(() => URL.revokeObjectURL(주소), 0);
}
