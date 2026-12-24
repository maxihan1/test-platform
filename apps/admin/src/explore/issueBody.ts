// 확정한 결함 의심 하나를 Issue Bunker 이슈 제목과 본문으로 옮기는 순수 함수 (도메인/탐색적테스트 §3.18 "판정과 이슈 등록")
// DB 를 보지 않는다. 비밀번호는 여기 넣기 전에 가린다. 글을 자르거나 줄을 이은 뒤에 가리면 잘린 비밀번호가 남는다

import { 본문상한, 이슈제목 } from '../bts/failBody.js';
import type { 결함의심 } from './runs.js';

export type 이슈재료 = Pick<결함의심, 'requestId' | 'title' | 'steps' | 'expected' | 'actual' | 'basis' | 'basisText' | 'tries' | 'hits' | 'buildNo' | 'device'> & {
  errors: string | null;
  seen: { same: boolean | null }[];
  /** 결과 화면 주소. 공개 주소를 모르는 서버면 null 이고 그 줄을 뺀다 */
  link: string | null;
};

const 근거말: Record<결함의심['basis'], string> = { PRD: 'PRD와 다름', ERROR: '게임 오류나 진행 막힘', INCONSISTENT: '앞뒤가 안 맞음' };
/** 본문이 상한을 넘을 때 남길 게임 오류 글자 수 */
const 줄인오류 = 500;

const 한줄 = (글: string): string => 글.replace(/\s+/g, ' ').trim();

/** 제목에 줄바꿈이 있으면 Issue Bunker 가 거절할 수 있어 한 줄로 만든다 */
export const 탐색이슈제목 = (애플리케이션: string, title: string): string => 이슈제목({ 애플리케이션, tcName: 한줄(title) });

/** 오류 글 안의 ``` 가 코드 블록을 닫지 않게, 글에서 가장 긴 백틱보다 하나 긴 울타리를 쓴다 */
function 코드블록(글: string): string[] {
  const 울타리 = '`'.repeat(Math.max(3, ...(글.match(/`+/g) ?? []).map((m) => m.length + 1)));
  return [울타리, 글, 울타리];
}

function 본문(f: 이슈재료, 남길: number, 오류: string | null): string {
  const 환경 = [...(f.buildNo === null ? [] : [`빌드 ${f.buildNo}`]), ...(f.device === null ? [] : [`디바이스 ${f.device}`])];
  const 재현 = f.seen.length === 0 ? '' : ` · 재현 확인 ${String(f.seen.length)}회 중 ${String(f.seen.filter((x) => x.same === true).length)}회`;
  const 뺀수 = f.steps.length - 남길;
  return [
    `Test Commander 탐색적 테스트 #${String(f.requestId)} 에서 찾은 결함입니다`,
    ...(환경.length === 0 ? [] : [`**환경**: ${환경.join(' · ')}`]),
    `**재현 횟수**: 탐색 중 ${String(f.tries)}회 중 ${String(f.hits)}회${재현}`,
    '',
    '### 재현 절차',
    ...f.steps.slice(0, 남길).map((s, i) => `${String(i + 1)}. ${한줄(s)}`),
    ...(뺀수 > 0 ? [`이하 ${String(뺀수)}단계는 Test Commander 결과 화면에서 확인하세요`] : []),
    '',
    '### 기대 결과',
    f.expected,
    '',
    '### 실제 결과',
    f.actual,
    '',
    '### 근거',
    `${근거말[f.basis]}: ${f.basisText}`,
    '',
    '### 게임 오류',
    ...(오류 === null || 오류.trim() === '' ? ['없음'] : 코드블록(오류)),
    ...(f.link === null ? [] : ['', `Test Commander 결과 화면: ${f.link}`]),
  ].join('\n');
}

/** 상한을 넘으면 게임 오류부터 줄이고, 그래도 넘으면 재현 절차를 뒤에서부터 뺀다. 결과 화면 링크는 늘 남는다 */
export function 탐색이슈본문(f: 이슈재료): string {
  const 다 = 본문(f, f.steps.length, f.errors);
  if (Buffer.byteLength(다, 'utf8') <= 본문상한) return 다;
  const 글자 = [...(f.errors ?? '')];
  const 오류 = 글자.length > 줄인오류 ? `${글자.slice(0, 줄인오류).join('')}…` : f.errors;
  // 나머지 글은 필드마다 500자라 절차를 다 빼기 전에 늘 들어간다
  let 남길 = f.steps.length;
  let 글 = 본문(f, 남길, 오류);
  while (남길 > 0 && Buffer.byteLength(글, 'utf8') > 본문상한) 글 = 본문(f, --남길, 오류);
  return 글;
}
