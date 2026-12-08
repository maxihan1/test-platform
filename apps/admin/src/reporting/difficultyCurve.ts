// 난이도 곡선(Difficulty Curve). fun QA 시뮬 리포트의 맵 × 인원 요구 전력을 SVG 한 장으로 그린다. QA 리포트 HTML · PDF 와 대시보드가 같은 그림을 쓴다 (도메인/리포팅 §3.17 "fun QA — 묶음 · 결과 요약 · 구획" · 2026-12-08 사용자 "이 차트 하나면 되겠다")
// 화면이 부르므로 타입 말고는 아무것도 불러오지 않는다. 맵 이름 · 난이도는 지도 글에서 온 값이라 SVG 에 넣기 전에 전부 escape 한다

import type { 리포트스테이지 } from '../authoring/funQa.js';

export type 곡선칸 = Pick<리포트스테이지, 'key' | 'name' | 'plays' | 'cleared' | 'level' | 'power'>;

/** 시뮬 리포트(칸마다 power 가 있는 리포트)만 곡선을 그린다. 옛 AI 플레이 리포트는 표 그대로다 */
export const 곡선있음 = (stages: readonly Pick<곡선칸, 'power'>[]): boolean => stages.some((s) => s.power !== undefined);

const 글 = (v: string): string => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// 인원 선 색. 밝은 · 어두운 바탕 모두에서 읽히는 중간 밝기 넷이고, 인원이 넷을 넘으면 회색
export const 선색 = ['#2a6fdb', '#e0731f', '#1d9a6c', '#b4459a'];
// 기획 난이도 띠. 지도 글의 말 그대로 받고, 모르는 말은 회색 띠
const 띠색: Record<string, string> = { 쉬움: '#1d9a6c', 보통: '#d4a106', 어려움: '#e0731f', 지옥: '#d23c3c' };
const 상한 = 128;
const 눈금 = [0.25, 1, 4, 16, 64, 128];

/** 칸 key `<맵 키>@<N>P` 를 맵 · 인원으로 나눈다. 형태가 다르면 null (결정 47 리포트 만들기) */
function 나눔(key: string): { 맵: string; 인원: number } | null {
  const m = /^(.*)@(\d+)P$/.exec(key);
  return m === null ? null : { 맵: m[1] as string, 인원: Number(m[2]) };
}

/** SVG 문자열. 폭은 viewBox 로 잡고 CSS 로 늘린다. 글자색은 currentColor 라 바탕 색을 따른다 */
export function 난이도곡선(stages: readonly 곡선칸[]): string {
  const 맵들: { 키: string; 이름: string; 난이도: string | null }[] = [];
  const 인원들 = new Set<number>();
  const 칸: { 맵: number; 인원: number; s: 곡선칸 }[] = [];
  for (const s of stages) {
    const k = 나눔(s.key);
    if (k === null) continue;
    let i = 맵들.findIndex((m) => m.키 === k.맵);
    if (i < 0) {
      맵들.push({ 키: k.맵, 이름: s.name.replace(/\s*\d+P$/, ''), 난이도: s.level ?? null });
      i = 맵들.length - 1;
    }
    인원들.add(k.인원);
    칸.push({ 맵: i, 인원: k.인원, s });
  }
  const 인원순 = [...인원들].sort((a, b) => a - b);
  const W = 760, 위 = 34, 왼 = 52, 오 = 16, 그림높이 = 220, 아래 = 78, H = 위 + 그림높이 + 아래;
  const 열 = (W - 왼 - 오) / Math.max(1, 맵들.length);
  const x = (i: number): number => 왼 + 열 * (i + 0.5);
  // 로그 세로축 0.25 ~ 128, 그 위 한 칸은 "128× 초과"
  const 칸높이 = 그림높이 / (Math.log2(상한) - Math.log2(0.25) + 1);
  const y = (v: number | null): number => 위 + (v === null ? 칸높이 * 0.5 : 칸높이 + (Math.log2(상한) - Math.log2(Math.min(상한, Math.max(0.25, v)))) * 칸높이);
  const 조각: string[] = [];
  맵들.forEach((m, i) => {
    const 색 = m.난이도 === null ? undefined : 띠색[m.난이도];
    조각.push(`<rect x="${(왼 + 열 * i + 1).toFixed(1)}" y="${위}" width="${(열 - 2).toFixed(1)}" height="${그림높이}" fill="${색 ?? '#8a8f98'}" fill-opacity="${색 === undefined ? 0.06 : 0.12}"/>`);
    조각.push(`<text x="${x(i).toFixed(1)}" y="${위 + 그림높이 + 14}" font-size="11" text-anchor="end" transform="rotate(-30 ${x(i).toFixed(1)} ${위 + 그림높이 + 14})">${글(m.이름)}</text>`);
    if (m.난이도 !== null) 조각.push(`<text x="${x(i).toFixed(1)}" y="${위 - 6}" font-size="10" text-anchor="middle" fill-opacity="0.7">${글(m.난이도)}</text>`);
  });
  for (const v of 눈금) 조각.push(`<line x1="${왼}" x2="${W - 오}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="currentColor" stroke-opacity="0.12"/><text x="${왼 - 6}" y="${(y(v) + 4).toFixed(1)}" font-size="11" text-anchor="end">${v}×</text>`);
  조각.push(`<text x="${왼 - 6}" y="${(y(null) + 4).toFixed(1)}" font-size="11" text-anchor="end">초과</text>`);
  조각.push(`<line x1="${왼}" x2="${W - 오}" y1="${y(1).toFixed(1)}" y2="${y(1).toFixed(1)}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 4"/>`);
  인원순.forEach((n, j) => {
    const 색 = 선색[j] ?? '#8a8f98';
    const 점들 = 칸.filter((c) => c.인원 === n && c.s.power !== undefined).sort((a, b) => a.맵 - b.맵);
    // 건너뛴 칸(power 없음)에서는 선을 끊는다
    let 길 = '';
    let 앞맵 = -2;
    for (const c of 점들) {
      길 += `${c.맵 === 앞맵 + 1 ? 'L' : 'M'}${x(c.맵).toFixed(1)} ${y(c.s.power ?? null).toFixed(1)} `;
      앞맵 = c.맵;
    }
    if (길 !== '') 조각.push(`<path d="${길.trim()}" fill="none" stroke="${색}" stroke-width="2"/>`);
    for (const c of 점들) {
      const cx = x(c.맵), cy = y(c.s.power ?? null);
      const 뜻 = `${c.s.name} · ${c.s.power === null || c.s.power === undefined ? `${상한}× 초과` : `${c.s.power}×`} · ${c.s.cleared > 0 ? '클리어' : '실패'}`;
      조각.push(
        c.s.power === null
          ? `<path d="M${cx.toFixed(1)} ${(cy - 5).toFixed(1)} L${(cx + 5).toFixed(1)} ${(cy + 4).toFixed(1)} L${(cx - 5).toFixed(1)} ${(cy + 4).toFixed(1)} Z" fill="${색}"><title>${글(뜻)}</title></path>`
          : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="${c.s.cleared > 0 ? 색 : 'none'}" stroke="${색}" stroke-width="2"><title>${글(뜻)}</title></circle>`,
      );
    }
  });
  // 범례: 인원 선과 점 모양
  let lx = 왼;
  const ly = H - 12;
  인원순.forEach((n, j) => {
    조각.push(`<line x1="${lx}" x2="${lx + 16}" y1="${ly - 4}" y2="${ly - 4}" stroke="${선색[j] ?? '#8a8f98'}" stroke-width="2"/><text x="${lx + 20}" y="${ly}" font-size="11">${n}P</text>`);
    lx += 48;
  });
  조각.push(`<text x="${lx + 8}" y="${ly}" font-size="11">● 클리어 · ○ 실패 · ▲ ${상한}× 로도 실패</text>`);
  // 점선 뜻은 선 위가 아니라 범례에 둔다. 오른쪽 끝 점과 겹치지 않게
  조각.push(`<line x1="${W - 오 - 190}" x2="${W - 오 - 166}" y1="${ly - 4}" y2="${ly - 4}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W - 오 - 160}" y="${ly}" font-size="11">1× 현재 전력으로 클리어</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="난이도 곡선(Difficulty Curve): 맵과 인원마다 클리어에 필요한 요구 전력" font-family="inherit" fill="currentColor">${조각.join('')}</svg>`;
}

/** 시뮬 리포트의 요약 한 줄. "맵 10곳 · 1P~4P · 시뮬 2000회 · 클리어 칸 10/40" 이고 옛 리포트면 null. 시뮬 리포트의 plays 0 은 더 작은 인원이 이미 클리어해 건너뛴 칸이라 클리어(추정)로 센다 */
export function 곡선요약(stages: readonly Pick<곡선칸, 'key' | 'plays' | 'cleared' | 'power'>[]): string | null {
  if (!곡선있음(stages)) return null;
  const 나뉜 = stages.map((s) => 나눔(s.key)).filter((k) => k !== null);
  const 인원 = [...new Set(나뉜.map((k) => k.인원))].sort((a, b) => a - b);
  const 인원글 = 인원.length === 0 ? '' : 인원.length === 1 ? `${인원[0]}P` : `${인원[0]}P~${인원.at(-1)}P`;
  const 시뮬 = stages.reduce((a, s) => a + s.plays, 0);
  return [`맵 ${new Set(나뉜.map((k) => k.맵)).size}곳`, 인원글, `시뮬 ${시뮬}회`, `클리어 칸 ${stages.filter((s) => s.cleared > 0 || s.plays === 0).length}/${stages.length}`].filter((x) => x !== '').join(' · ');
}
