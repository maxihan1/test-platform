// Device VISION 예약 목록(GET /api/reservations)을 qahub-runner 토큰으로 읽는다. DB 를 쓰지 않아 디바이스 목록(compat/devices.ts)도 불러 쓴다
// 쓰는 곳: 마법사 맞물림 확인(sched/deviceBusy.ts · 정기실행 §7) · 선택 창 예약 표시(호환성 §7 compat-devices reservation · DRS-F2-06)

import { z } from 'zod';

import { 팜머리, 팜_제한_ms, 팜주소 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { 팜못닿음 } from './reserveFarm.js';

export interface 팜예약 { id: string; serial: string; owner?: string; start: number; end: number; state: string }

/** 이제 아무것도 막지 않는 예약 상태 */
export const 끝난상태 = new Set(['done', 'noShow', 'cancelled']);

// owner 는 Device VISION 이 인증을 켰을 때만 싣는다
const 팜예약모양 = z.object({ id: z.string(), serial: z.string(), owner: z.string().optional(), start: z.number(), end: z.number(), state: z.string() });
const 팜답모양 = z.object({ value: z.object({ reservations: z.array(팜예약모양) }) });

/** 지금 ~ 끝 사이에 걸친 예약. 응답은 { value } 안에 담겨 온다. 닿지 못하거나 형태가 틀리면 팜못닿음 */
export async function 팜예약읽기(지금: number, 부르기: typeof fetch, 끝 = 지금 + 14 * 86_400_000): Promise<팜예약[]> {
  const 팜 = 팜주소();
  if (팜 === undefined) throw new 팜못닿음('Device VISION 주소(DEVICE_FARM_URL)가 없습니다');
  const 토큰 = await 서버팜토큰();
  let res: Response;
  try {
    res = await 부르기(`${팜}/api/reservations?from=${String(지금)}&to=${String(끝)}`, { headers: 팜머리(process.env, 토큰), signal: AbortSignal.timeout(팜_제한_ms) });
  } catch (err) {
    throw new 팜못닿음(`Device VISION 예약 목록: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (res.status !== 200) throw new 팜못닿음(`Device VISION 예약 목록: HTTP ${res.status}`);
  const 답 = 팜답모양.safeParse(await res.json().catch(() => null));
  if (!답.success) throw new 팜못닿음('Device VISION 예약 목록: 모르는 응답 형태입니다');
  return 답.data.value.reservations;
}
