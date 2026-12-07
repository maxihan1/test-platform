// 정기 실행 마법사의 디바이스 예약 계산 — 예약하는 세트인가 · 같이 예약할 호환성 디바이스 · 완료 시각 · 막는 사유 (도메인/정기실행 §3.16 "디바이스 예약" · §8.20 4단계)

import type { 담은줄, 후보 } from './schedForm.js';
import { 분, 시각글, type 칩 } from './schedView.js';

/** Device VISION 예약 규칙 — 30분 단위 · 한 번에 4시간까지 · 세트 디바이스와 호환성 디바이스를 합쳐 20대까지(서버 execution/multiDevice.ts 최대대수) */
export const 길이들 = [30, 60, 90, 120, 150, 180, 210, 240];
export const 최대예약대수 = 20;

/**
 * PC 게임(Windows) 애플리케이션의 호환성 줄인가. 그 줄의 PC 는 예약하지 않는다 — PC 게임 예약은 정기 실행의 1차 밖이다.
 * 서버 sched/check.ts 디바이스줄인가와 같은 규칙이다. pc앱 은 이 프로젝트의 PC 게임 접두사다 (정기실행 §3.16 "예약하는 세트" · 2026-12-07 CWX)
 */
const PC호환성줄 = (x: 담은줄, pc앱: ReadonlySet<string>) => x.kind === 'COMPAT' && pc앱.has(x.service);

/**
 * 디바이스를 쓰는 줄이 하나라도 있나. Android 앱 · 모바일 게임의 기능 · UI 줄, 앱 · 게임 단계가 든 E2E 줄, 호환성 줄이다.
 * 후보의 device 는 Device VISION 이 없는 서버면 거짓이다. 호환성 줄은 그 값이 없어 PC 게임 줄이 아니면 늘 쓰는 줄로 본다 (§7 candidates)
 */
export function 예약하는세트인가(items: readonly 담은줄[], 후: 후보 | null, pc앱: ReadonlySet<string> = new Set()): boolean {
  if (후 === null) return false;
  return items.some((x) =>
    x.kind === 'COMPAT'
      ? !PC호환성줄(x, pc앱)
      : x.kind === 'E2E'
        ? 후.scenarios.find((s) => s.id === x.scenarioId)?.device === true
        : 후.services.find((s) => s.prefix === x.service)?.device === true,
  );
}

/** 호환성 줄이 같이 예약하는 호환성 세트 — 마법사에서 따로 선택하지 않는다 */
export function 호환성예약들(items: readonly 담은줄[], 후: 후보 | null, pc앱: ReadonlySet<string> = new Set()): { name: string; devices: string[] }[] {
  return items.flatMap((x) => {
    const c = x.kind === 'COMPAT' && !PC호환성줄(x, pc앱) ? 후?.compatSets.find((s) => s.id === x.compatSetId) : undefined;
    return c === undefined ? [] : [{ name: c.name, devices: c.devices }];
  });
}

/** 저장 때 예약하는 디바이스 — 세트 디바이스와 호환성 세트 디바이스를 합친 것. 같은 디바이스면 예약은 하나다 */
export const 예약할디바이스들 = (devices: readonly string[], 호환성: readonly { devices: string[] }[]) => [...new Set([...devices, ...호환성.flatMap((c) => c.devices)])];

/** 처음 길이 — 평균 소요 이상인 가장 짧은 30분 단위(4시간까지), 평균이 없으면 1시간 */
export const 처음길이 = (avgMinutes: number | null) => (avgMinutes === null ? 60 : Math.min(240, Math.max(30, Math.ceil(avgMinutes / 30) * 30)));

/** 완료 시각 HH:MM — 자정을 넘으면 다음 날 시각이다 */
export const 완료시각 = (at: string, minutes: number) => 시각글(분(at) + minutes);

/** VISION 예약 시작이 정시 · 30분이라 예약하는 세트의 시각도 그렇다 */
export const 반시각인가 = (at: string) => /:(00|30)$/.test(at);

/** 앞으로의 칸 가운데 그날 디바이스를 예약하지 못한 것 — 세트줄 reserve.failed (§8.20 "달력") */
export const 예약실패 = (c: 칩) => (c.상태 === 'plan' ? c.세트.reserve?.failed.find((f) => f.on === c.날) : undefined);

/** 12월 8일(월) · Mon, Dec 8 — 다른 예약 문장 · 알림 서랍 줄이 같이 쓴다 */
export function 날요일글(날: string, 언어: string): string {
  const d = new Date(`${날}T00:00:00Z`);
  if (언어 === 'en') return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d);
  // ko-KR 은 "12월 8일 (월)" 로 요일 앞에 한 칸을 둔다 — 명세 문장 꼴 "12월 8일(월)" 에 맞춘다
  return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(d).replace(' (', '(');
}
