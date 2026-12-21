// fun QA 정답지 비교 — 시뮬레이션 · 실제 플레이가 끝난 뒤 에이전트가 사람 싱크 측정 데이터(funqa-reference)를 받아 맵별 사람 기록 엔진 싱크(refSync)와 칸별 사람 최선 작전 클리어율(reference)을 리포트 learn 에 단다 (도메인/게임-플레이 "정답지 비교" · 결정 48)
// AI 세션에는 넘기지 않는다. 받은 파일은 자식 계정 비교 프로세스가 읽고 나면 바로 지운다 — 뒤에 띄우는 세션이 없어도 자료 폴더에 남기지 않는다
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import type { 펀QA정답지 } from '../apps/admin/src/authoring/funQaReference.js';
import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
import { type 설계, type 선택, 선택파일, 설계파일, 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { 엔진싱크 } from './authoring-funqa-engine-sync.js';
import type { 측정기록 } from './authoring-funqa-learn.js';
import { 틀만들기 } from './authoring-funqa-sim.js';
import { 서버시계로 } from './funqa-sync/extract-hand.js';
import { 지도읽기 } from './authoring-game-find.js';
import { 게임자리 } from './authoring-game.js';
import { 부른다 } from './authoring-io.js';
import { type 화면통로, 안전히읽기 } from './authoring-screens-keep-io.js';

export const 정답지파일 = (자료: string): string => join(자료, 'funqa-ref', '정답지.json');
export const 정답지싱크파일 = (자료: string): string => join(자료, 설계폴더, '확인', '정답지싱크.json');

const 객체 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * 맵의 게임 장면 이름과 거점 HP 칸 이름 — 지도 STAGE 줄의 data.장면 · data.맵.지킬것.칸. 사람 기록의 scene · 변화 prop 이 같은 이름이다(2026-12-12 CAT 운영 DB 확인).
 * 장면이 없으면 맞출 수 없어 null, 칸이 없으면 엔진 싱크만 못 낸다
 */
export function 맵장면(지도글: string, 맵: string): { 장면: string; hp: string | null } | null {
  const data = 지도읽기(지도글).줄들.find((x) => x.kind === 'STAGE' && x.key === 맵)?.learned?.data;
  if (!객체(data) || typeof data['장면'] !== 'string') return null;
  const 지킬것 = 객체(data['맵']) ? data['맵']['지킬것'] : undefined;
  return { 장면: data['장면'], hp: 객체(지킬것) && typeof 지킬것['칸'] === 'string' && 지킬것['칸'] !== '' ? 지킬것['칸'] : null };
}

/** 사람 기록(real.ts 출력)이 재현에 쓸 형태인가 — 행동기록 · 변화가 목록이고 시작이 수다 */
const 기록형태 = (v: unknown): v is 측정기록 =>
  객체(v) && typeof v['시작'] === 'number' && 객체(v['기록']) && Array.isArray(v['기록']['행동기록']) && Array.isArray(v['변화']);

/**
 * 자식 계정 비교(authoring-funqa.ts <자료> 정답지) — 맵마다 같은 장면 사람 기록을 AI 세계 코드로 재현한 엔진 싱크의 평균을 정답지싱크파일에 쓴다.
 * 남은 적 값 이름이 지도에 게임 공통으로 없어 시계는 맞추지 않는다(판 시작부터 비교 · 2026-12-12 FQS-F5-04 시작 질문).
 * ponytail: 사람 기록의 판 시작과 시뮬 0초가 첫 웨이브 쉬는 시간만큼 어긋날 수 있다. 지도에 남은 적 칸이 생기면 그 이름을 적 키로 준다
 */
export function 정답지싱크재기(자료: string): string[] {
  const 고른 = 읽기<선택>(선택파일(자료));
  const 설 = 읽기<설계>(설계파일(자료));
  const 정답 = 읽기<펀QA정답지>(정답지파일(자료));
  const 지도글 = 안전히읽기(자료, 게임자리.지도, 20_000_000);
  if (고른 === null || 설 === null || 정답 === null || 지도글 === null || !Array.isArray(정답.plays)) return ['선택 · 설계 · 정답지 · 지도 파일이 없다'];
  const 결과: Record<string, number> = {};
  for (const 맵 of 고른.maps) {
    const 곳 = 맵장면(지도글, 맵);
    const 기록들 = 곳 === null || 곳.hp === null ? [] : 정답.plays.filter((p) => p.scene === 곳.장면).map((p) => p.data).filter(기록형태).map(서버시계로);
    if (기록들.length === 0) continue;
    const { m, 걷기 } = 틀만들기(자료, 설, 맵);
    // 사람 기록(real.ts)의 변화 시각은 게임 PC 시계라 행동 시각(측정 서버)과 같은 시계로 옮긴 뒤 재현한다(sync.ts 와 같은 값이 나오게)
    const 싱크들 = 기록들.flatMap((x) => {
      try {
        const r = 엔진싱크(m, x, { hp: 곳!.hp! }, 걷기);
        return '싱크' in r ? [r.싱크] : [];
      } catch {
        // 형태가 맞아도 재현이 못 도는 기록(옛 엔진 행동 이름 등)은 평균에서 뺀다 — 비교는 기록이라 리포트를 막지 않는다
        return [];
      }
    });
    if (싱크들.length > 0) 결과[맵] = Math.round((싱크들.reduce((a, v) => a + v, 0) / 싱크들.length) * 1000) / 1000;
  }
  mkdirSync(dirname(정답지싱크파일(자료)), { recursive: true });
  writeFileSync(정답지싱크파일(자료), JSON.stringify(결과));
  return [];
}

/**
 * 에이전트 — 정답지를 받아 배움에 refSync · reference 를 단다. 정답지를 못 받거나 비어 있으면 배움 그대로다(비교 칸이 빈다).
 * reference 는 칸(맵 × 인원)마다 같은 장면 · 인원의 사람 최선 작전 클리어율이다. 서버가 이미 작전마다 집계해 가장 높은 것을 준다
 */
export async function 정답지비교(통로: 화면통로, 자료: string, 고른: 선택, 배움: 시뮬배움, 지도글: string, 검사: () => Promise<string[]>, 알린다: (글: string) => void): Promise<시뮬배움> {
  let 정답: 펀QA정답지;
  try {
    const 답 = await 부른다(통로.주소기지, 통로.토큰, `/authoring/requests/${통로.번호}/funqa-reference`);
    if (답.status !== 200 || !객체(답.몸) || !Array.isArray(답.몸['plays']) || !Array.isArray(답.몸['best'])) throw new Error(`서버 ${답.status}`);
    정답 = 답.몸 as unknown as 펀QA정답지;
  } catch (e) {
    알린다(`fun QA 정답지를 받지 못해 비교 없이 리포트를 만든다: ${e instanceof Error ? e.message : String(e)}`);
    return 배움;
  }
  const 장면들 = new Map(고른.maps.map((맵) => [맵, 맵장면(지도글, 맵)] as const));
  const reference = 고른.maps.flatMap((맵) => 고른.players.flatMap((n) => {
    const 곳 = 장면들.get(맵);
    const b = 곳 === null || 곳 === undefined ? undefined : 정답.best.find((x) => x.scene === 곳.장면 && x.players === n);
    return b === undefined || typeof b.plan !== 'string' || b.plan === '' || !Number.isFinite(b.clear) ? [] : [{ stage: `${맵}@${n}P`, clear: Math.min(1, Math.max(0, b.clear)), plan: b.plan.slice(0, 100) }];
  }));
  let 싱크: Record<string, unknown> = {};
  if (정답.plays.length > 0) {
    try {
      mkdirSync(dirname(정답지파일(자료)), { recursive: true });
      writeFileSync(정답지파일(자료), JSON.stringify({ plays: 정답.plays, best: [] }));
      rmSync(정답지싱크파일(자료), { force: true });
      const 틀림 = await 검사();
      if (틀림.length > 0) 알린다(`fun QA 사람 기록 엔진 싱크를 내지 못했다: ${틀림.join(' / ')}`);
      싱크 = 읽기<Record<string, unknown>>(정답지싱크파일(자료)) ?? {};
    } catch (e) {
      // 몇 시간 실행한 시뮬 · 실제 플레이를 비교 하나 때문에 잃지 않게 알리고 비교 없이 간다
      알린다(`fun QA 사람 기록 엔진 싱크를 내지 못했다: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      rmSync(dirname(정답지파일(자료)), { recursive: true, force: true });
      rmSync(정답지싱크파일(자료), { force: true });
    }
  }
  const 비율 = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null);
  return { ...배움, maps: 배움.maps.map((m) => ({ ...m, refSync: 비율(싱크[m.map]) })), reference };
}
