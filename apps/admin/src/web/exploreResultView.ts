// [탐색적 테스트] › [결과]의 판단과 문구. 판정 · 근거 · 종료한 이유 · 다음 미판정 · 맵 칸을 SVG 경로로 묶기 (도메인/탐색적테스트 §8.22 "[결과]")

import type { 탐색목록, 탐색상세 } from './exploreApi.js';
import { t, type 언어 } from './i18n.js';

export type 결함의심 = 탐색상세['findings'][number];
export type 실행목표 = 탐색상세['goals'][number];
export type 판정 = NonNullable<결함의심['verdict']>;
export type 결과맵 = NonNullable<실행목표['map']>;

export const 판정들 = ['CONFIRMED', 'NOT_DEFECT', 'ASK'] as const satisfies readonly 판정[];
const 판정글: Record<판정, string> = { CONFIRMED: '결함 확정', NOT_DEFECT: '결함 아님', ASK: '기획 확인' };
export const 판정이름 = (v: 판정 | null, 언어: 언어): string => t(v === null ? '미판정' : 판정글[v], 언어);
export const 판정키: Record<판정, string> = { CONFIRMED: 'C', NOT_DEFECT: 'N', ASK: 'P' };
const 근거글: Record<결함의심['basis'], string> = { PRD: 'PRD와 다름', ERROR: '게임 오류나 진행 막힘', INCONSISTENT: '앞뒤가 안 맞음' };
export const 근거이름 = (basis: 결함의심['basis'], 언어: 언어): string => t(근거글[basis], 언어);

const 종료글: { [값: string]: string } = {
  AI: 'AI가 할 것을 모두 해 보고 종료했습니다',
  NO_PROGRESS: '더 알게 된 것이 없어 종료했습니다',
  TIME: '60분이 되어 종료했습니다',
  STOPPED: '탐색이 중단되어 종료했습니다',
  LIMIT: 'Claude 사용 한도에 걸려 종료했습니다',
  NO_PC: '빈 PC가 없어 종료했습니다',
  ERROR: '오류가 나서 종료했습니다',
};
/** 목표를 종료한 이유 (§3.18 "종료하는 때"). 아직 종료하지 않았거나 모르는 값이면 null */
export function 종료이유(reason: string | null, 언어: 언어): string | null {
  const 글 = reason === null ? undefined : 종료글[reason];
  return 글 === undefined ? null : t(글, 언어);
}

/** 사람이 판정하는 것 */
export const 재현된 = (run: 탐색상세): 결함의심[] => run.findings.filter((f) => f.repro.state === 'REPRODUCED');
/** [재현 안 됨]에 두는 것. 확인 전(WAITING)은 아직 어느 쪽도 아니다 */
export const 재현안된 = (run: 탐색상세): 결함의심[] => run.findings.filter((f) => f.repro.state === 'NOT_REPRODUCED' || f.repro.state === 'NOT_CHECKED');

/** 가장 최근에 종료된 탐색. 시작하기 전에 중단한 것은 볼 결과가 없어 건너뛴다 */
export const 최근종료 = (runs: 탐색목록['runs']): number | undefined => runs.find((r) => r.startedAt !== null && r.status !== 'PENDING' && r.status !== 'RUNNING')?.id;

export type 필터 = 'all' | 'open' | 'confirmed';
export const 맞나 = (f: 결함의심, 필터: 필터): boolean => 필터 === 'all' || (필터 === 'open' ? f.verdict === null : f.verdict === 'CONFIRMED');

/** 판정한 뒤 갈 곳. 뒤쪽 미판정이 먼저이고 없으면 앞쪽이다. 호환성 판정과 같다 */
export function 다음미판정(보일: 결함의심[], id: number): number | null {
  const n = 보일.findIndex((f) => f.id === id);
  return [...보일.slice(n + 1), ...보일.slice(0, Math.max(n, 0))].find((f) => f.verdict === null)?.id ?? null;
}

/** 이슈가 있거나 등록하는 중이면 서버가 판정 변경을 거절한다 */
export const 등록됐나 = (f: 결함의심): boolean => f.issue !== null && !('state' in f.issue && f.issue.state === 'GAVE_UP');

const 보관ms = 30 * 24 * 60 * 60 * 1000;
/** Device VISION 이 녹화를 삭제하는 30일이 지났나 */
export const 보관지났나 = (녹화한때: string, 지금 = Date.now()): boolean => 지금 - Date.parse(녹화한때) > 보관ms;

export interface 칸묶음 {
  /** SVG path. 가로로 이어진 칸을 네모 하나로 묶는다 */
  d: string;
  수: number;
}
/**
 * 칸 상태마다 경로 하나. 칸마다 요소를 만들면 90,000칸에서 화면이 멈춘다.
 * 칸의 첫 줄이 origin 이고 줄이 뒤로 갈수록 세로(z)가 커진다. 게임에서 위쪽 이동 키가 z 를 키우므로 큰 쪽을 위에 그린다.
 * 닿지 못한 칸(4)은 걷지 못한 칸(3)과 같은 색이라 함께 묶고(§7 `map`) 수만 따로 센다. 목표 후보의 이유에 적는 칸 수에는 4가 들어가지 않는다
 */
export function 맵묶기(m: 결과맵): Record<'0' | '1' | '2' | '3', 칸묶음> & { 닿지못함: number } {
  const [가로, 세로] = m.size;
  const 답 = { 0: { d: '', 수: 0 }, 1: { d: '', 수: 0 }, 2: { d: '', 수: 0 }, 3: { d: '', 수: 0 }, 닿지못함: m.cells.split('4').length - 1 };
  const 상태 = (i: number): '0' | '1' | '2' | '3' => (m.cells[i] === '4' ? '3' : (m.cells[i] as '0' | '1' | '2' | '3'));
  for (let 줄 = 0; 줄 < 세로; 줄 += 1) {
    for (let x = 0; x < 가로; ) {
      const 것 = 상태(줄 * 가로 + x);
      let 끝 = x + 1;
      while (끝 < 가로 && 상태(줄 * 가로 + 끝) === 것) 끝 += 1;
      답[것].d += `M${String(x)} ${String(세로 - 1 - 줄)}h${String(끝 - x)}v1h-${String(끝 - x)}z`;
      답[것].수 += 끝 - x;
      x = 끝;
    }
  }
  return 답;
}

/** 게임 좌표를 그림의 자리로. 맵 밖으로 나간 결함 의심도 가장자리에 보이게 한다 */
export function 핀자리(m: 결과맵, [x, z]: [number, number]): [number, number] {
  const 안 = (v: number, 끝: number): number => Math.min(Math.max(v, 0), 끝);
  return [안(x - m.origin[0], m.size[0]), 안(m.size[1] - (z - m.origin[1]), m.size[1])];
}
