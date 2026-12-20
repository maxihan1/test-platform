// Issue Bunker 이슈 본문 끝의 닫기 안내. 짝지어 둔 해결 상태마다 그 이름으로 닫으면 Test Commander 가 할 일을 적는다 (도메인/BTS "본문 끝의 닫기 안내" · 결정 34)

import type { 상태짝, 해결짝 } from './link.js';

// 할 일은 도메인/BTS "판정은 BTS 에서" 표와 "테스트 수정 묶음" 8 그대로다
const 할일: [keyof 해결짝, string][] = [
  ['SCREEN_RIGHT', '기획서와 테스트를 지금 화면에 맞춰 수정합니다. 대기열에 넣고 정각에 묶어 작성합니다'],
  ['TEST_PROBLEM', '기획서는 그대로 두고 테스트만 수정합니다. 대기열에 넣고 정각에 묶어 작성합니다'],
  ['FLAKY', '다음 Fail 부터 이슈를 등록하지 않습니다. 이 케이스를 수정한 작성이 반영되면 다시 등록합니다'],
  ['ENV', '다음 Fail 은 신규 이슈를 만들지 않고 이 이슈에 댓글로 이어 적습니다'],
  ['DUPLICATE', '기록만 남깁니다. 다음 Fail 은 신규 이슈로 등록합니다'],
];

// 짝 이름은 회사마다 정한 말이라 조사를 마지막 글자의 받침에 맞춘다. 한글이 아니면 받침이 없다고 본다
function 은는(말: string): string {
  const 글자 = 말.charCodeAt(말.length - 1) - 0xac00;
  return 글자 >= 0 && 글자 < 11172 && 글자 % 28 !== 0 ? '은' : '는';
}

/** 짝은 bts_link 의 JSON 그대로다. 짝이 빈 해결 상태는 줄이 없고, 줄이 하나도 없으면 절도 없다(빈 배열) */
export function 닫기안내(해결: Partial<해결짝>, 상태: Partial<상태짝>): string[] {
  const 이름 = (k: keyof 해결짝): string => 해결[k]?.trim() ?? '';
  const 줄들 = 할일.filter(([k]) => 이름(k) !== '').map(([k, 글]) => `- ${이름(k)}: ${글}`);
  const 수정 = (['SCREEN_RIGHT', 'TEST_PROBLEM'] as const).map(이름).filter((x) => x !== '').join(' · ');
  if (수정 !== '') 줄들.push(`- ${수정}${은는(수정)} 닫기 전에 남긴 댓글을 수정 방향으로 읽습니다`);
  // 상태 짝은 Issue Bunker 상태 키라 화면 이름 대신 "개발 요청 단계"라고 적는다
  if ((상태.DEV_REQUEST?.trim() ?? '') !== '') 줄들.push('- 제품 결함이면 닫지 않고 개발 요청 단계로 옮깁니다');
  return 줄들.length === 0 ? [] : ['', '### 닫을 때', ...줄들];
}
