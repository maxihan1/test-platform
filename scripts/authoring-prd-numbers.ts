// 옮기기 대조의 숫자 대조 — 원본 번호 글에서 정규식 판정이 시험 값으로 뽑은 숫자가 항목 문장에 남았는지 본다 (도메인/작성 §3.6 「★ 원장」 「설계 잃음」)

const 쉼표뺀글 = (글: string) => 글.replace(/(?<=\d),(?=\d{3}(?!\d))/g, '');

/**
 * 근거 글에서 시험 값으로 뽑힌 숫자 — 원장 번호 · 영문 붙은 번호 · 버전 · 날짜 · 목록 번호는 한도가 아니라 뺀다.
 * 쉼표(1,000)는 지우고 센다. 같은 숫자는 한 번만
 */
export function 근거숫자들(근거: string): string[] {
  const 글 = 쉼표뺀글(근거)
    .replace(/^\s*\d+[.)]\s/, '')
    .replace(/[A-Za-z]+[-_.]?\d[\w.-]*/g, ' ')
    .replace(/\d+(?:\.\d+){2,}/g, ' ')
    .replace(/\d{2,4}[-./]\d{1,2}(?:[-./]\d{1,2})?/g, ' ')
    .replace(/\d+\s?[년월]\s?(?:\d+\s?일)?/g, ' ');
  return [...new Set(글.match(/\d+(?:\.\d+)?/g) ?? [])];
}

/** 근거 글의 숫자 가운데 항목 문장들 어디에도 없는 것 — 「최대 16MB」 를 「최대 20MB」 로 옮기면 16 이 남는다 */
export function 숫자잃음(근거: string, 항목문장들: readonly string[]): string[] {
  const 문장 = 항목문장들.map(쉼표뺀글);
  return 근거숫자들(근거).filter((n) => !문장.some((글) => new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?!\\d|\\.\\d)`).test(글)));
}

/** 올리기 거절 사유 — 이어 쓸 자식이 읽는 지시. 앞 10개만 싣는다 */
export function 설계잃음사유(잃음: readonly string[]): string {
  const 더 = 잃음.length > 10 ? ` … 외 ${String(잃음.length - 10)}개` : '';
  return `설계 잃음 ${String(잃음.length)} — 원본 요구의 숫자 · 조건이 항목 문장에서 바뀌었거나 사라졌다. 항목 문장에 원본 그대로 되살리고 npm run prd:ledger 로 원장을 다시 만든 뒤 끝낸다: ${잃음.slice(0, 10).join(' · ')}${더}`;
}
