// 요구사항 하나 = 대상 하나 검사 — 서로 다른 대상의 지도 줄을 한 항목으로 옮겼나 · 두 표를 한 문장에 묶었나 (tpx-cases references/requirement-granularity.md · 도메인/작성 §3.6)
// 2026-12-02 사용자 승인 — ISO/IEC/IEEE 29148 5.2.5 Singular · INCOSE GtWR R9 · R22 · R23. 16138 이 값 파일 310줄을 13건으로 묶었다
import { 대봄대상 } from './authoring-learn-confirm.js';

const 지침 = 'tpx-cases references/requirement-granularity.md';

/** 한 항목에 옮긴 줄들의 대상(값 파일 종류)이 둘 이상이면 틀림 글. 한 대상의 여러 칸 줄은 한 항목이 맞다(GtWR R23) */
export function 여러대상(번호: string, 데이터들: readonly unknown[]): string | null {
  // ponytail: 대상을 값 파일 종류로 본다 — 레벨이 오브젝트 이름에 없어 종류마다 값 파일이 하나뿐인 게임은 레벨 행을 못 가른다. 그런 게임이 생기면 줄 열쇠를 대상으로 본다
  const 대상 = [...new Set(데이터들.map(대봄대상).filter((x): x is string => x !== null))].sort();
  if (대상.length < 2) return null;
  const 보임 = 대상.slice(0, 5).join(' · ') + (대상.length > 5 ? ` 외 ${대상.length - 5}개` : '');
  return `${번호} — 서로 다른 대상 ${대상.length}개(${보임})의 줄을 한 항목으로 옮겼다. 대상(행) 하나 = 요구사항 하나로 나눈다(${지침})`;
}

// "A 표와 B 표"처럼 표 둘을 한 문장에 묶은 형태. 두 표가 서로 맞는지 말하는 행 사이 규칙(같다 · 일치 · 가리킨다 · 있다)은 표 단위 요구사항이 맞아 뺀다
const 두표 = /표\s*(?:와|과|및|그리고|,)\s*\S+(?:\s+\S+)?\s*표/;
const 행사이 = /같|일치|가리키|가리킨|들어 있|있어야|빠짐없|모두 있/;

/** 막지 않는 경고 — 표 둘을 한 요구사항에 묶었나(29148 5.2.7 NOTE 1: and 가 보이면 나눌지 본다) */
export function 두표묶음(번호: string, 문장: string): string | null {
  return 두표.test(문장) && !행사이.test(문장) ? `${번호} — 표 둘을 한 요구사항에 묶었다("${문장.slice(0, 60)}"). 행 사이 규칙이 아니면 대상마다 나눈다(${지침})` : null;
}
