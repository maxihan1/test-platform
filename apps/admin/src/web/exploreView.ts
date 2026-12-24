// 탐색적 테스트 화면의 판단과 문구. 종류 이름 · 목표 상태 · 오류 문장 · 탭에 남겨 두는 선택 (도메인/탐색적테스트 §8.22)

import { ApiError } from './api.js';
import type { 탐색목표, 탐색상세 } from './exploreApi.js';
import { t, type 언어 } from './i18n.js';
import { message } from './ui.js';

/** 한 번에 실행하는 목표 수. 서버도 같은 수로 막는다 (§7 POST /api/explore/runs) */
export const 목표최대 = 10;
/** 접었을 때 보이는 AI 후보 수. 직접 추가한 목표는 늘 다 보인다 */
export const 후보먼저 = 10;
export const 목표글최대 = 300;

const 종류글: Record<string, string> = {
  TIMING: '타이밍', RULE: '규칙 위반', COOP: '2인 플레이', SPEED: '빠른 클리어', RARE: '드문 기능', UI: 'UI', CARRY: '이어서', MAP: '맵 점검', MINE: '직접 추가',
};
export const 목표종류 = (angle: string, 언어: 언어): string => t(종류글[angle] ?? angle, 언어);

/** 되묻기만 하고 할 일을 못 정한 검토는 서버가 확정을 거절한다(409 NOT_REVIEWED) */
export const 확정되나 = (g: 탐색목표): boolean => g.state === 'REVIEWED' && g.how !== '' && g.watch !== '';
export const 검토중인가 = (g: 탐색목표): boolean => g.state === 'REVIEWING' && !g.failed;

const 상태글: Record<string, string> = { PENDING: '대기', RUNNING: '실행 중', DONE: '완료', STOPPED: '중단', FAILED: '실패' };
export const 탐색상태 = (status: string, 언어: 언어): string => t(상태글[status] ?? status, 언어);

type 실행목표 = 탐색상세['goals'][number];
type 의심 = 탐색상세['findings'][number];

/** 진행 화면의 목표 한 줄. 탐색 · 재현 확인 중일 때만 지금 하는 목표다 */
export const 하는중인가 = (g: Pick<실행목표, 'status'>): boolean => g.status === 'EXPLORING' || g.status === 'CHECKING';

export function 목표상태(g: 실행목표, 의심들: 의심[], 언어: 언어): string {
  const 것 = 의심들.filter((f) => f.goalSeq === g.seq);
  const 재현 = 것.filter((f) => f.repro.state === 'REPRODUCED').length;
  const 붙인다 = (앞: string, 수: number, 뒤: string): string => (수 === 0 ? t(앞, 언어) : `${t(앞, 언어)} · ${t(뒤, 언어, { 수 })}`);
  if (g.status === 'EXPLORING') return 붙인다('탐색 중', 것.length, '결함 의심 {수}건');
  if (g.status === 'CHECKING') return 붙인다('재현 확인 중', 것.length, '결함 의심 {수}건');
  if (g.status === 'WAITING') return t('대기', 언어);
  if (g.status === 'SKIPPED') return t('실행하지 않음', 언어);
  // 중단 · 한도 · PC 없음 · 오류로 종료한 목표는 다 해 본 것이 아니다. 목록에도 남는다 (§3.18 "종료하는 때")
  const 앞 = g.endReason === 'ERROR' ? '실패' : g.endReason === 'STOPPED' || g.endReason === 'LIMIT' || g.endReason === 'NO_PC' ? '중단' : '완료';
  return 붙인다(앞, 재현, '결함 의심 {수}건 재현 확인');
}

/** 지금 보고 있는 결함 의심 하나. 탐색 중이면 가장 늦게 적은 것, 재현 확인 중이면 아직 확인하지 않은 첫째 */
export function 지금의심(run: 탐색상세): 의심 | null {
  const 지금 = run.goals.find(하는중인가);
  if (지금 === undefined) return null;
  const 것 = run.findings.filter((f) => f.goalSeq === 지금.seq && f.repro.state === 'WAITING');
  return (지금.status === 'CHECKING' ? 것[0] : 것.at(-1)) ?? null;
}

const 에이전트꺼짐 = '작성 에이전트가 꺼져 있습니다';
/** 후보 제안이 실패한 이유. 서버가 정해 둔 글만 옮기고 나머지는 받은 그대로 보인다 */
export const 제안실패글 = (error: string, 언어: 언어): string => (error === 에이전트꺼짐 ? t(에이전트꺼짐, 언어) : error);

const 오류글: Record<string, string> = {
  EXPLORE_RUNNING: '대기 중이거나 실행 중인 탐색이 있어 목표를 변경하거나 탐색을 시작할 수 없습니다',
  SUGGESTING: 'AI가 후보를 만드는 중이라 탐색을 시작할 수 없습니다',
  ALREADY_SUGGESTING: '이미 AI가 후보를 만드는 중입니다',
  NOT_LEARNED: '배운 데이터가 없습니다. 테스트 작성을 먼저 진행하세요',
  GOAL_NOT_READY: '확정하지 않은 목표가 있어 탐색을 시작할 수 없습니다',
  // 할 일이 빈 목표는 버튼이 이미 잠겨 있다. 이 거절은 다른 사람이 먼저 확정했거나 다시 검토를 요청했을 때 온다
  NOT_REVIEWED: '그 사이 목표가 변경되어 확정할 수 없습니다. 목록을 다시 확인해 주세요',
  NOT_PERSON_GOAL: 'AI 후보는 확정하거나 수정할 수 없습니다',
  NOT_RUNNING: '이미 종료된 탐색입니다',
  ALREADY_REGISTERED: '그 사이 이슈를 등록했거나 등록하는 중이라 변경할 수 없습니다. 지금 상태를 다시 표시했습니다',
  NOT_REPRODUCED: '재현된 결함 의심이 아니라 판정할 수 없습니다',
  NOT_CONFIRMED: '그 사이 판정이 변경되어 이슈를 등록할 수 없습니다. 지금 상태를 다시 표시했습니다',
  BTS_NOT_LINKED: 'Issue Bunker를 연결하지 않아 이슈를 등록할 수 없습니다',
};
/** 탐색 통로만 내는 코드를 먼저 옮기고 나머지는 공용 표에 맡긴다. GOAL_NOT_READY 의 detail 은 내부 번호라 붙이지 않는다 */
export function 탐색오류글(err: unknown, 언어: 언어): string {
  const 글 = err instanceof ApiError ? 오류글[err.code] : undefined;
  return 글 === undefined ? message(err, 언어) : t(글, 언어);
}

/** 다른 화면에 갔다 와도 남는 것. 선택한 목표 · 직접 추가에 적던 글 · 수정하던 목표 (공통/5-화면공통 §8 "화면을 오가도 하던 일이 풀리지 않는다") */
export interface 탐색자리 {
  고른: number[];
  /** 직접 추가에 적던 글. null 이면 닫아 둔 것이다 */
  추가: string | null;
  /** 수정하던 목표와 그 글. 열려 있으면 추가 입력을 가리고, 닫으면 적던 추가 글이 다시 나온다 */
  수정: { id: number; 글: string } | null;
}
const 빈자리: 탐색자리 = { 고른: [], 추가: null, 수정: null };
const 자리키 = (service: string): string => `explore:${service}`;

export function 자리읽기(service: string): 탐색자리 {
  try {
    const v = JSON.parse(sessionStorage.getItem(자리키(service)) ?? 'null') as Partial<탐색자리> | null;
    return {
      고른: Array.isArray(v?.고른) ? v.고른.filter((n) => typeof n === 'number') : [],
      추가: typeof v?.추가 === 'string' ? v.추가 : null,
      수정: typeof v?.수정?.id === 'number' && typeof v.수정.글 === 'string' ? v.수정 : null,
    };
  } catch {
    // 저장소를 막아 둔 브라우저이거나 저장한 글이 깨졌다. 선택이 비어 있을 뿐 화면은 쓸 수 있다
    return 빈자리;
  }
}

export function 자리적기(service: string, 자리: 탐색자리): void {
  try {
    sessionStorage.setItem(자리키(service), JSON.stringify(자리));
  } catch {
    // 위와 같다. 이 화면에 있는 동안은 React 상태가 들고 있다
  }
}
