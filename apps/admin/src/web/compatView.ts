// 호환성 화면의 판단 — 디바이스 요약 · 같은 모델 거르기 · 칸 글자 · 화면 커버리지 퍼센트 (도메인/호환성 §3.13 「디바이스 · 점검 상태」 · §8.17)
// 화면 조각은 Compat*.tsx, 판단은 여기

import type { CompatCoverage, CompatDevice, 디바이스상태 } from './compatApi.js';

export type 형태 = 'phone' | 'foldable' | 'tablet' | 'pc';

/** 비전이 형태를 못 읽었으면 폰으로 본다 (§3.13 「디바이스 · 점검 상태」) */
export const 형태로 = (d: Pick<CompatDevice, 'formFactor'>): 형태 => d.formFactor ?? 'phone';

/** 영어 표의 키다 */
export const 형태글자: Record<형태, string> = { phone: '디바이스', foldable: '폴더블', tablet: '태블릿', pc: 'PC' };

/** 비전 상태 넷. 점검 중 · 연결 끊김은 잡을 수 없어 고르지 못한다 (§8.17 ②-1). 영어 표의 키다 */
export const 상태글자: Record<디바이스상태, string> = { IDLE: '사용 가능', OCCUPIED: '사용 중', MAINTENANCE: '점검 중', OFFLINE: '연결 끊김' };

export const 잠겼나 = (d: Pick<CompatDevice, 'state'>): boolean => d.state === 'MAINTENANCE' || d.state === 'OFFLINE';

/**
 * 지금 쓸 수 없는 예약인가. 이미 시작했거나 30분 안에 시작한다. Device VISION 은 다른 예약까지 30분도 안 남았으면 사용 시작을 거절한다(안내서 7절).
 * 실행 창 · 신규 작성처럼 지금 할당하는 선택 창만 막는다 (호환성 §8.17 ②-1 · DRS-F2-06).
 * 내예약허용 — 실행 창은 누른 사람 이름으로 할당해 Device VISION 이 내 예약(mine)을 받는다. 신규 작성은 qahub-runner 라 막는다 (LEFT-F1-55)
 */
export const 예약막힘 = (d: Pick<CompatDevice, 'reservation'>, 지금 = Date.now(), 내예약허용 = false): boolean =>
  d.reservation !== undefined && !(내예약허용 && d.reservation.mine === true) && Date.parse(d.reservation.from) < 지금 + 30 * 60_000 && Date.parse(d.reservation.to) > 지금;

const 두자리 = (n: number) => String(n).padStart(2, '0');
const 시분 = (d: Date) => `${두자리(d.getHours())}:${두자리(d.getMinutes())}`;
const 날짜 = (d: Date) => `${String(d.getFullYear())}-${두자리(d.getMonth() + 1)}-${두자리(d.getDate())}`;

/** 예약 구간 `10:00 ~ 12:00` 은 브라우저 시각이다. 시작이 오늘이 아니면 앞에, 끝이 시작과 다른 날이면 끝 앞에 `12월 5일(금)` 을 붙인다 */
export function 예약시각글(r: { from: string; to: string }, 날글: (날: string) => string, 지금 = new Date()): string {
  const 시작 = new Date(r.from);
  const 끝 = new Date(r.to);
  const 앞 = 날짜(시작) === 날짜(지금) ? 시분(시작) : `${날글(날짜(시작))} ${시분(시작)}`;
  const 뒤 = 날짜(끝) === 날짜(시작) ? 시분(끝) : `${날글(날짜(끝))} ${시분(끝)}`;
  return `${앞} ~ ${뒤}`;
}

export type 호환성플랫폼 = 'android' | 'windows';

/** 애플리케이션 하나에 플랫폼 하나다 — PC 게임은 Windows, 나머지는 Android 디바이스로 실행한다. 서버 compat/devices.ts 앱플랫폼과 같은 규칙 (§3.13 "Windows(PC 게임)") */
export const 앱플랫폼 = (s: { kind?: string; gamePlatform?: string | null } | null | undefined): 호환성플랫폼 =>
  s?.kind === 'GAME' && s.gamePlatform === 'windows' ? 'windows' : 'android';

export const 플랫폼이름 = (p: 호환성플랫폼) => (p === 'windows' ? 'Windows' : 'Android');

/** 실행 · 결과의 디바이스 OS 표기 — `Android 14` · `Windows 10.0.26100`. 결과 표 열 머리처럼 좁은 자리(짧게)는 Android 만 `A14` 로 줄인다 (§8.17 ③ · ④) */
// PC 는 Device VISION 이 버전 대신 `Windows` 만 줄 때가 있다 — 그대로 붙이면 `Windows Windows` 다 (2026-12-08 CUX 실행 21265)
export const os글 = (p: 호환성플랫폼, os: string, 짧게 = false): string =>
  p === 'android' && 짧게 ? `A${os}` : os === '' || os === 플랫폼이름(p) ? 플랫폼이름(p) : `${플랫폼이름(p)} ${os}`;

/** Android 버전 앞 숫자. 비전은 `14` · `14.0` 형태로 주지만 숫자가 없으면 null — 거르는 칩 · 범위에서 빠진다 */
export function 안드로이드(os: string): number | null {
  const m = /\d+/.exec(os);
  return m === null ? null : Number(m[0]);
}

/** 폴더블은 내장 화면을 큰 것부터 다 보인다 — 펼침 · 접힘 화면이 다르다 */
export const 해상도글 = (d: Pick<CompatDevice, 'resolution' | 'displays'>): string =>
  d.displays !== undefined && d.displays.length > 1 ? d.displays.map((x) => x.size).join(' · ') : d.resolution;

/** 못 읽은 칸은 `-` 다 (§3.13 「디바이스 · 점검 상태」) */
export const 인치글 = (d: Pick<CompatDevice, 'inches' | 'displays'>): string =>
  d.displays !== undefined && d.displays.length > 1 ? d.displays.map((x) => `${String(x.inches)}″`).join(' · ') : d.inches === undefined ? '-' : `${String(d.inches)}″`;

export interface 디바이스요약 {
  /** `12 ~ 15` · `14`. 읽은 버전이 없으면 null */
  android: string | null;
  windows: string[];
  형태수: { 형태: 형태; 수: number }[];
  폴더블: number;
  해상도: number;
  제조사: { 이름: string; 수: number }[];
}

/** 세트 디바이스 구획 머리 · 디바이스 선택 상자 바닥의 요약 (§8.17 ② · ②-1) */
export function 요약(목록: readonly CompatDevice[]): 디바이스요약 {
  const 버전들 = 목록.filter((d) => d.platform !== 'windows').flatMap((d) => {
    const v = 안드로이드(d.os);
    return v === null ? [] : [v];
  });
  const 낮 = Math.min(...버전들);
  const 높 = Math.max(...버전들);
  const 셈 = <K extends string>(키들: K[]) => {
    const m = new Map<K, number>();
    for (const k of 키들) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  };
  const 폰들 = 목록.filter((d) => d.platform !== 'windows');
  const 형태셈 = 셈(폰들.map(형태로));
  return {
    // 못 읽은 버전('')은 빼고 센다 — Android 범위 · 선택 창 칩과 같다
    windows: [...new Set(목록.filter((d) => d.platform === 'windows' && d.os !== '').map((d) => d.os))],
    android: 버전들.length === 0 ? null : 낮 === 높 ? String(낮) : `${String(낮)} ~ ${String(높)}`,
    형태수: (['phone', 'foldable', 'tablet'] as const).flatMap((형) => (형태셈.has(형) ? [{ 형태: 형, 수: 형태셈.get(형)! }] : [])),
    폴더블: 형태셈.get('foldable') ?? 0,
    해상도: new Set(목록.map(해상도글)).size,
    // 많은 차례, 같으면 이름 차례 — 시안 `Samsung 9 · Google 2 · LG 1`
    제조사: [...셈(폰들.map((d) => d.manufacturer || '-'))].map(([이름, 수]) => ({ 이름, 수 })).sort((a, b) => b.수 - a.수 || a.이름.localeCompare(b.이름)),
  };
}

/** 요약을 글 조각으로 — 세트 화면은 알약 하나씩, 선택 상자 바닥은 한 줄로 잇는다. 시안 `Android 12 ~ 15 · 폰 9 · 폴더블 2 · 태블릿 1 · 해상도 7종 · Samsung 9 · Google 2` */
export function 디바이스요약글(셈: 디바이스요약, t: (키: string, 값?: Record<string, string | number>) => string): string[] {
  return [
    ...(셈.android === null ? [] : [t('Android {범위}', { 범위: 셈.android })]),
    ...(셈.windows.length === 0 ? [] : [`Windows ${셈.windows.join(' · ')}`]),
    셈.형태수.map((x) => `${t(형태글자[x.형태])} ${String(x.수)}`).join(' · '),
    t('해상도 {수}종', { 수: 셈.해상도 }),
    셈.제조사.map((x) => `${x.이름} ${String(x.수)}`).join(' · '),
  ].filter((글) => 글 !== '');
}

/**
 * 「같은 모델은 1대만」을 켰을 때 고를 수 없는 디바이스(같은 모델의 두 번째부터).
 * 모델마다 대표 하나만 고를 수 있다 — 이미 고른 것이 있으면 그것, 없으면 목록에서 먼저 나온 것이다.
 * 고른 것을 대표로 두지 않으면 세트를 다시 열 때 고른 디바이스가 흐려져 풀 수도 없게 된다
 */
export function 같은모델들(목록: readonly CompatDevice[], 고른: ReadonlySet<string>): Set<string> {
  const 대표 = new Map<string, string>();
  for (const d of 목록) if (고른.has(d.serial) && !대표.has(d.model)) 대표.set(d.model, d.serial);
  for (const d of 목록) if (!대표.has(d.model)) 대표.set(d.model, d.serial);
  return new Set(목록.filter((d) => 대표.get(d.model) !== d.serial).map((d) => d.serial));
}

/** 같은 모델이 둘 이상 들었나 — 작성은 막지 않고 알리기만 한다 (도메인/작성 §3.6 "★ 멀티 디바이스" 정한 것의 세부) */
export const 같은모델있나 = (목록: readonly Pick<CompatDevice, 'model'>[]): boolean => new Set(목록.map((d) => d.model)).size < 목록.length;

/** 「같은 모델은 1대만」을 켜면 고른 것에서 같은 모델의 두 번째부터를 뺀다 — 서버도 같은 모델 둘을 거절한다 */
export function 모델별하나만(목록: readonly Pick<CompatDevice, 'serial' | 'model'>[], 고른: readonly string[]): string[] {
  const 모델 = new Map(목록.map((d) => [d.serial, d.model]));
  const 본 = new Set<string>();
  return 고른.filter((s) => {
    const m = 모델.get(s) ?? s;
    if (본.has(m)) return false;
    본.add(m);
    return true;
  });
}

/** 다 덮기 전에는 100% 로 올리지 않는다 — 33 / 34 가 「100%」로 보이면 미커버 화면을 놓친다 */
export const 커버율 = (c: Pick<CompatCoverage, 'covered' | 'total'>): number => (c.total === 0 ? 0 : Math.floor((c.covered * 100) / c.total));

/** 커버한 화면 가운데 최근 실행에서 안 찍힌 수. 서버가 captured 를 안 주면 null 이라 옛 화면 그대로 둔다 */
export const 추정수 = (c: CompatCoverage): number | null => (c.captured === undefined ? null : c.covered - c.captured);
