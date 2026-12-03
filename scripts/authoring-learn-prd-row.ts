// 요구사항 하나 = 대상 하나 검사. 서로 다른 대상의 지도 줄을 한 항목으로 옮겼나, 표 둘을 한 문장에 묶었나 본다 (tpx-cases references/requirement-granularity.md · 도메인/작성 §3.6)
// 2026-12-02 사용자 승인. 근거는 ISO/IEC/IEEE 29148 5.2.5 Singular · INCOSE GtWR R9 · R22 · R23 이다. 16138 이 값 파일 310줄을 13건으로 묶었다
import { 대봄대상 } from './authoring-learn-confirm.js';

const 지침 = 'tpx-cases references/requirement-granularity.md';

// 두 표가 서로 맞는지, 행이 오르면 값이 어떻게 되는지 말하는 행 사이 규칙. 표 단위 요구사항이 맞아 두 검사 모두 뺀다(지침 §2 의 3)
export const 행사이 = /같다|같아야|일치|가리키|가리킨|빠짐없|모두 있|줄지 않|늘지 않|떨어지지 않|작지 않|크지 않/;

/**
 * 한 항목에 옮긴 줄들의 대상(값 파일 종류)이 둘 이상이면 틀림 글이다. 한 대상의 여러 칸 줄은 한 항목이 맞다(GtWR R23).
 * 이미 올린 화면 항목도 본다. 이어서 작성이 대상마다 새 항목을 만들고 옮김 표의 번호를 바꾸면 지난다
 */
export function 여러대상(번호: string, 문장: string, 데이터들: readonly unknown[]): string | null {
  if (행사이.test(문장)) return null;
  // ponytail: 대상을 값 파일 종류로 본다. 레벨이 오브젝트 이름에 없어 종류마다 값 파일이 하나뿐인 게임은 레벨 행을 못 가른다. 그런 게임이 생기면 줄 열쇠를 대상으로 본다
  const 대상 = [...new Set(데이터들.map(대봄대상).filter((x): x is string => x !== null))].sort();
  if (대상.length < 2) return null;
  const 보임 = 대상.slice(0, 5).join(' · ') + (대상.length > 5 ? ` 외 ${대상.length - 5}개` : '');
  return `${번호} — 서로 다른 대상 ${대상.length}개(${보임})의 줄을 한 항목으로 옮겼다. 대상(행) 하나 = 요구사항 하나로 나눈다(${지침})`;
}

// "A 표와 B 표"처럼 표 둘을 한 문장에 묶은 형태. 표가 든 다른 단어(목표 · 대표 · 지표 · 발표 · 투표 · 도표)는 먼저 지운다
const 표든단어 = /목표|대표|지표|발표|투표|도표|공표/g;
const 두표 = /표\s*(?:와|과|및|그리고|,)\s*\S+(?:\s+\S+)?\s*표/;

/** 막지 않는 경고다. 표 둘을 한 요구사항에 묶었나 본다(29148 5.2.7 NOTE 1: and 가 보이면 나눌지 본다) */
export function 두표묶음(번호: string, 문장: string): string | null {
  return 두표.test(문장.replace(표든단어, '')) && !행사이.test(문장) ? `${번호} — 표 둘을 한 요구사항에 묶었다("${문장.slice(0, 60)}"). 행 사이 규칙이 아니면 대상마다 나눈다(${지침})` : null;
}

// 나열의 이음말 — " · " · " 및 " · ", " · 단어 끝의 "와" · "과". 결과 · 효과 · 성과 · 인과 · 초과처럼 "과" 로 끝나는 단어는 이음말이 아니다
const 이음 = /\s·\s|\s및\s|,\s|(?<=[가-힣A-Za-z0-9]{2})(?<!결|효|성|인|초)[와과](?=\s)/g;

/** 막지 않는 경고다. 서로 다른 대상 셋 이상을 한 문장에 나열했나 본다(행 사이 규칙 문장은 뺀다. 표 둘은 `두표묶음` 이 맡는다) */
export function 나열묶음(번호: string, 문장: string): string | null {
  return (문장.match(이음)?.length ?? 0) >= 2 && !행사이.test(문장) ? `${번호} — 서로 다른 대상 셋 이상을 나열했다("${문장.slice(0, 60)}"). 행 사이 규칙이 아니면 대상마다 나눈다(${지침})` : null;
}

/** 표준 기획서 결과 파일의 항목 문장마다 두 경고를 모은다. 애플리케이션 종류와 상관없이 본다 */
export function 항목문장경고(항목들: readonly { reqId?: string; 임시?: string; text: string }[]): string[] {
  return 항목들.flatMap((i) => {
    const 번호 = i.reqId ?? i.임시 ?? '?';
    return [두표묶음(번호, i.text), 나열묶음(번호, i.text)].flatMap((s) => s ?? []);
  });
}
