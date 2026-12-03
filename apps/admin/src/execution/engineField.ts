// 실행 요청의 엔진 · 어드민 키 칸을 만든다 — 정식 실행 · 테스트 실행 · 호환성 · 기기 성능이 같이 쓴다 (도메인/게임 §3.10 결정 6 · 도메인/인증 §7 adminKey)

import { PC항목인가, type GamePopup, type Platform } from '@platform/kit';

import { 돌발팝업칸 } from '../prd/gameRoute.js';
import type { 어드민키 } from '../settings/envs.js';

/**
 * 게임 애플리케이션의 android · 윈도우 PC 항목만 엔진을 싣고, 그 대상 서버 줄에 어드민 키가 있으면 같이 싣는다. 게임의 다른 항목은 둘 다 없다.
 * 웹 · Android 앱 · API 애플리케이션 항목은 엔진 없이 어드민 키만 — 케이스가 서버 어드민 API 를 몸통 admin 으로 부른다 (2026-12-04 웹 · 앱도, 도메인/인증 §7 adminKey)
 */
export const 엔진칸 = (
  kind: string | null | undefined,
  platform: Platform,
  키?: 어드민키 | null,
): { engine?: 'GAME'; adminKey?: 어드민키 } => {
  if (kind === 'GAME') return platform === 'android' || PC항목인가(platform) ? { engine: 'GAME', ...(키 != null && { adminKey: 키 }) } : {};
  return 키 != null ? { adminKey: 키 } : {};
};

/** 게임 항목이면 그 애플리케이션 조작 맵의 돌발 팝업을 싣는다 — 테스트 실행이 쓴다. 정식 실행은 항목마다 안 읽고 한 번 읽는다 (도메인/게임 §3.10 결정 31) */
export const 돌발팝업을싣는다 = async (kind: string | null | undefined, platform: Platform, 서비스: number): Promise<{ gamePopups?: GamePopup[] }> =>
  엔진칸(kind, platform).engine === 'GAME' ? 돌발팝업칸(서비스) : {};
