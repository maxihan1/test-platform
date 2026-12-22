// 배운 줄 적기 — 게임을 배우는 AI 가 배울 때마다 지도 줄을 적는다. 서버와 같은 규칙으로 먼저 보고 자료 폴더 game-learned.json 에 합친다 (도메인/게임 §3.10 「게임 배우기」)
// 세션은 마감 · 컨텍스트에서 바로 끊긴다 — 적은 것만 남는다. 올리는 것은 세션이 끝난 뒤 에이전트가 한다
// 쓰는 법(값은 표준 입력의 JSON): npx tsx scripts/authoring-learn-note.ts <자료 폴더> — [{ kind, key, name, learned, reqIds? }, …] · 배운 것을 지우려면 learned: null. 0 적음 · 1 안 받음 · 2 부를 수 없음
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { type 배운것, 기획서종류 } from '../apps/admin/src/prd/gameKinds.js';
import { 요소검사 } from '../apps/admin/src/prd/gameMap.js';
import { 환경비밀번호들 } from './authoring-accounts.js';
import { 게임자리, 요소상한, 지도상한 } from './authoring-game.js';
import { 계획얹기, 근거들, 배운것풀기, 안옮길종류, 얹기, 적은줄들, 정리알림, 지금지도, 지도읽기 } from './authoring-game-find.js';
import { type 판기록, 계획읽기, 나아감자리, 나아감열쇠, 값파일기록들, 판기록들, 회고기록이름 } from './authoring-learn-check.js';
import { 곳가르기, 대봄검사, 줄볼법 } from './authoring-learn-confirm.js';
import { 결과읽기, 곳셈, 맵검사, 넘김판 } from './authoring-learn-play.js';
import { 놀이시작뒤 } from './authoring-learn-io.js';
import { 회고채우기 } from './authoring-learn-retro.js';
import { 시뮬불가검사, 시뮬불가재현 } from './authoring-learn-sim.js';
import { type 지도, 글자들, 빠진게임글 } from './authoring-learn-map.js';
import { 글에있나, 끝수, 남은앞, 조각수 } from './authoring-learn-prd-table.js';
import { 계정섞였나 } from './authoring-reverse.js';
import { 새로쓰기, 안전히읽기 } from './authoring-screens-keep-io.js';
import { 배운줄걸림, 배운줄걸림안내 } from './authoring-words.js';

/** 지도의 게임이 만든 종류 → 그 종류를 쓰는 열쇠 (서버 만든종류읽기와 같은 형태) */
const 만든종류 = (지금: 지도): Map<string, string[]> =>
  new Map(지금.줄들.filter((x) => x.kind === 'KIND' && x.learned !== null).map((x) => [x.key.slice('kind:'.length), 지금.줄들.filter((y) => y.kind === x.key.slice('kind:'.length)).map((y) => y.key)]));

const 한칸 = (글: unknown): string => (typeof 글 === 'string' ? 글.replace(/\s+/g, ' ').trim() : '');
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * 판 기록으로 대조한다 — 「확인」은 판 기록 전부에서 값을 읽어 맞아야(지도 검증), 회고 줄은 칸이 맞아야 받고 기록에서 읽은 것을 채운다,
 * 계획 · 나아감 · 갈 곳 줄은 형태를 본다. 틀리면 이유 글. 회고 줄의 배운 것은 채운 것으로 바꾼다 (도메인/게임 §3.10 「지도 검증」 · 「회고」)
 */
/** 재현틀림 — 시뮬불가를 받기 전에 그 곳 판을 재현해 본다(자료 폴더에서 계산 입력을 읽어서 · 없으면 안 본다) */
type 재현틀림 = (열쇠: string, data: unknown, 줄들: readonly { kind: string; key: string; learned: 배운것 | null }[]) => string | null;
/** 값파일기록 — 펼쳐 남긴 값 파일(대봄만 본다 · 판 수 · 회고 · 맵 검사에는 안 섞는다) */
function 기록대보기(서버지도: 지도, 앞: readonly { key: string }[], 줄들: Record<string, unknown>[], 기록들: readonly 판기록[], 놀이기록: readonly 판기록[], 재현?: 재현틀림, 값파일기록: readonly 판기록[] = []): string | null {
  const 지금 = 얹기(서버지도, 적은줄들(JSON.stringify({ elements: 앞 })));
  const 이번 = new Map(줄들.map((x) => [x.key as string, x]));
  const 찾기 = (k: string): { kind: string; key: string; learned: 배운것 } | undefined => {
    const n = 이번.get(k);
    if (n !== undefined) return n.learned === null ? undefined : { kind: n.kind as string, key: k, learned: n.learned as 배운것 };
    const o = 지금.줄들.find((x) => x.key === k);
    return o === undefined || o.learned === null ? undefined : { kind: o.kind, key: o.key, learned: o.learned };
  };
  // 이번에 적는 줄까지 얹은 지도 — 못깸 · 시뮬불가가 깸 · 판 수를 셀 때 쓴다
  const 합 = [...지금.줄들.filter((y) => !이번.has(y.key)), ...줄들.map((y) => ({ kind: y.kind as string, key: y.key as string, learned: y.learned as 배운것 | null }))];
  const 곳 = 곳가르기(합);
  for (const x of 줄들) {
    const l = x.learned as 배운것 | null;
    const 열쇠 = x.key as string;
    // 올라간 버그 후보를 지우거나 다른 종류로 바꾸면 뒤집은 것과 같다 — 같은 글을 다른 ODD 열쇠로 옮기는 것만 된다
    const 서버줄 = 서버지도.줄들.find((y) => y.key === 열쇠);
    if (서버줄?.kind === 'ODD' && 서버줄.learned !== null && 서버줄.learned.belief !== 'OVERTURNED') {
      const 옮김 = 줄들.some((y) => y.key !== 열쇠 && y.kind === 'ODD' && 한칸((y.learned as 배운것 | null)?.text) === 한칸(서버줄.learned!.text));
      if ((l === null && !옮김) || x.kind !== 'ODD') return `${열쇠} — 버그 후보(ODD)는 AI 가 지우거나 다른 종류로 바꾸지 못한다. 사람이 결정 목록에서 고른다`;
    }
    if (l === null || typeof l !== 'object') continue;
    // 버그 후보는 사람만 뒤집는다 — 이 약속 전에 뒤집혀 저장된 줄은 그대로 받는다(작성-앱-배우기.md §3.6 「지도 확인 기준」 5)
    const 앞줄 = 지금.줄들.find((y) => y.key === 열쇠);
    if (x.kind === 'ODD' && l.belief === 'OVERTURNED' && !(앞줄?.kind === 'ODD' && 앞줄.learned?.belief === 'OVERTURNED')) return `${열쇠} — 버그 후보(ODD)는 AI 가 뒤집지 못한다. 덜 봄 · 확인으로 두면 사람이 결정 목록에서 고른다`;
    // 같은 것을 두 열쇠로 적으면 지도가 불고 한쪽만 고쳐져 모순이 된다(2026-11-30 CGP 회수 환급 다섯 줄)
    const 같은글 = 안옮길종류.has(x.kind as string) || 한칸(l.text) === '' ? undefined : 합.find((y) => y.key !== 열쇠 && y.kind === x.kind && y.learned !== null && 한칸(y.learned.text) === 한칸(l.text));
    if (같은글 !== undefined) return `${열쇠} — ${같은글.key} 와 글이 같다. 그 열쇠로 고쳐 적는다(옮기려면 이 열쇠로 적고 ${같은글.key} 는 learned: null)`;
    if (l.belief === 'CONFIRMED' && x.kind !== 'KIND') {
      const 걸림 = 대봄검사(l.data, [...기록들, ...값파일기록], 줄볼법({ kind: x.kind as string, learned: l }, 곳));
      if (걸림.length > 0) return `${열쇠} — 확인으로 못 받는다: ${걸림.slice(0, 5).join(' / ')}${걸림.length > 5 ? ` 외 ${걸림.length - 5}` : ''}. 덜 봄(SEEN)으로 적거나 모자란 조건으로 더 해 본다`;
    }
    if (x.kind === 'TRIAL' && 객체(l.data).볼값 !== undefined) {
      const 계획 = 계획읽기(l.data);
      if (typeof 계획 === 'string') return `${열쇠} — ${계획}`;
    }
    if (열쇠 === 나아감열쇠 && 나아감자리(l.data) === null) return `${열쇠} — data 에 얼마나 나아갔나를 읽을 자리를 { 주소, 칸? } 로 적는다(깬 맵 수 · 레벨 · 해금 수)`;
    const 상태 = 객체(l.data).상태;
    if (x.kind === 'STAGE' && 상태 !== undefined && !(상태 === '가봄' || 상태 === '안감' || ((상태 === '못감' || 상태 === '못깸') && typeof 객체(l.data).이유 === 'string'))) return `${열쇠} — data.상태 는 가봄 · 안감 · 못감 · 못깸이다(못감 · 못깸은 data.이유)`;
    const 곳틀림 = x.kind === 'STAGE' ? (맵검사(l.data, 기록들) ?? (typeof 결과읽기(l.data) === 'string' ? (결과읽기(l.data) as string) : null) ?? 시뮬불가검사(열쇠, l.data, 찾기, 객체(l.data).시뮬불가 === undefined ? 0 : (곳셈(합, 기록들).find((y) => y.열쇠 === 열쇠)?.깸 ?? 0)) ?? (객체(l.data).시뮬불가 === undefined ? null : (재현?.(열쇠, l.data, 합) ?? null))) : null;
    if (곳틀림 !== null) return `${열쇠} — ${곳틀림}`;
    if (x.kind === 'STAGE' && 상태 === '못깸') {
      // 못 깨면 넘어가는 길로 쓰지 않게 — 그 곳을 넘김판만큼 해 봐야 못깸이다(2026-11-26 사용자 「깨게 만들어야지」 · 11-27 50판을 뺌)
      // 다시 시작한 때(놀이시작) 뒤 판만 센다 · 정보 모으기(웨이브 넘기기)는 2026-12-05 부터 게임플레이에서 안 시킨다(치트 · 리서치 제안 5)
      const 셈 = 곳셈(합, 놀이기록).find((y) => y.열쇠 === 열쇠);
      if (셈 === undefined || 셈.깸 > 0 || 셈.판 < 넘김판) return `${열쇠} — 못깸은 data.결과 가 있는 곳을 ${넘김판}판 해 보고도 못 깼을 때만 적는다(지금 ${셈?.판 ?? 0}판 · 깸 ${셈?.깸 ?? 0})`;
    }
    if (x.kind === 'PLAY' && 회고기록이름(열쇠) !== null) {
      const 채운 = 회고채우기(열쇠, l, 찾기, 기록들);
      if (typeof 채운 === 'string') return `${열쇠} — 회고로 못 받는다: ${채운}`;
      x.learned = 채운;
    }
  }
  return null;
}

/**
 * fun QA 측정이 확인해 수정한 값(data.정정)은 같은 열쇠를 다시 적어도 남긴다 — 서버는 배운 것을 통째로 대체해서, 값 파일만 다시 읽은 세션이 이전 값을 적으면 수정한 값이 사라진다(결정 49).
 * 수정한 값을 빼거나 이전 값으로 되돌린 글은 안 받는다(이유 글). 앞 기록을 그대로 옮겨 적었어도 같다. 새 빌드에서 값이 달라진 것을 확인한 세션은 정정 에 { 앞, 뒤, 근거 } 를 더한다 — 그 뒤로는 더한 기록의 값을 지킨다
 */
function 정정잇기(옛: 배운것 | null | undefined, 새: unknown): { learned: unknown } | string {
  const 기록 = (v: unknown): Record<string, unknown>[] => [객체(v).정정 ?? []].flat().map(객체);
  const 앞기록 = 기록(옛?.data);
  const l = 객체(새);
  if (새 === null || 앞기록.length === 0) return { learned: 새 };
  const 더한 = 기록(l.data).filter((c) => 한칸(c.앞) !== '' && 한칸(c.뒤) !== '' && [c.근거 ?? []].flat().length > 0 && !앞기록.some((y) => ['앞', '뒤', '빌드', '요청'].every((k) => y[k] === c[k])));
  const 정정 = [...앞기록, ...더한];
  const 글 = String(l.text);
  const 잃은 = 정정.find((c, i) => {
    const [앞, 뒤] = [String(c.앞), String(c.뒤)];
    const 다시변경됨 = 정정.slice(i + 1).some((y) => 조각수(뒤, String(y.앞)) > 0 || 조각수(String(y.앞), 뒤) > 0);
    return !다시변경됨 && ((!Number.isNaN(끝수(뒤)) && !글에있나(글, 끝수(뒤))) || 남은앞(글, 앞, 뒤) > 0);
  });
  if (잃은 !== undefined) return `"${String(잃은.앞)}" 은 fun QA 측정이 확인해 "${String(잃은.뒤)}" 로 수정한 값이다(근거 ${[잃은.근거].flat().join(' · ')}). 글에 수정한 값을 적는다. 새 빌드에서 값이 달라진 것을 확인했으면 data.정정 에 { 앞: "${String(잃은.뒤)}", 뒤, 근거: [...] } 를 더해 같이 싣는다`;
  return { learned: { ...l, data: { ...객체(l.data), 정정 } } };
}

/** 앞에 적은 줄에 합친다 — 같은 열쇠는 새것이 이긴다. 틀리면 이유 글(아무것도 안 적는다 — 한 줄이 틀리면 서버가 통째로 거절한다) */
export function 합치기(서버지도: 지도, 앞: readonly { key: string }[], 새: unknown, 기록들: readonly 판기록[] = [], 놀이기록: readonly 판기록[] = 기록들, 재현?: 재현틀림, 값파일기록: readonly 판기록[] = []): { elements: { key: string }[]; 수: number } | string {
  const 줄들 = (Array.isArray(새) ? 새 : [새]) as Record<string, unknown>[];
  for (const x of 줄들) {
    if (typeof x !== 'object' || x === null || typeof x.key !== 'string') return '줄마다 kind · key · name · learned 를 적는다';
    if (!Object.hasOwn(x, 'learned')) return `${x.key} — learned 가 없다(지우려면 null)`;
    // value 는 기획서 값이다 — 본 값은 learned.data 에 적는다
    if (Object.hasOwn(x, 'value')) return `${x.key} — value 는 기획서 값이라 싣지 않는다. 잰 값은 learned.data 에 적는다`;
  }
  const 대본 = 기록대보기(서버지도, 앞, 줄들, 기록들, 놀이기록, 재현, 값파일기록);
  if (대본 !== null) return 대본;
  const 합 = new Map(앞.map((e) => [e.key, e]));
  const 서버줄 = new Map(서버지도.줄들.map((x) => [x.key, x]));
  for (const x of 줄들) {
    const { kind, key, name } = x;
    const 옛 = 서버줄.get(key as string);
    const 이은 = 정정잇기(옛?.learned, x.learned);
    if (typeof 이은 === 'string') return `${key as string} — ${이은}`;
    const { learned } = 이은;
    // 기획서에서 온 줄에 근거를 실으면 서버가 「기획서가 바뀜」을 비우고 값은 옛것 그대로다 — 다음 세션이 고칠 줄을 못 본다. 근거는 이미 있다
    const 근거 = 옛 !== undefined && 기획서종류.has(옛.kind) ? undefined : x.reqIds;
    // 서버는 근거를 통째로 바꾼다 — 앞에 확인한 요구가 빠지지 않게 합친다
    const reqIds = 근거 === undefined || 옛 === undefined || !Array.isArray(근거) ? 근거 : [...new Set([...근거들(옛), ...(근거 as unknown[])])];
    합.set(key as string, { kind, key, name, learned, ...(reqIds === undefined ? {} : { reqIds }) } as { key: string });
  }
  // 이 세션에서 적었다가 지운 줄은 서버에 없다 — 실으면 서버가 모르는 종류 · 열쇠로 볼 수 있다
  const 서버열쇠 = new Set(서버지도.줄들.map((x) => x.key));
  const elements = [...합.values()].filter((e) => (e as { learned?: unknown }).learned !== null || 서버열쇠.has(e.key));
  // 이 약속 전에 뒤집혀 저장된 버그 후보는 서버처럼 그대로 받는다
  const 본 = 요소검사({ elements }, 만든종류(서버지도), new Set(서버지도.줄들.filter((x) => x.kind === 'ODD' && x.learned?.belief === 'OVERTURNED').map((x) => x.key)));
  if ('error' in 본) {
    const 자리 = /^elements\.(\d+)/.exec(본.detail)?.[1];
    return `${자리 === undefined ? '' : `${elements[Number(자리)]?.key ?? ''} — `}${본.detail} 이 틀렸다(칸 형태는 docs/spec/도메인/게임-통로.md §7 PUT game-elements)`;
  }
  return { elements, 수: 줄들.length };
}

export function 실행(인자: string[], 입력: string, env: NodeJS.ProcessEnv = process.env): number {
  const [자료] = 인자;
  const 지도글 = 자료 === undefined ? null : 안전히읽기(자료, 게임자리.지도, 지도상한);
  if (자료 === undefined || 지도글 === null) {
    console.error('쓰는 법: npx tsx scripts/authoring-learn-note.ts <자료 폴더> — 줄은 표준 입력의 JSON. 자료 폴더에 game-map.txt 가 있어야 한다');
    return 2;
  }
  let 새: unknown;
  try {
    새 = JSON.parse(입력);
    // 옛 칸 이름(data 의 `까닭`)으로 적어도 받는다 — 지시문이 바뀌기 전에 시작한 세션이 있다
    // 줄 하나를 객체로 보내도 합치기가 받으니 그것도 풀어 준다
    const 풀기 = (r: unknown) => (typeof r === 'object' && r !== null && 'learned' in r ? { ...r, learned: 배운것풀기((r as { learned: unknown }).learned) } : r);
    새 = Array.isArray(새) ? 새.map(풀기) : 풀기(새);
  } catch {
    console.error('[배운 줄] 표준 입력을 JSON 으로 못 읽었다 — 아무것도 안 적었다');
    return 1;
  }
  // 올릴 때 섞여 있으면 그 세션 것이 통째로 안 올라간다
  if (계정섞였나(글자들(새), 환경비밀번호들(env))) {
    console.error('[배운 줄] 안 받음 — 테스트 계정 비밀번호가 들어 있다');
    return 1;
  }
  const 걸림 = 배운줄걸림(새);
  if (걸림.length > 0) {
    console.error(`[배운 줄] 안 받음 — 아무것도 안 적었다: ${배운줄걸림안내} ${걸림.join(' / ')}`);
    return 1;
  }
  const 기록들 = 판기록들(자료);
  const r = 합치기(계획얹기(자료, 지도읽기(지도글)), 적은줄들(안전히읽기(자료, 게임자리.배운글, 요소상한)), 새, 기록들, 놀이시작뒤(자료, 기록들), (열쇠, data, 줄들) => 시뮬불가재현(열쇠, data, 줄들, 자료, 기록들), 값파일기록들(자료));
  if (typeof r === 'string') {
    console.error(`[배운 줄] 안 받음 — 아무것도 안 적었다: ${r}`);
    return 1;
  }
  const 글 = JSON.stringify({ elements: r.elements });
  if (Buffer.byteLength(글) > 요소상한) {
    console.error('[배운 줄] 안 받음 — 한 세션에 적을 수 있는 크기(4MB)를 넘었다. 원본 기록은 자료 폴더에 두고 잰 값과 횟수만 적는다');
    return 1;
  }
  새로쓰기(join(자료, 게임자리.배운글), 글);
  const 빠진 = 빠진게임글(안전히읽기(자료, 게임자리.게임글, 요소상한), 지금지도(자료)!);
  console.log([`[배운 줄] ${r.수}줄 적음 · 이번 세션에 적은 줄 ${r.elements.length}`, ...(빠진.length === 0 ? [] : [`게임 안 글 가운데 지도에 안 든 문장 ${빠진.length} — ${빠진[0]!.slice(0, 80)}`]), ...정리알림(자료)].join('\n'));
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = 실행(process.argv.slice(2), readFileSync(0, 'utf8'));
