// 맵 점검의 칸 상태 파일. 걷기 명령(authoring-game-play --map)이 걷는 동안 자료 폴더에 남기고, 에이전트가 다시 검사해 서버로 보낸다 (도메인/탐색적테스트 §3.18 "맵 점검" · §7 `맵`)
// 상태 파일은 자식 계정이 쓴 것이라 에이전트가 형태를 다시 본다. 하나만 어겨도 서버가 그 목표의 기록 전체를 거절한다
import { chownSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { type 맵상태, 맵상태만들기, 맵칸, 맵칸셈, 칸크기 } from '@platform/kit/gameplay';

import { 훑기읽기 } from './authoring-game-nav-file.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';
import { 기록폴더 } from './authoring-xt-record.js';

/** §7 의 `맵` 그대로다. cells 의 글자는 0 훑지 않음 · 1 걸은 칸 · 2 갈 수 없는 칸 · 3 걷지 못한 칸 · 4 닿지 못한 칸 */
export interface 맵 { origin: [number, number]; size: [number, number]; cell: 1; cells: string }
/** 서버의 상한(§7)과 같다 */
const 칸상한 = 90_000;
/** 에이전트가 세션마다 넣는다. 이 목표의 맵 키와, 이어 걸을 이전 점검의 칸 */
const 받은파일 = 'map-goal.json';
const 상태파일 = 'map-state.json';
const 파일상한 = 20_000_000;

/** 서버가 받는 형태면 그 네 필드만 담아 돌려준다. 아니면 null */
export function 맵검사(v: unknown): 맵 | null {
  const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
  const 둘 = (x: unknown, 맞나: (n: unknown) => boolean): x is [number, number] => Array.isArray(x) && x.length === 2 && x.every(맞나);
  if (!둘(o.origin, Number.isFinite) || !둘(o.size, (n) => Number.isInteger(n) && (n as number) >= 1) || o.cell !== 1 || typeof o.cells !== 'string') return null;
  if (o.cells.length > 칸상한 || o.cells.length !== o.size[0] * o.size[1] || !/^[0-4]*$/.test(o.cells)) return null;
  return { origin: [o.origin[0], o.origin[1]], size: [o.size[0], o.size[1]], cell: 1, cells: o.cells };
}

const 읽기 = (자료: string, 이름: string): Record<string, unknown> | null => {
  try {
    const v = JSON.parse(안전히읽기(join(자료, 기록폴더), 이름, 파일상한) ?? 'null') as unknown;
    return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null; // 자식이 망가뜨린 파일이다. 맵만 빼고 나머지 기록은 보낸다
  }
};

/** 이어 걸을 이전 점검의 칸. 빌드가 같고 걷지 못한 칸이 남아 있을 때만이다. 빌드를 모르면 처음부터 걷는다 */
export function 이어걸을맵(walked: { buildNo: string | null; map: unknown } | null | undefined, 빌드: string | undefined): 맵 | null {
  if (walked == null || 빌드 === undefined || walked.buildNo !== 빌드) return null;
  const 맵 = 맵검사(walked.map);
  return 맵?.cells.includes(String(맵칸.남음)) === true ? 맵 : null;
}

/** 에이전트가 맵 목표의 세션 폴더에 넣는다. 걷기 명령이 읽는다 */
export function 맵목표쓰기(자료: string, 곳: string, 이전: 맵 | null, 자식: { uid: number; gid: number } | null): void {
  const 파일 = join(자료, 기록폴더, 받은파일);
  writeFileSync(파일, JSON.stringify({ 곳, 이전 }), { flag: 'wx' });
  if (자식 !== null) chownSync(파일, 자식.uid, 자식.gid);
}

/** 지금까지의 칸 상태. 걷기를 한 번도 부르지 않았거나 파일이 망가졌으면 null 이다 */
export function 맵읽기(자료: string): { map: 맵; 민곳: number } | null {
  const v = 읽기(자료, 상태파일);
  const map = 맵검사(v?.map);
  return map === null ? null : { map, 민곳: Array.isArray(v?.민곳) ? v.민곳.length : 0 };
}

/** 걸을 칸이 남은 맵 목표인가. 이때는 더 알게 된 것이 없는 시도를 세지 않는다. 아직 걷지 않았으면 이어 걸을 칸을 본다 */
export function 걸을칸남음(자료: string): boolean {
  const 목표 = 읽기(자료, 받은파일);
  return 목표 !== null && (맵읽기(자료)?.map ?? 맵검사(목표.이전))?.cells.includes(String(맵칸.남음)) === true;
}

/** 해 본 것과 못 해 본 것에 적을 글. 칸 수는 AI 가 적지 않고 상태에서 계산한다 */
export function 맵기록글(지금: { map: 맵; 민곳: number }, 이전: 맵 | null, 왜못: string | null): { 시도: { text: string; count: number }; 못해본것: { text: string; why: string } | null } {
  const 셈 = 맵칸셈([...지금.map.cells].map(Number));
  const 앞 = 이전 === null ? 0 : 맵칸셈([...이전.cells].map(Number)).걸음;
  const 수 = (n: number): string => n.toLocaleString('en-US');
  return {
    시도: {
      text: [
        `맵을 걸었다. 갈 수 있는 칸 ${수(셈.갈수있는)}칸 가운데 ${수(셈.걸음)}칸을 걸었다`,
        ...(앞 > 0 ? [`이번 탐색에서 걸은 것은 ${수(Math.max(0, 셈.걸음 - 앞))}칸이고 나머지는 이전 점검에서 걸었다`] : []),
        ...(셈.못닿음 > 0 ? [`세 번 걸어도 닿지 못한 칸은 ${수(셈.못닿음)}칸이다`] : []),
        ...(지금.민곳 > 0 ? [`맵 가장자리 ${수(지금.민곳)}곳에서 바깥으로 이동 키를 눌러 봤다`] : []),
      ].join('. '),
      count: 1,
    },
    못해본것: 셈.남음 === 0 || 왜못 === null ? null : { text: `걷지 못한 칸 ${수(셈.남음)}칸`, why: 왜못 },
  };
}

/** 걷기 명령이 쓰는 상태. 남긴 것이 있으면 이어서, 없으면 훑기 파일과 이전 점검의 칸으로 만든다. 만들 수 없으면 이유다 */
export function 맵상태열기(자료: string, 곳: string): { 상태: 맵상태; 남기기: () => void } | string {
  const 목표 = 읽기(자료, 받은파일);
  if (목표 === null) return '--map 은 맵 점검 목표의 탐색 세션에서만 쓴다';
  if (목표.곳 !== 곳) return `이 목표의 맵 키는 ${String(목표.곳)} 다`;
  const 상태 = 남긴상태(읽기(자료, 상태파일)) ?? 처음상태(자료, 곳, 맵검사(목표.이전));
  if (typeof 상태 === 'string') return 상태;
  if (상태.칸.length > 칸상한) return `맵이 ${String(상태.너비)} × ${String(상태.높이)} 칸이다. ${String(칸상한)}칸까지 걷는다. 이 이유를 못해본것 에 적고 끝낸다`;
  const 파일 = join(자료, 기록폴더, 상태파일);
  return {
    상태,
    남기기: () => {
      const { 최소i, 최소j, 너비, 높이, 칸, ...남은 } = 상태;
      const map: 맵 = { origin: [최소i * 칸크기, 최소j * 칸크기], size: [너비, 높이], cell: 1, cells: 칸.join('') };
      // 에이전트가 30초마다 읽는다. 쓰다 만 파일을 읽지 않게 이름을 바꿔 넣는다
      writeFileSync(`${파일}.tmp`, JSON.stringify({ 곳, map, ...남은 }));
      renameSync(`${파일}.tmp`, 파일);
    },
  };
}

function 남긴상태(v: Record<string, unknown> | null): 맵상태 | null {
  const map = 맵검사(v?.map);
  if (map === null) return null;
  const s = v as unknown as Partial<맵상태>;
  return {
    최소i: map.origin[0] / 칸크기, 최소j: map.origin[1] / 칸크기, 너비: map.size[0], 높이: map.size[1], 칸: Uint8Array.from(map.cells, Number),
    ...(s.장면 === undefined ? {} : { 장면: s.장면 }), 실패: s.실패 ?? {}, 위험: s.위험 ?? [], 민곳: s.민곳 ?? [], 이상들: s.이상들 ?? [],
  };
}

function 처음상태(자료: string, 곳: string, 이전: 맵 | null): 맵상태 | string {
  const 훑음 = 훑기읽기(자료, 곳);
  const 이전칸들 = new Map(이전 === null ? [] : [...이전.cells].map((c, k) => [`${String(이전.origin[0] / 칸크기 + (k % 이전.size[0]))},${String(이전.origin[1] / 칸크기 + Math.floor(k / 이전.size[0]))}`, Number(c)]));
  const 이전값 = (i: number, j: number): number => 이전칸들.get(`${String(i)},${String(j)}`) ?? 맵칸.훑지않음;
  const 훑기명령 = `npx tsx scripts/authoring-game-nav.ts ${자료} "${곳}" "<캐릭터 주소>"`;
  if (훑음 !== null) {
    if (훑음.끊김) return `맵 훑기가 끊겼다. \`${훑기명령}\` 를 다시 불러 끝까지 훑는다`;
    if (훑음.칸크기 !== 칸크기) return `맵 훑기의 칸 크기가 ${String(훑음.칸크기)} 다. 훑기 파일을 삭제하고 \`${훑기명령}\` 로 다시 훑는다`;
    return 맵상태만들기(훑음.열림, 훑음.막힘, 이전값);
  }
  if (이전 === null) return `맵 훑기 파일이 없다. 맵에 들어가 \`${훑기명령}\` 로 훑는다. "다 못 물었다" 고 하면 다시 부른다`;
  // 이전 점검의 칸에 훑은 결과가 그대로 들어 있다. 같은 빌드라 다시 훑지 않는다
  const 칸들 = [...이전칸들].map(([k, v]) => ({ 칸: k.split(',').map(Number) as [number, number], v }));
  return 맵상태만들기(칸들.filter((x) => x.v !== 맵칸.훑지않음 && x.v !== 맵칸.못감).map((x) => x.칸), 칸들.filter((x) => x.v === 맵칸.못감).map((x) => x.칸), 이전값);
}
