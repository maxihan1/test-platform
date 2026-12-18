// 기획서 문장의 빈칸 자국(원본 <이름> 같은 틀 칸이 워드 문서를 만들 때 빠진 자리)을 찾고, 새 문장이 그 빈칸만 채웠는지 본다 (도메인/작성-기획서 §3.6 "빈칸 문장")
// 서버 옮기기 합치기(rules.ts)와 작성 에이전트(scripts/authoring-prd-blanks.ts)가 같이 쓴다

export type 빈칸종류 = '겹 공백' | '따옴표 안 빈칸' | '빈 따옴표';

/** 자국 하나 — 글에서 빈칸이 있는 자리 [시작, 끝). 빈 따옴표는 두 따옴표 사이라 시작과 끝이 같을 수 있다 */
export interface 빈칸자국 {
  종류: 빈칸종류;
  시작: number;
  끝: number;
}

// 둥근 따옴표 · 낫표 · 겹낫표 · 곧은 따옴표. 곧은 따옴표는 여닫이가 같아 나온 차례로 짝짓는다. 홑 따옴표(’)는 줄임 표시로도 써서 보지 않는다
const 따옴표쌍 = /“([^“”]*)”|\u300c([^\u300c\u300d]*)\u300d|\u300e([^\u300e\u300f]*)\u300f|"([^"]*)"/g;
const 겹공백 = /(?<=\S)[ \u00a0]{2,}(?=\S)/g;

/** 따옴표 안 앞뒤 빈칸 · 빈 따옴표 · 글자 사이 겹 공백. 흔적 없이 빠진 자리와 따옴표 밖 한쪽 빈칸은 못 찾는다 */
export function 빈칸자국들(글: string): 빈칸자국[] {
  const 자국: 빈칸자국[] = [];
  for (const m of 글.matchAll(따옴표쌍)) {
    const 안 = m[1] ?? m[2] ?? m[3] ?? m[4] ?? '';
    const 처음 = m.index + 1;
    const 끝 = 처음 + 안.length;
    if (안.trim() === '') {
      자국.push({ 종류: '빈 따옴표', 시작: 처음, 끝 });
      continue;
    }
    const 앞 = 안.length - 안.trimStart().length;
    const 뒤 = 안.length - 안.trimEnd().length;
    if (앞 > 0) 자국.push({ 종류: '따옴표 안 빈칸', 시작: 처음, 끝: 처음 + 앞 });
    if (뒤 > 0) 자국.push({ 종류: '따옴표 안 빈칸', 시작: 끝 - 뒤, 끝 });
  }
  for (const m of 글.matchAll(겹공백)) {
    const 시작 = m.index;
    const 끝 = 시작 + m[0].length;
    if (!자국.some((x) => x.시작 < 끝 && 시작 < x.끝)) 자국.push({ 종류: '겹 공백', 시작, 끝 });
  }
  return 자국.sort((a, b) => a.시작 - b.시작);
}

const 띄어쓰기빼기 = (글: string) => 글.replace(/\s+/g, '');
/** 정규식에 글자 그대로 넣는다 */
export const 글자그대로 = (글: string) => 글.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 새 글이 옛 글의 빈칸 자리만 채웠나 — 자국 자리에서 자른 조각이 새 글에 차례대로 그대로 있고(띄어쓰기는 안 본다),
 * 조각 사이 하나 이상에 글자가 들어갔고, 그 밖의 글자는 하나도 안 바뀌었다. 옛 글에 자국이 없으면 false
 */
export function 빈칸채움(옛글: string, 새글: string): boolean {
  const 자국 = 빈칸자국들(옛글);
  if (자국.length === 0) return false;
  const 조각 = [...자국.map((x, i) => 옛글.slice(i === 0 ? 0 : 자국[i - 1]!.끝, x.시작)), 옛글.slice(자국.at(-1)!.끝)].map(띄어쓰기빼기);
  const 맞음 = new RegExp(`^${조각.map(글자그대로).join('(.*?)')}$`, 's').exec(띄어쓰기빼기(새글));
  return 맞음 !== null && 맞음.slice(1).some((x) => x !== '');
}

/** 빈칸이 든 따옴표마다 빈칸 자리에서 자른 조각. 작성 에이전트가 빌드 문구 표에서 빈칸에 들어갈 후보를 찾는다. 빈 따옴표는 남은 조각이 없어 뺀다 */
export function 따옴표조각들(글: string): string[][] {
  return [...글.matchAll(따옴표쌍)].flatMap((m) => {
    const 안 = m[1] ?? m[2] ?? m[3] ?? m[4] ?? '';
    const 조각 = 안.split(/^\s+|\s+$|(?<=\S)[ \u00a0]{2,}(?=\S)/);
    return 안.trim() === '' || 조각.length < 2 ? [] : [조각];
  });
}
