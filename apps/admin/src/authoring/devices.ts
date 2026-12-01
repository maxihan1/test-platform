// 작성에 쓸 디바이스(params.devices) 입력 검사 — 새 작성 화면이 고른 Device VISION serial 목록 (도메인/작성 §7 AUTHOR params.devices · §3.6 "★ 멀티 디바이스")

import { 시리얼 } from '../perf/devices.js';
import { db } from '../settings/store.js';

const 상한 = 20;

/** Android 앱과 모바일 게임만 고른다 — PC 게임은 VISION PC 가 한 대라 나눌 것이 없다 */
async function 고를수있나(서비스: number): Promise<boolean> {
  const r = await (await db()).query<{ kind: string; game_platform: string | null }>('SELECT kind, game_platform FROM service WHERE id = $1', [서비스]);
  const 줄 = r.rows[0];
  return 줄?.kind === 'APP' || (줄?.kind === 'GAME' && 줄.game_platform === 'android');
}

/**
 * 본문 params.devices 판정. 안 왔으면 null 이고 지금처럼 AI 가 빈 디바이스 한 대를 잡는다.
 * 새 작성만 고른다 — 재실행 · 이어하기 · 이어 작성은 원본 것을 물려받아 본문에 오면 거절한다(params.ts `물려받을값` · assetStore.ts `이어작성준비`).
 * 값은 VISION 목록이 쓰는 serial 형식만 받고, VISION 에 있는지는 안 본다 — 작성이 돌 때 없거나 바쁜 것은 빼고 돈다
 */
export async function 디바이스판정(
  params: Record<string, unknown>,
  새작성: boolean,
  서비스: number,
): Promise<{ error: 'BAD_DEVICES'; detail?: 'KIND' } | null> {
  if (!Object.hasOwn(params, 'devices')) return null;
  if (!새작성) return { error: 'BAD_DEVICES' };
  if (!(await 고를수있나(서비스))) return { error: 'BAD_DEVICES', detail: 'KIND' };
  const 값 = params.devices;
  const 좋다 = Array.isArray(값) && 값.length > 0 && 값.length <= 상한 && 값.every((s) => typeof s === 'string' && 시리얼.test(s)) && new Set(값).size === 값.length;
  return 좋다 ? null : { error: 'BAD_DEVICES' };
}
