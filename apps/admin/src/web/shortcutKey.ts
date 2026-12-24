// 한 글자 단축키를 읽는다. [호환성] 판정과 [탐색적 테스트] 판정이 같이 쓴다

/** 한글 입력 상태에서는 e.key 가 자음이나 `Process`(Windows)로 온다. 그때는 자판 자리로 읽는다 */
export const 글쇠 = (e: KeyboardEvent): string => (/^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : e.key);
