// 표준 기획서 옮기기 대조 — 원본 원장의 요구가 이번 항목에 남았는지(빠짐) · 설계가 남았는지(설계 잃음)를 기계로 비교하고 PR 머리 줄을 만든다 (도메인/작성 §3.6 「★ 표준 기획서」 「기계 대조」)
// authoring-prd.ts 가 300줄을 넘어 뗐다 — 거기서 다시 내보낸다

import { type 설계, 설계하기 } from './authoring-design.js';
import { 경고줄 } from './authoring-design-check.js';
import type { 원장, 원장항목 } from './authoring-ledger.js';
import type { 옮긴것 } from './authoring-prd.js';
import { 숫자잃음 } from './authoring-prd-numbers.js';
import { 인용밖문구들 } from './authoring-check-expected.js';

export interface 옮기기대조결과 {
  요구수: number;
  빠짐: string[];
  /** `번호(까닭)` */
  요구아님: string[];
  /** `번호 경계 「근거」` · `번호 예외 기법 「근거」` */
  설계잃음: string[];
  /** `번호 "문구"` — 항목 문장의 따옴표 문구가 근거 인용에 없다. 작성은 항목 문장을 기대 결과로 쓰니 여기서 지어낸 문구가 케이스로 간다 (2026-12-09 사용자) */
  인용밖?: string[];
}

/**
 * ① 원장 번호마다 그 번호를 근거로 단 이번 항목이 있나 ② 원본 글의 경계 값 · 예외 기법이 그 항목 문장들의 설계에 다 있나.
 * 잃은 것만 본다 — 여러 번호를 한 항목에 합치면 남는 칸은 늘 생긴다. 이번 항목만 본다 — 남긴 기존 항목의 문단 번호(`P-001`)는 다른 자료 것일 수 있다
 */
export function 옮기기대조(원장: readonly Pick<원장항목, '번호' | '설계'>[], 옮긴: 옮긴것, 게임 = false): 옮기기대조결과 {
  // 항목 설계는 한 번만 계산한다 — 여러 번호를 근거로 단 항목이 번호마다 다시 판정되지 않게
  const 덮은항목 = new Map<string, 설계[]>();
  const 덮은글 = new Map<string, string[]>();
  for (const i of 옮긴.items) {
    const 설 = 설계하기(i.text, 게임);
    for (const ref of new Set(i.basis.flatMap((b) => (b.ref === undefined ? [] : [b.ref])))) {
      const 목록 = 덮은항목.get(ref);
      if (목록 === undefined) 덮은항목.set(ref, [설]);
      else 목록.push(설);
      덮은글.set(ref, [...(덮은글.get(ref) ?? []), i.text]);
    }
  }
  const 아님 = new Map(옮긴.notRequirements.map((r) => [r.ref, r.reason]));
  // 확정 항목의 문서 근거만 본다 — 확인 필요 항목 · 화면 근거는 화면에서 본 글이라 인용이 그 일부뿐이다
  const 인용밖 = 옮긴.items.filter((i) => i.status === 'CONFIRMED' && i.basis.every((b) => b.from !== '화면')).flatMap((i) => 인용밖문구들(i.text, i.basis.map((b) => b.quote).join(' ')).map((t) => `${i.reqId ?? i.임시 ?? '새 항목'} "${t}"`));
  const 결과: 옮기기대조결과 = { 요구수: 원장.length, 빠짐: [], 요구아님: [], 설계잃음: [], ...(인용밖.length > 0 ? { 인용밖 } : {}) };
  for (const { 번호, 설계: 원 } of 원장) {
    const 설계들 = 덮은항목.get(번호);
    if (설계들 === undefined) {
      const 까닭 = 아님.get(번호);
      if (까닭 === undefined) 결과.빠짐.push(번호);
      else 결과.요구아님.push(`${번호}(${까닭})`);
      continue;
    }
    if (원 === undefined) continue;
    const 값들 = new Set(설계들.flatMap((s) => s.경계.flatMap((b) => b.값)));
    // ponytail: 예외는 기법 이름으로만 비교한다 — 같은 기법의 두 번째 근거만 잃으면 못 본다. 잦으면 판정 함수가 근거 종류를 돌려주게 한다
    const 기법들 = new Set(설계들.flatMap((s) => s.예외.map((e) => e.기법)));
    for (const b of 원.경계) {
      if (b.값.some((v) => !값들.has(v))) 결과.설계잃음.push(`${번호} 경계 「${b.근거}」`);
      else {
        // 값이 같아도 근거의 숫자가 항목 문장에 없으면 잃은 것이다 — 문장을 다시 쓰며 한도를 다른 말로 바꾼 경우
        const 잃은수 = 숫자잃음(b.근거, 덮은글.get(번호) ?? []);
        if (잃은수.length > 0) 결과.설계잃음.push(`${번호} 숫자 ${잃은수.join(' · ')} 「${b.근거}」`);
      }
    }
    for (const 기법 of new Set(원.예외.map((e) => e.기법))) {
      if (!기법들.has(기법)) 결과.설계잃음.push(`${번호} 예외 ${기법} 「${원.예외.find((e) => e.기법 === 기법)!.근거}」`);
    }
  }
  return 결과;
}

const 대조머리 = (r: 옮기기대조결과) =>
  `옮기기 대조: 요구 ${String(r.요구수)} 중 빠짐 ${String(r.빠짐.length)} · 요구 아님 ${String(r.요구아님.length)} · 설계 잃음 ${String(r.설계잃음.length)}${r.인용밖?.length ? ` · 근거 인용에 없는 문구 ${String(r.인용밖.length)}` : ''}`;

/** PR 본문 머리의 대조 줄. 원장이 없는 원본(PDF · 피그마)은 대조를 건너뛴다. `제목밖` 은 자식의 `prd:ledger` 가 막는데도 남은 것이다 — 올리기는 안 막는다 */
export function 대조줄들(r: 옮기기대조결과 | { 없음: string }, 제목밖: readonly string[] = []): string[] {
  if ('없음' in r) return [`⚠️ 옮기기 대조 없음 — ${r.없음}`];
  return [
    대조머리(r),
    ...경고줄('옮기기 빠짐', r.빠짐, 10),
    ...경고줄('설계 잃음', r.설계잃음, 10),
    ...경고줄('근거 인용에 없는 문구', r.인용밖 ?? [], 10),
    ...경고줄('기획서 제목에 없는 기능 묶음', [...제목밖], 10),
    ...경고줄('요구 아님', r.요구아님, 10, ''),
  ];
}

/**
 * 자식의 `prd:ledger` 가 결과 파일을 다시 읽을 때마다 하는 대조 — 업로드와 같은 판정이다. 케이스를 다 쓴 뒤 업로드에서야 거절되지 않게
 * 잃은 것을 자르지 않고 다 찍는다. 설계 잃음은 업로드가 거절하니 막는다(`막힘`). 원본 원장 사본이 없으면(옮기지 않는 작성 · 화면만) 볼 것이 없다 (도메인/작성-요구사항 "옮긴 직후 대조")
 */
export function 옮긴직후대조(원장: Pick<원장, '항목' | '빠진자료'> | undefined, 옮긴: 옮긴것, 게임 = false): { 줄: string[]; 막힘: boolean } {
  if (원장 === undefined) return { 줄: [], 막힘: false };
  const r = 옮기기대조(원장.항목, 옮긴, 게임);
  const 전부 = (이름: string, 안내: string, 목록: readonly string[]) => (목록.length === 0 ? [] : [`⚠️ ${이름} ${String(목록.length)}건 — ${안내}`, ...목록.map((x) => `  ${x}`)]);
  return {
    줄: [
      대조머리(r),
      ...전부('설계 잃음', '업로드가 거절한다. 항목 문장에 원본의 숫자 · 조건을 그대로 되살리고 다시 돌려라', r.설계잃음),
      ...전부('근거 인용에 없는 문구', '항목 문장의 따옴표 문구를 원본 글자 그대로 옮긴다', r.인용밖 ?? []),
      ...전부('옮기기 빠짐', '그 번호를 근거로 단 항목도 요구 아님도 없다', r.빠짐),
      ...(원장.빠진자료.length > 0 ? [`⚠️ 원장에 못 넣은 자료는 대조하지 않았다 — ${원장.빠진자료.join(' · ')}`] : []),
    ],
    막힘: r.설계잃음.length > 0,
  };
}
