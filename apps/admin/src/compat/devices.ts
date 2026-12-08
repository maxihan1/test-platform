// 호환성 디바이스 목록 — 팜(Device VISION) `GET /api/devices` 의 칸과 상태 넷을 그대로 옮긴다 (도메인/호환성 §7 · 비전 안내서 11절)
// 기기 성능 목록(perf/devices.ts)을 안 쓰는 까닭 — 그쪽은 상태를 IDLE · BUSY 로 접고 제조사 · 해상도를 버리며 내 컴퓨터 러너 폰도 섞는다

import { PC기기인가, 팜머리, 팜주소 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { 시리얼 } from '../perf/devices.js';
import { type 팜예약, 끝난상태, 팜예약읽기 } from '../sched/farmReservations.js';

const 상태들 = ['IDLE', 'OCCUPIED', 'MAINTENANCE', 'OFFLINE'] as const;
type 상태 = (typeof 상태들)[number];

/** 호환성 세트의 플랫폼. 애플리케이션 하나는 플랫폼 하나라 세트에 칸을 두지 않고 애플리케이션에서 낸다 (도메인/호환성 §3.13 "Windows(PC 게임)") */
export type 호환성플랫폼 = 'android' | 'windows';
export const 호환성플랫폼들: readonly 호환성플랫폼[] = ['android', 'windows'];

/** 게임은 game_platform 이고 값이 없으면(2026-11-19 전에 등록한 게임) android 다. 웹 · Android 앱은 android 다 */
export const 앱플랫폼 = (kind: string, gamePlatform: string | null): 호환성플랫폼 => (kind === 'GAME' && gamePlatform === 'windows' ? 'windows' : 'android');

export interface 호환성디바이스 {
  serial: string;
  platform: 호환성플랫폼;
  model: string;
  manufacturer: string;
  os: string;
  resolution: string;
  state: 상태;
  marketName?: string;
  density?: number;
  inches?: number;
  formFactor?: 'phone' | 'foldable' | 'tablet' | 'pc';
  displays?: { size: string; inches: number }[];
  fold?: 'unfolded' | 'folded';
  /**
   * 지금부터 24시간 안에 걸친 가장 이른 Device VISION 예약 구간(ISO 시각). 선택 창이 상태 칸에 보인다 (DRS-F2-06).
   * mine — 구간이 모두 요청한 사람이 Device VISION 에서 한 예약이다. 실행 창은 그 사람 이름으로 할당해 Device VISION 이 받으므로 잠그지 않는다 (LEFT-F1-55)
   */
  reservation?: { from: string; to: string; mine?: true };
}

const 목록제한ms = 5_000;
const 글 = (v: unknown) => (typeof v === 'string' ? v : '');
const 수 = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const 하나 = <T extends string>(v: unknown, 값들: readonly T[]) => (값들.includes(v as T) ? (v as T) : undefined);

/** 비전이 못 읽은 칸은 없다 — 모양이 틀린 칸도 없는 것으로 둔다. 모르는 상태는 OFFLINE 으로 본다(잡을 수 없다). 다른 플랫폼 줄은 뺀다 */
export function 디바이스로(d: Record<string, unknown>, platform: 호환성플랫폼 = 'android'): 호환성디바이스 | null {
  if (typeof d.serial !== 'string' || !시리얼.test(d.serial) || PC기기인가(d) !== (platform === 'windows')) return null;
  const displays = Array.isArray(d.displays)
    ? d.displays.flatMap((x: unknown) => {
        const v = x as { size?: unknown; inches?: unknown } | null;
        return typeof v?.size === 'string' && 수(v.inches) !== undefined ? [{ size: v.size, inches: v.inches as number }] : [];
      })
    : undefined;
  const 선택칸 = {
    marketName: typeof d.marketName === 'string' && d.marketName !== '' ? d.marketName : undefined,
    density: 수(d.density),
    inches: 수(d.inches),
    formFactor: platform === 'windows' ? ('pc' as const) : 하나(d.formFactor, ['phone', 'foldable', 'tablet'] as const),
    displays: displays !== undefined && displays.length > 0 ? displays : undefined,
    fold: 하나(d.fold, ['unfolded', 'folded'] as const),
  };
  return {
    serial: d.serial,
    platform,
    model: 글(d.model) || d.serial,
    manufacturer: 글(d.manufacturer),
    os: 글(d.osVersion),
    resolution: 글(d.resolution),
    state: 하나(d.state, 상태들) ?? 'OFFLINE',
    ...Object.fromEntries(Object.entries(선택칸).filter(([, v]) => v !== undefined)),
  };
}

/**
 * 팜이 꺼졌거나 답하지 않으면 null — 부르는 쪽이 502 FARM_UNREACHABLE 로 낸다.
 * 플랫폼을 안 주는 곳(실행 창 · 신규 작성 · 정기 실행 마법사 · execution/deviceRange.ts)은 android 라 PC 가 섞이지 않는다
 */
export async function 호환성디바이스목록(platform: 호환성플랫폼 = 'android'): Promise<호환성디바이스[] | null> {
  return (await 팜목록읽기(platform))?.devices ?? null;
}

/** Device VISION 의 UI 점검 상태. 칸이 없는 옛 Device VISION 이면 undefined 다 (도메인/호환성 §3.13 "UI 점검 꺼짐 거절") */
export type UI점검 = { on: boolean; reason?: string };

/** 디바이스 목록과 같은 응답에 실린 UI 점검 상태도 같이 읽는다. 호환성 실행 만들기가 쓴다 */
export async function 팜목록읽기(platform: 호환성플랫폼 = 'android'): Promise<{ devices: 호환성디바이스[]; uiCheck: UI점검 | undefined } | null> {
  const 팜 = 팜주소();
  if (팜 === undefined) return null;
  try {
    const res = await fetch(`${팜}/api/devices`, { headers: 팜머리(process.env, await 서버팜토큰()), signal: AbortSignal.timeout(목록제한ms) });
    // 502 하나로 묶어 내도 까닭은 로그에 남긴다 — 토큰(401) · 주소가 틀려 HTML 을 받은 것 · 팜이 꺼진 것을 가를 수 있게
    if (!res.ok) {
      console.error(`[compat] 팜 기기 목록이 HTTP ${res.status} 로 답했다`);
      return null;
    }
    const 몸 = (await res.json().catch(() => null)) as { value?: { devices?: unknown; uiCheck?: { on?: unknown; reason?: unknown } } } | null;
    const 줄들 = 몸?.value?.devices;
    const 점검 = 몸?.value?.uiCheck;
    if (!Array.isArray(줄들)) {
      console.error('[compat] 팜 기기 목록을 읽지 못했다 — DEVICE_FARM_URL 이 팜을 가리키는지 확인한다');
      return null;
    }
    const devices = 줄들.flatMap((d: unknown) => {
      const x = typeof d === 'object' && d !== null ? 디바이스로(d as Record<string, unknown>, platform) : null;
      return x === null ? [] : [x];
    });
    const uiCheck = typeof 점검?.on === 'boolean' ? { on: 점검.on, ...(typeof 점검.reason === 'string' && 점검.reason !== '' && { reason: 점검.reason }) } : undefined;
    return { devices, uiCheck };
  } catch (err) {
    console.error(`[compat] 팜 기기 목록을 못 읽었다: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

/** 선택 창이 보일 예약 범위. 실행 · 작성은 길어도 몇 시간이라 그 뒤 예약은 보이지 않는다 */
const 예약_보는_ms = 24 * 3_600_000;
/** Device VISION 은 다른 예약까지 30분도 안 남으면 사용 시작을 거절한다(안내서 7절). 그만큼 붙은 예약은 한 구간으로 본다 */
const 붙은_ms = 30 * 60_000;

/**
 * 디바이스마다 끝나지 않은 가장 이른 예약 구간 하나를 붙인다. 뒤 예약이 앞 예약 끝에서 30분 안에 시작하면 이어서 한 구간이다.
 * 앞 예약만 보내면 그 끝이 지난 뒤 화면이 뒤 예약을 몰라 잠금이 풀린다.
 * 나(요청한 사람의 Auth user id)를 주면 구간의 예약 주인이 모두 나일 때 mine 을 단다.
 * 번호표(ticket)는 Device VISION 목록에 안 실려 보지 않는다. 같은 계정이어도 번호표가 있으면 Device VISION 이 막지만, 번호표 예약은 지금 정기 실행(qahub-runner)만 만들어 사람 계정에는 없다.
 * ponytail: 내 예약 바로 뒤에 남의 예약이 이어지면 구간 전체를 남의 것으로 보고 잠근다. Device VISION 은 남의 예약 시작 전까지 쓰게 하지만 드문 경우라 구간을 나누지 않는다
 */
export function 예약붙이기(목록: readonly 호환성디바이스[], 예약들: readonly 팜예약[], 지금: number, 나?: string): 호환성디바이스[] {
  const 살아있는 = 예약들.filter((r) => !끝난상태.has(r.state) && r.end > 지금 && r.start < 지금 + 예약_보는_ms).sort((a, b) => a.start - b.start);
  const 구간 = new Map<string, { start: number; end: number; mine: boolean }>();
  for (const r of 살아있는) {
    const 내것 = 나 !== undefined && r.owner === 나;
    const 앞 = 구간.get(r.serial);
    if (앞 === undefined) 구간.set(r.serial, { start: r.start, end: r.end, mine: 내것 });
    else if (r.start < 앞.end + 붙은_ms) {
      앞.end = Math.max(앞.end, r.end);
      앞.mine &&= 내것;
    }
  }
  return 목록.map((d) => {
    const g = 구간.get(d.serial);
    return g === undefined ? d : { ...d, reservation: { from: new Date(g.start).toISOString(), to: new Date(g.end).toISOString(), ...(g.mine && { mine: true as const }) } };
  });
}

/** GET /api/compat-devices. 예약 목록을 못 읽어도 디바이스 목록은 준다. 예약 표시만 빠진다 (호환성 §7). 나는 예약붙이기와 같다 */
export async function 예약붙은디바이스목록(
  나: string | undefined,
  목록읽기: () => Promise<호환성디바이스[] | null> = 호환성디바이스목록,
  예약읽기: (지금: number, 끝: number) => Promise<팜예약[]> = (지금, 끝) => 팜예약읽기(지금, fetch, 끝),
): Promise<호환성디바이스[] | null> {
  const 지금 = Date.now();
  // 두 요청을 같이 보낸다. 예약 목록이 느려도 선택 창이 두 배로 기다리지 않게
  const [목록, 예약들] = await Promise.all([
    목록읽기(),
    예약읽기(지금, 지금 + 예약_보는_ms).catch((err: unknown) => {
      console.error(`[compat] 팜 예약 목록을 못 읽어 예약 표시 없이 준다: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }),
  ]);
  if (목록 === null || 예약들 === null) return 목록;
  return 예약붙이기(목록, 예약들, 지금, 나);
}
