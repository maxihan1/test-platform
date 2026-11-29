// 맵의 못 심는 곳을 빌드에서 미리 만든다 — 빌드 데이터가 꺼낸 장면 충돌체(game-scene-colliders.json) 가운데 막는 층의 것을 식물 반지름만큼 넓혀 game-nav 에 남긴다. 시뮬 계산 · 판 여는 검사가 그 안 자리후보를 뺀다 (도메인/게임 §3.10 「맵 파악」)
// 쓰는 법: npx tsx scripts/authoring-game-plant-map.ts <자료 폴더> <곳 열쇠> <장면 이름> --층 <번호,번호…> --여유 <식물 반지름>
// 2026-11-29 사용자 「전체맵을 미리 뽑아 놓는거지?」 — 판 직전 심기 묻기만으로는 AI 가 막힌 곳을 모른 채 자리후보를 골랐다. 16114 대조: 맵 훑기는 이름(PlantBlocking · PathBlock)으로 골라 열째 맵 「Obstacles」 · 「Water」 상자를 놓쳤고, 점이 상자 안인지만 봐 식물 반지름을 안 셌다
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { type 막음모양, type 빌드막음, 빌드막음파일 } from './authoring-game-nav-file.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

const 장면파일상한 = 50_000_000;
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 수 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const 점인가 = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(수);

/** 충돌체 줄 하나의 모양을 여유만큼 넓힌다 — 상자는 반 변마다(모서리는 조금 더 넓다 · 넉넉한 쪽), 원은 반지름에. 모양이 틀리면 null */
export function 넓히기(모양: unknown, 여유: number): 막음모양 | null {
  const m = 객체(모양);
  if (!점인가(m.중심)) return null;
  if (수(m.반지름)) return { 중심: m.중심, 반지름: m.반지름 + 여유 };
  return 점인가(m.반) && 수(m.각) ? { 중심: m.중심, 반: [m.반[0] + 여유, m.반[1] + 여유], 각: m.각 } : null;
}

/** 장면 충돌체 표에서 그 장면 · 막는 층의 켜진 충돌체를 모은다 — 트리거도 막는다(Unity 겹침 묻기는 기본으로 트리거도 센다). 모양이 없는 것(메시 · 지형)은 모름에 이름만 */
export function 빌드막음만들기(표: unknown, 장면: string, 층: readonly number[], 여유: number): Pick<빌드막음, '못심음' | '모름'> | { 틀림: string } {
  const 장면들 = 객체(표);
  const 줄들 = 장면들[장면];
  if (!Array.isArray(줄들)) return { 틀림: `장면 ${장면} 이 빌드에 없다 — 있는 장면: ${Object.keys(장면들).join(' · ') || '없음'}` };
  const 못심음: 막음모양[] = [];
  const 모름: string[] = [];
  for (const v of 줄들) {
    const x = 객체(v);
    if (!수(x.층) || !층.includes(x.층)) continue;
    const 모양 = 넓히기(x.모양, 여유);
    if (모양 === null) 모름.push(String(x.이름 ?? '?'));
    else 못심음.push(모양);
  }
  return { 못심음, 모름 };
}

const 쓰는법 = '쓰는 법: npx tsx scripts/authoring-game-plant-map.ts <자료 폴더> <곳 열쇠> <장면 이름> --층 <번호,번호…> --여유 <식물 반지름> — 빌드 데이터를 꺼낸 자료 폴더에서 부른다(게임을 안 켠다)';

/** 명령 입출력 — 0 남겼다 · 1 장면 충돌체가 없다 · 2 인자가 틀렸다 */
export function 실행(인자: string[], 때 = new Date()): number {
  const 남음: string[] = [];
  let 층: number[] | null = null;
  let 여유: number | null = null;
  for (let k = 0; k < 인자.length; k += 1) {
    if (인자[k] === '--층' && 인자[k + 1] !== undefined) {
      const 조각 = 인자[++k]!.split(',').map((x) => x.trim());
      const 들 = 조각.map(Number);
      층 = 조각.every((x) => /^\d+$/.test(x)) && 들.every((n) => n < 32) ? 들 : null;
    } else if (인자[k] === '--여유' && 인자[k + 1] !== undefined) {
      const 글 = 인자[++k]!.trim();
      const n = Number(글);
      여유 = 글 !== '' && Number.isFinite(n) && n >= 0 ? n : null;
    } else 남음.push(인자[k]!);
  }
  const [자료, 곳, 장면] = 남음;
  if (자료 === undefined || 곳 === undefined || 장면 === undefined || 남음.length > 3 || 층 === null || 층.length === 0 || 여유 === null) {
    console.error(`[못 심는 곳] 인자가 틀렸다\n${쓰는법}`);
    return 2;
  }
  const 글 = 안전히읽기(자료, 게임자리.장면충돌체, 장면파일상한);
  let 표: unknown;
  try {
    표 = 글 === null ? null : JSON.parse(글);
  } catch {
    표 = null;
  }
  if (표 === null && existsSync(join(자료, 게임자리.장면충돌체))) {
    console.error(`[못 심는 곳] ${자료}/${게임자리.장면충돌체} 를 못 읽었다(${장면파일상한} 바이트를 넘거나 깨졌다)`);
    return 1;
  }
  if (표 === null) {
    console.error(`[못 심는 곳] ${자료}/${게임자리.장면충돌체} 가 없다 — 빌드 데이터를 꺼낼 때 같이 생긴다(Mono 빌드만 · IL2CPP 는 없다). 없으면 맵 훑기 · 심기 묻기로 간다`);
    return 1;
  }
  const r = 빌드막음만들기(표, 장면, 층, 여유);
  if ('틀림' in r) {
    console.error(`[못 심는 곳] ${r.틀림}`);
    return 2;
  }
  const 남길: 빌드막음 = { 곳, 장면, 층, 여유, ...r, 때: 때.toISOString() };
  mkdirSync(dirname(빌드막음파일(자료, 곳)), { recursive: true });
  writeFileSync(빌드막음파일(자료, 곳), JSON.stringify(남길));
  console.log(`[못 심는 곳] ${곳} · 장면 ${장면} · 층 ${층.join(',')} · 여유 ${여유} — 못 심는 곳 ${r.못심음.length}${r.모름.length === 0 ? '' : ` · 모양을 모르는 막는 층 충돌체 ${r.모름.length}개(${r.모름.slice(0, 5).join(' · ')}) — 그 둘레는 심기 묻기로 거른다`} → ${빌드막음파일(자료, 곳)}`);
  return 0;
}

if (process.argv[1] !== undefined && /authoring-game-plant-map\.[tj]s$/.test(process.argv[1])) process.exit(실행(process.argv.slice(2)));
