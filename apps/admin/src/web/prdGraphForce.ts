// [PRD 관리 › 기능 그래프]의 자리 계산 — 기능 묶음이 가운데(애플리케이션)에 이어진 채 서로 밀어 스스로 자리를 잡는다(force 배치)
// 순수 계산이다. 화면(PrdGraph.tsx)이 한 장면에 한 걸음씩 불러 움직임을 그린다. 새 의존성 없이 필요한 힘 셋만 둔다
// 점은 기능 묶음뿐이다 — 펼친 묶음의 요구사항 · 케이스는 묶음 옆에 줄 맞춰 붙고(prdGraphView.ts 덩이놓기) 그 자리만큼 묶음의 네모가 커진다

import { 라벨틈, 반지름 } from './prdGraphView.js';

export interface 점 {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  라벨폭: number;
  /** 가운데의 왼쪽에 섰나 — 접힌 묶음은 라벨을, 펼친 묶음은 딸린 줄을 바깥쪽에 둔다. 펼친 묶음은 화면이 정해 준 쪽을 지킨다 */
  왼쪽: boolean;
  /** 펼친 묶음 옆에 붙은 줄들의 크기. 접혔으면 둘 다 0 이다 */
  덩이폭: number;
  덩이높이: number;
}

const 선길이 = 170;
// 펼친 묶음의 라벨과 접힌 묶음들의 고리 사이 틈
const 펼친틈 = 16;
const 펼친세기 = 0.1;
// 선은 느슨하다 — 묶음이 수십 건이라 한 고리에 다 못 선다. 밀려난 묶음이 바깥 고리로 나가게 둔다
const 선세기 = 0.05;
const 미는힘 = { 가운데: 320, 묶음: 150 };
// 이 거리 밖의 묶음끼리는 밀지 않는다 — 끝없이 밀면 묶음이 수십 건일 때 고리가 화면보다 커진다
const 미는거리 = 320;
const 상자틈 = 4;
const 겹침세기 = 0.7;
// 한 걸음에 겹침으로 밀리는 거리의 상한 — 묶음을 펼치면 큰 네모가 갑자기 생겨 이웃이 한 장면에 수백 px 튄다
const 밀림상한 = 9;
// 속도를 조금씩만 줄인다 — 한 걸음에 다 가 버리면 움직임이 안 보이고 자리가 순간에 변경된다
const 감속 = 0.78;
const 황금각 = Math.PI * (3 - Math.sqrt(5));

export const 처음온도 = 1;
export const 다시온도 = 0.6;
export const 멈춤온도 = 0.002;
// 약 2.5초(60장면 기준 150걸음)에 멈춘다
const 식는비 = 1 - Math.pow(멈춤온도, 1 / 150);

// 다 식은 뒤에도 네모가 겹쳐 있으면 이만큼은 더 떼어 본다 — 다 펼치면 큰 네모 수십 건이 식기 전에 다 못 떨어진다
export const 더푸는걸음 = 400;

/** 다음 걸음의 온도. 온도가 힘의 크기라 식을수록 덜 움직이다 멈춘다 */
export function 식히기(온도: number): number {
  return 온도 * (1 - 식는비);
}

/** 기능 묶음이 변경되면 점을 맞춘다. 남은 묶음은 자리를 그대로 두고, 새 묶음은 가운데 곁에서 시작해 밖으로 퍼진다 */
export function 점맞추기(앞: ReadonlyMap<string, 점>, 묶음들: { id: string; 라벨폭: number }[]): Map<string, 점> {
  return new Map(
    묶음들.map((m, i) => {
      // 같은 자리에서 시작하면 미는 방향이 없다 — 황금각으로 돌려 가며 조금씩 떼어 둔다
      const [각, 거리] = [i * 황금각, 24 + 7 * Math.sqrt(i)];
      const 있던 = 앞.get(m.id);
      const 새 = { id: m.id, x: 거리 * Math.cos(각), y: 거리 * Math.sin(각), vx: 0, vy: 0, 왼쪽: Math.cos(각) < 0, 덩이폭: 0, 덩이높이: 0 };
      return [m.id, { ...(있던 ?? 새), 라벨폭: m.라벨폭 }];
    }),
  );
}

/** 묶음과 그 라벨, 펼쳤으면 딸린 줄까지 차지하는 네모 — 겹침 풀기와 화면 맞추기가 같이 쓴다 */
export function 상자(p: 점, x = p.x, y = p.y): { x0: number; y0: number; x1: number; y1: number } {
  const r = 반지름.feature;
  const 라벨 = r + 라벨틈 + p.라벨폭;
  // 펼친 묶음은 딸린 줄이 바깥쪽을 쓰니 라벨이 안쪽으로 간다
  const [안쪽, 바깥쪽] = p.덩이폭 > 0 ? [라벨, Math.max(r, p.덩이폭)] : [r, 라벨];
  const 반높이 = Math.max(r, p.덩이높이 / 2);
  return { x0: x - (p.왼쪽 ? 바깥쪽 : 안쪽), y0: y - 반높이, x1: x + (p.왼쪽 ? 안쪽 : 바깥쪽), y1: y + 반높이 };
}

const 가운데상자 = { x0: -반지름.app, y0: -반지름.app, x1: 반지름.app, y1: 반지름.app };

/** 한 걸음 — 선이 당기고, 서로 밀고, 겹친 네모를 떼고, 속도만큼 옮긴다. 가운데(애플리케이션)는 (0, 0) 에 박혀 있다. 아직 겹친 네모가 있었으면 true */
export function 한걸음(점들: ReadonlyMap<string, 점>, 온도: number): boolean {
  const 목록 = [...점들.values()];
  // 접힌 묶음들이 차지하는 고리의 어림 반지름 — 펼친 묶음이 그 바로 밖에 선다.
  // 지금 자리에서 재지 않는다. 펼친 묶음에 밀려난 묶음을 재면 그만큼 더 나가고 또 밀어 끝없이 멀어진다
  const 접힌것 = 목록.filter((p) => p.덩이폭 === 0);
  const 고리 = 선길이 + 14 * Math.sqrt(접힌것.length) + Math.max(0, ...접힌것.map((p) => p.라벨폭));
  for (const p of 목록) {
    const [dx, dy] = [p.x + p.vx, p.y + p.vy];
    const 밀림 = (미는힘.가운데 * 온도) / Math.max(p.x * p.x + p.y * p.y, 100);
    p.vx += p.x * 밀림;
    p.vy += p.y * 밀림;
    if (p.덩이폭 > 0) {
      // 펼친 묶음은 고리의 옆으로 나간다 — 화면이 가로로 넓어, 딸린 줄이 위아래로 나가면 그림이 세로로 길어져 글자가 작아진다
      const 안쪽 = 반지름.feature + 라벨틈 + p.라벨폭 + 펼친틈;
      // 식어 가도 이 힘은 덜 줄인다 — 고리를 가로질러 나가야 해서 다 식기 전에 닿지 못하면 고리 안에 걸린 채 멈춘다.
      // 다 식은 뒤(온도 0)에는 끈다 — 겹친 네모를 떼는 걸음에서 계속 당기면 여럿을 펼쳤을 때 서로 눌려 끝내 안 떨어진다
      const 세기 = 온도 === 0 ? 0 : 펼친세기 * Math.max(온도, 0.3);
      p.vx += ((p.왼쪽 ? -1 : 1) * (고리 + 안쪽) - dx) * 세기;
      p.vy -= dy * 세기;
      continue;
    }
    // 경계에서 좌우로 떨지 않게 12px 넘게 넘어가야 뒤집는다
    if (p.왼쪽 ? p.x > 12 : p.x < -12) p.왼쪽 = !p.왼쪽;
    const 거리 = Math.hypot(dx, dy) || 1;
    const 당김 = ((거리 - 선길이) / 거리) * 온도 * 선세기;
    p.vx -= dx * 당김;
    p.vy -= dy * 당김;
  }
  // 묶음은 많아야 백여 건이라 모든 짝을 다 본다
  for (let i = 0; i < 목록.length; i += 1) {
    for (let j = i + 1; j < 목록.length; j += 1) {
      const [p, q] = [목록[i]!, 목록[j]!];
      let dx = q.x - p.x;
      const dy = q.y - p.y;
      // 같은 자리면 방향이 없다 — 한쪽으로 정해 둔다
      if (dx === 0 && dy === 0) dx = 0.01;
      if (dx * dx + dy * dy > 미는거리 * 미는거리) continue;
      const 밀림 = (미는힘.묶음 * 온도) / Math.max(dx * dx + dy * dy, 100);
      p.vx -= dx * 밀림;
      p.vy -= dy * 밀림;
      q.vx += dx * 밀림;
      q.vy += dy * 밀림;
    }
  }
  const 상자들 = 목록.map((p) => 상자(p, p.x + p.vx, p.y + p.vy));
  let 겹쳤나 = false;
  for (let i = 0; i < 목록.length; i += 1) {
    // 박혀 있는 가운데는 안 움직이니 묶음이 다 물러난다
    겹쳤나 = 겹침풀기(목록[i]!, 상자들[i]!, null, 가운데상자) || 겹쳤나;
    for (let j = i + 1; j < 목록.length; j += 1) 겹쳤나 = 겹침풀기(목록[i]!, 상자들[i]!, 목록[j]!, 상자들[j]!) || 겹쳤나;
  }
  // 한 걸음에 가는 거리의 상한 — 처음에는 묶음이 한자리에 겹쳐 있어 미는 힘이 다 더해지면 한두 장면에 끝까지 튄다. 식을수록 느려진다.
  // 다 식은 뒤(온도 0)는 겹친 네모만 떼는 걸음이라 다시 빠르게 간다
  const 최고 = 온도 === 0 ? 14 : 4 + 10 * 온도;
  for (const p of 목록) {
    p.vx *= 감속;
    p.vy *= 감속;
    const 빠르기 = Math.hypot(p.vx, p.vy);
    if (빠르기 > 최고) {
      p.vx *= 최고 / 빠르기;
      p.vy *= 최고 / 빠르기;
    }
    p.x += p.vx;
    p.y += p.vy;
  }
  return 겹쳤나;
}

type 네모 = ReturnType<typeof 상자>;

/** 네모가 겹치면 덜 겹친 방향으로 뗀다. 라벨이 가로로 길어 대개 위아래로 떨어진다 */
function 겹침풀기(p: 점, a: 네모, q: 점 | null, b: 네모): boolean {
  const 가로 = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + 상자틈;
  const 세로 = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + 상자틈;
  if (가로 <= 0 || 세로 <= 0) return false;
  const 몫 = q === null ? 1 : 0.5;
  // 펼친 묶음의 딸린 줄 자리에 든 접힌 묶음은 위아래로만 민다 — 옆으로 밀면 줄 너머 바깥에 혼자 남아 가운데로 가는 선이 줄을 가로지른다
  const [펼친, 접힌] = q === null || p.덩이폭 > 0 === q.덩이폭 > 0 ? [null, null] : p.덩이폭 > 0 ? [p, q] : [q, p];
  const 줄자리안 = 펼친 !== null && 접힌 !== null && (펼친.왼쪽 ? 접힌.x < 펼친.x : 접힌.x > 펼친.x);
  if (세로 <= 가로 || 줄자리안) {
    const 밀기 = (a.y0 + a.y1 <= b.y0 + b.y1 ? 1 : -1) * Math.min(밀림상한, 세로 * 몫 * 겹침세기);
    p.vy -= 밀기;
    if (q !== null) q.vy += 밀기;
  } else {
    const 밀기 = (a.x0 + a.x1 <= b.x0 + b.x1 ? 1 : -1) * Math.min(밀림상한, 가로 * 몫 * 겹침세기);
    p.vx -= 밀기;
    if (q !== null) q.vx += 밀기;
  }
  // 틈만 닿은 것은 겹친 것으로 안 센다 — 세면 다 떨어진 뒤에도 끝없이 움직인다
  return Math.min(가로, 세로) > 상자틈;
}

/** 멈출 때까지 한 번에 돈다 — 움직임 줄이기를 켠 사람에게는 자리가 잡힌 그림만 보인다 */
export function 끝까지(점들: ReadonlyMap<string, 점>, 온도: number): void {
  let 겹쳤나 = false;
  for (let 남은 = 온도; 남은 >= 멈춤온도; 남은 = 식히기(남은)) 겹쳤나 = 한걸음(점들, 남은);
  for (let 걸음 = 0; 겹쳤나 && 걸음 < 더푸는걸음; 걸음 += 1) 겹쳤나 = 한걸음(점들, 0);
}

/** 가운데와 묶음을 다 담는 네모 — 화면에 맞출 때 쓴다 */
export function 테두리(점들: ReadonlyMap<string, 점>): 네모 {
  const 끝 = { ...가운데상자 };
  for (const p of 점들.values()) {
    const b = 상자(p);
    끝.x0 = Math.min(끝.x0, b.x0);
    끝.y0 = Math.min(끝.y0, b.y0);
    끝.x1 = Math.max(끝.x1, b.x1);
    끝.y1 = Math.max(끝.y1, b.y1);
  }
  return 끝;
}

// 떠 있는 범례가 위를 가린다 — 맞출 때 위를 더 띄운다
const 여백 = { 옆: 36, 위: 64, 아래: 36 };
// 방금 펼친 묶음에 맞출 때 이보다 작게 줄이지 않는다 — 11px 라벨이 8px 아래로 내려가면 못 읽는다
const 읽히는배 = 0.75;
export const 봄제한 = (k: number): number => Math.min(3, Math.max(0.05, k));

/**
 * 그림을 화면(`폭` × `높이`)에 맞추는 배율(k)과 자리(x, y). 실제 크기보다 키우지는 않는다.
 * `초점` 은 방금 펼친 묶음이다. 그 묶음이 아직 펼쳐져 있으면 그 묶음과 접힌 묶음들만 담고 `읽히는배` 아래로 줄이지 않는다 —
 * 먼저 펼쳐 둔 묶음까지 다 담으면 펼칠 때마다 글자가 못 읽게 작아진다. 초점이 없으면(null · 접힌 묶음 · 없는 묶음) 전체를 담는다
 */
export function 화면맞춤(점들: ReadonlyMap<string, 점>, 초점: string | null, 폭: number, 높이: number): { x: number; y: number; k: number } {
  const 본것 = 초점 !== null && (점들.get(초점)?.덩이폭 ?? 0) > 0 ? 초점 : null;
  const b = 테두리(본것 === null ? 점들 : new Map([...점들].filter(([id, p]) => id === 본것 || p.덩이폭 === 0)));
  const 맞는배 = Math.min(1, (폭 - 여백.옆 * 2) / Math.max(1, b.x1 - b.x0), (높이 - 여백.위 - 여백.아래) / Math.max(1, b.y1 - b.y0));
  const k = 봄제한(본것 === null ? 맞는배 : Math.max(읽히는배, 맞는배));
  return { k, x: 폭 / 2 - (k * (b.x0 + b.x1)) / 2, y: (높이 + 여백.위 - 여백.아래) / 2 - (k * (b.y0 + b.y1)) / 2 };
}

/** 라벨 폭을 글자 수로 어림한다 — 한글 · 한자는 글자 크기만큼, 그 밖은 절반 남짓이다. 재려면 그린 뒤라야 해서 첫 장면에 못 쓴다 */
export function 글폭(글: string, 크기: number): number {
  let 폭 = 0;
  for (const 자 of 글) 폭 += (자.codePointAt(0) ?? 0) > 0x2e7f ? 크기 : 크기 * 0.58;
  return 폭;
}
