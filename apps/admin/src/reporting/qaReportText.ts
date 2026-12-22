// QA 리포트 첫 장을 글 덩이(제목 · 문단 · 표)로 짓는다 — HTML · PDF(qaReportHtml.ts)와 워드(qaReportDocx.ts)가 같은 글을 그린다 (도메인/리포팅 §3.17 「첫 장 — 시안 B 차례」)
// 빈 값을 무엇으로 적을지(「비교할 이전 빌드 없음」 · 「Issue Bunker 미연결」 …)는 여기 한 곳에서 정한다. 형식마다 따로 정하면 HTML 과 워드가 다른 말을 한다

import { PC디바이스글 } from '../execution/pcPlatform.js';
import { 한국시각 } from '../kst.js';
import type { SecRow } from '../perf/judge.js';
import type { 곡선칸 } from './difficultyCurve.js';
import type { 실패유형 } from './failureType.js';
import type { 리포트응답 } from './qaReportDoc.js';
import type { 이유, 테스트줄 } from './qaReportChanges.js';
import type { 첫장 } from './qaReportSummary.js';
import { 남은리스크, 승인 } from './qaReportTextEnd.js';
import { 결과글, 종류이름, 품질특성 } from './qaReportWords.js';

export { 결과글, 종류이름, 출처이름, 품질특성 } from './qaReportWords.js';

export interface 표줄 {
  칸: string[];
  /** 묶음 = 표 안의 묶음 머리 줄(기능 검증 · 비기능 검증), 강조 = 기대 결과 변경처럼 먼저 볼 줄 */
  결?: '묶음' | '강조';
  /** 칸마다 걸 주소 — HTML 만 링크로 그린다(프로젝트 리포트 부록의 애플리케이션 리포트). 워드 · PDF 글은 같다 */
  고리?: (string | null)[];
}

export type 덩이 =
  /** 상자 — 남은 리스크는 AI 상자, 승인은 점선 상자로 절 몸을 감싼다(HTML). 접기 — HTML 응답만 제목 옆에 요약(건수)을 단다. 절은 펼쳐 두고 긴 표만 앞 10줄을 보인다(PDF · 워드는 요약 없이 다 펼친다) */
  | { 형태: '절'; 글: string; 상자?: 'AI' | '승인'; 접기?: { 요약: string } }
  | { 형태: '소절'; 글: string }
  /** 「비기능 검증」 구분 머리 — 기능 구획과 비기능 구획 사이 띠 */
  | { 형태: '구분'; 글: string }
  /** 머리 = 소절 아래 작은 머리(「AI 분석」 · 「트랜잭션별 결과」) */
  | { 형태: '글'; 글: string; 결?: '흐림' | '강조' | '머리' }
  | {
      형태: '표';
      머리: string[];
      줄: 표줄[];
      /** 이 칸의 줄은 「<케이스> <판정>」 — HTML 은 판정을 색 칩으로 그린다 */
      판정칸?: number;
      /** 호환성 디바이스 × 화면 격자 — 칸 글(격자칸)마다 색을 입힌다 */
      격자?: true;
    }
  /** E2E 흐름 한 줄 — HTML 은 단계 알약, 워드는 「→」 로 이은 글 */
  | { 형태: '흐름'; 단계: { 글: string; 판정: string }[] }
  /** 성능 시간대별 추이 — HTML · PDF 는 성능 PDF 와 같은 그림, 워드는 그림 대신 안내 한 줄 */
  | { 형태: '추이'; rows: SecRow[] }
  /** fun QA 난이도 곡선 — HTML · PDF 는 SVG 그림, 워드는 그림 대신 안내 한 줄 (difficultyCurve.ts) */
  | { 형태: '난이도곡선'; stages: 곡선칸[] }
  /** 구획 안의 AI 글 상자(fun QA 요약) — 절 전체를 감싸는 상자와 달리 글 몇 줄만 감싼다. 워드는 글만 */
  | { 형태: 'AI상자'; 글들: { 글: string; 결?: '흐림' | '머리' }[] };

/** 문서 안 시각은 한 형태다 — 받는 사람이 어디서 열어도 한국 시간으로 적는다 (저장은 UTC) */
export const 시각 = 한국시각;

export const 디바이스이름: Record<string, string> = { desktop: 'PC', mobile: '모바일', android: 'Android 앱', ...PC디바이스글 };

// 대시보드 「실패 유형」 이름(web/DashboardTypes.tsx 실패유형이름)과 같은 글자다 — 서버가 화면 모듈을 부르지 않게 옮겨 적었다
const 원인이름: Record<실패유형 | 'stopped' | 'blocked' | 'unread' | 'prepFailed', string> = {
  mismatch: '기대 결과 불일치',
  notFound: '요소를 찾지 못함',
  timeout: '타임아웃',
  environment: '환경 오류',
  other: '그 밖',
  stopped: '중단',
  blocked: 'Blocked',
  unread: 'Unread',
  prepFailed: '준비 실패',
};
const 분류이름 = { PRODUCT: '제품 결함', TEST: '테스트 문제', ENV: '환경', UNCLASSIFIED: '미분류' } as const;
const 짧은커밋 = (c: string | null): string => (c === null ? '기록 없음' : c.slice(0, 7));

/** 「비기능 검증」 구획의 빈 값 문구 — 첫 장과 같이 여기 한 곳에서 정한다 (QAR-F1-06) */
export const 빈글 = {
  모든화면이상없음: '모든 화면 이상 없음',
  성능목표없음: '판정한 성능 목표가 없습니다',
  AI분석없음: 'AI 분석이 아직 없습니다',
  추이숫자없음: '숫자가 없습니다',
  추이워드: '시간대별 추이 그림은 PDF 에 있습니다',
  곡선워드: '난이도 곡선 그림은 PDF 에 있습니다',
  오류종류없음: '신규 · 증가 · 재발 오류 없음',
  변화없음: '신규 · 증가 · 재발 없음',
  AI요약없음: 'AI 요약 없음',
  AI요약작성중: 'AI 요약 작성 중',
  AI요약실패: 'AI 요약을 만들지 못했습니다',
  기록없음: '—',
  까닭없음: '사유 기록 없음',
  진행중: '진행 중',
  펀QA못읽음: 'fun QA 리포트를 읽지 못했습니다',
} as const;

/** 호환성 격자 칸 글 — 판정 전 의심 · 판정한 결함이 「UI 결함 의심 칸」이다(§3.17 결과 요약). 디바이스가 안 지난 화면은 빈글.기록없음 */
export const 격자칸 = { OK: '이상 없음', PENDING: '결함 의심', CONFIRMED: '결함', NOT_DEFECT: '결함 아님', UNCHECKED: '미점검' } as const;

/** 승인한 버전의 HTML · 워드에 다는 말 — 받을 때 다시 만들어 굳힌 PDF 와 지도 · 판이 다를 수 있다 (§3.17 「묶음 · 버전」 승인된 버전의 기준 문서) */
export const 승인뒤다시 = '승인한 기준 문서는 굳힌 PDF 입니다. 이 파일은 받을 때 다시 만들었습니다';

/** 문서 제목 — 빌드가 없으면 실행 하나가 리포트 하나다 */
export function 리포트제목(r: 리포트응답): string {
  const 대상 = r.buildNo !== null ? `빌드 ${r.buildNo}` : r.runId !== null ? `실행 RUN ${r.runId}` : `성능 실행 ${r.perfRunId ?? ''}`;
  return `${r.summary.overview.serviceName} QA 리포트 — ${대상}`;
}

function 개요(r: 리포트응답): 덩이[] {
  const o = r.summary.overview;
  const 빌드 = r.buildNo ?? `빌드 번호 없음 (${r.runId !== null ? `실행 RUN ${r.runId}` : `성능 실행 ${r.perfRunId ?? ''}`})`;
  const 줄 = (k: string, v: string): 표줄 => ({ 칸: [k, v] });
  return [
    { 형태: '절', 글: '개요' },
    {
      형태: '표',
      머리: [],
      줄: [
        줄('애플리케이션', o.serviceName),
        줄('대상 서버', `${o.env} · ${o.baseUrl}`),
        줄('빌드', 빌드),
        줄('버전', `버전 ${r.version} · ${r.approval === null ? '승인 전' : '승인됨'}`),
        줄('실행 기간', `${시각(o.startedAt)} ~ ${o.finishedAt === null ? '진행 중' : 시각(o.finishedAt)}`),
        줄('실행', `${o.runs}개${o.running > 0 ? ` · 진행 중인 실행 ${o.running}개` : ''}`),
        줄('수행자', o.performers.length === 0 ? '사람이 시작한 실행 없음' : o.performers.map((p) => p.name || p.username).join(', ')),
        줄('테스트 저장소', o.testsRepo ?? '기록 없음'),
        줄('만든 시각', 시각(r.updatedAt)),
      ],
    },
  ];
}

function 결과요약(s: 첫장): 덩이[] {
  return [
    { 형태: '절', 글: '결과 요약' },
    {
      형태: '표',
      머리: ['종류', '품질 특성', '결과'],
      줄: [
        { 칸: ['기능 검증'], 결: '묶음' },
        ...s.results.functional.map((x) => ({ 칸: [종류이름[x.kind], '—', 결과글(x)] })),
        { 칸: ['비기능 검증'], 결: '묶음' },
        ...s.results.nonFunctional.map((x) => ({ 칸: [종류이름[x.kind], 품질특성[x.quality], 결과글(x)] })),
      ],
    },
  ];
}

function 이유글(c: 이유 | null): string {
  if (c === null) return '사유 기록 없음';
  const 무엇 = { TEST_FIX: `테스트 수정${c.issueKey === null ? '' : ` · ${c.issueKey}`}`, EDIT: '케이스 수정 요청', PRD_APPLY: 'PRD 반영', AUTHOR: '테스트 작성' }[c.kind];
  return `${무엇} (작성 요청 #${c.requestId})${c.prUrl === null ? '' : `\n${c.prUrl}`}`;
}

// 접힌 절 머리의 건수 — 0 인 것은 빼고, 다 0 이면 빈 말 하나. 펼치지 않아도 볼 것이 있는지 알게 한다
const 건 = (이름: string, n: number, 꼬리 = ''): string | null => (n > 0 ? `${이름} ${n}${꼬리}` : null);
const 건수글 = (줄: (string | null)[], 없음: string): string => 줄.filter((x) => x !== null).join(' · ') || 없음;

function 변경요약(c: NonNullable<첫장['changes']>): string {
  const t = c.tests !== null && c.tests.recorded ? c.tests : null;
  const 기대 = t === null ? 0 : t.modified.filter((x) => x.expected).length;
  const q = c.requirements;
  return 건수글(
    [
      // 본문은 배포가 없으면 이슈 표를 안 그린다 — 머리도 같이 안 센다
      건('이슈', c.product.linked && c.product.deploys.length > 0 ? c.product.issues.length : 0),
      건('요구사항', q === null ? 0 : q.added.length + q.changed.length + q.removed.length),
      // 기대 결과 변경은 먼저 봐야 할 줄이라 케이스 건수 뒤에 따로 단다
      건('케이스', t === null ? 0 : t.modified.length + (t.flowChanged?.length ?? 0) + t.added.length + t.removed.length, 기대 > 0 ? ` (기대 결과 변경 ${기대})` : ''),
      건('사람 확인', c.confirmed.length),
    ],
    '변경 없음',
  );
}

function 변경사항(s: 첫장): 덩이[] {
  const c = s.changes;
  // 빌드 없는 리포트는 비교할 빌드가 없어 절을 통째로 그리지 않는다 (§3.17 「변경 사항」)
  if (c === null) return [];
  // 표가 길면 아래 절(실패 분류 · 남은 리스크 · 승인)이 멀어진다. HTML 은 표마다 앞 10줄만 보이고 제목 옆에 건수를 단다 (§3.17)
  const 덩이들: 덩이[] = [{ 형태: '절', 글: '변경 사항', 접기: { 요약: 변경요약(c) } }, { 형태: '소절', 글: '제품' }];
  const p = c.product;
  if (!p.linked) 덩이들.push({ 형태: '글', 글: 'Issue Bunker 미연결' });
  else if (p.deploys.length === 0) 덩이들.push({ 형태: '글', 글: '연결된 배포 없음' });
  else {
    덩이들.push({ 형태: '글', 글: `배포 ${p.deploys.map((d) => `${d.buildNo} (${시각(d.at)})`).join(', ')}` });
    덩이들.push(
      p.issues.length === 0
        ? { 형태: '글', 글: '이 배포에 든 이슈 없음' }
        : {
            형태: '표',
            머리: ['이슈', '종류', '제목', 'PR'],
            // PR 제목은 빌 수 있다(Bunker 자동 설정 규칙은 제목을 안 싣는다) — 번호 · 주소만 믿는다
            줄: p.issues.map((i) => ({
              칸: [i.key, i.type === 'BUG' ? '버그' : '작업', i.title ?? '제목 기록 없음', i.prs.length === 0 ? '—' : i.prs.map((x) => `#${x.number}${x.title === '' ? '' : ` ${x.title}`}\n${x.url}`).join('\n')],
            })),
          },
    );
  }

  덩이들.push({ 형태: '소절', 글: '요구사항' });
  const q = c.requirements;
  if (q === null) 덩이들.push({ 형태: '글', 글: '비교할 이전 빌드 없음' });
  else {
    덩이들.push({ 형태: '글', 글: `PRD 버전 ${q.from ?? '없음'} → ${q.to ?? '없음'}` });
    const 줄: 표줄[] = [
      ...q.added.map((x) => ({ 칸: ['신규', x.reqId, x.text] })),
      ...q.changed.map((x) => ({ 칸: ['수정', x.reqId, x.text] })),
      ...q.removed.map((x) => ({ 칸: ['삭제', x.reqId, x.text] })),
    ];
    덩이들.push(줄.length === 0 ? { 형태: '글', 글: '변경된 요구사항 없음' } : { 형태: '표', 머리: ['구분', '요구사항', '문장'], 줄 });
  }

  덩이들.push({ 형태: '소절', 글: '테스트' });
  const t = c.tests;
  if (t === null) 덩이들.push({ 형태: '글', 글: '비교할 이전 빌드 없음' });
  else if (!t.recorded) 덩이들.push({ 형태: '글', 글: '기록 없음' });
  else {
    덩이들.push({ 형태: '글', 글: `테스트 커밋 ${짧은커밋(t.fromCommit)} → ${짧은커밋(t.toCommit)}` });
    const 케이스 = (x: 테스트줄) => `${x.tcId} ${x.name}`;
    const 기대 = t.modified.filter((x) => x.expected).length;
    if (기대 > 0) 덩이들.push({ 형태: '글', 글: `기대 결과가 변경된 케이스 ${기대}건`, 결: '강조' });
    const 줄: 표줄[] = [
      // 기대 결과가 바뀐 줄을 먼저 — 결과가 바뀐 이유가 제품인지 테스트인지 가르는 첫 단서다
      ...[...t.modified]
        .sort((a, b) => Number(b.expected) - Number(a.expected))
        .map((x): 표줄 => ({
          칸: ['수정', 케이스(x), [x.expected ? '기대 결과 변경' : '', x.file ? (x.segment === true ? '케이스 구간' : '케이스 파일') : ''].filter(Boolean).join(' · '), 이유글(x.reason)],
          ...(x.expected ? { 결: '강조' as const } : {}),
        })),
      // 그 케이스는 그대로이고 같은 프로시저의 앞 케이스가 바뀌었다 — 강조하지 않는다(강조는 기대 결과 변경뿐). 이 칸 전에 굳힌 리포트에는 없다
      ...(t.flowChanged ?? []).map((x) => ({ 칸: ['선행 케이스 변경', 케이스(x), '—', 이유글(x.reason)] })),
      ...t.added.map((x) => ({ 칸: ['신규', 케이스(x), '—', 이유글(x.reason)] })),
      ...t.removed.map((x) => ({ 칸: ['삭제', 케이스(x), '—', 이유글(x.reason)] })),
    ];
    덩이들.push(줄.length === 0 ? { 형태: '글', 글: '변경된 케이스 없음' } : { 형태: '표', 머리: ['구분', '케이스', '변경된 곳', '사유'], 줄 });
  }
  if (c.confirmed.length > 0) {
    덩이들.push({ 형태: '소절', 글: '이번 빌드에서 사람이 확인한 케이스' });
    덩이들.push({
      형태: '표',
      머리: ['케이스', '판정', '판정한 사람', '시각'],
      줄: c.confirmed.map((x) => ({ 칸: [`${x.tcId} (RUN ${x.runId})`, x.verdict === 'BUG' ? '결함' : '화면이 맞음', x.byName, 시각(x.at)] })),
    });
  }
  return 덩이들;
}

// 고른 케이스만 읽어 막은 케이스가 어떻게 끝났는지 모른다 — 번호까지만 적는다(증적과 같은 경우 · WORDS 「Blocked 의 사유」).
// 이 칸 전에 굳힌 리포트는 blockedBy 가 없어 「Blocked」만 선다
function 미실행이유(x: 첫장['plan']['cases'][number]['notRun'][number]): string {
  return x.cause === 'blocked' && x.blockedBy ? `Blocked 선행 케이스 ${x.blockedBy}` : 원인이름[x.cause];
}

function 계획대비차이(s: 첫장): 덩이[] {
  const 요약 = 건수글(
    [
      건('Not tested', s.plan.cases.reduce((n, c) => n + c.notRun.length, 0)),
      건('실행에 안 담김', s.plan.cases.reduce((n, c) => n + c.notIncluded.length, 0)),
      건('실행하지 않은 E2E 시나리오', s.plan.e2e.length),
      건('실행하지 않은 호환성 세트', s.plan.compat.length),
      건('실행하지 않은 성능 시나리오', s.plan.perf.length),
    ],
    '차이 없음',
  );
  const 덩이들: 덩이[] = [{ 형태: '절', 글: '계획 대비 차이', 접기: { 요약 } }];
  for (const c of s.plan.cases) {
    덩이들.push({ 형태: '글', 글: `${종류이름[c.kind]} — 활성 케이스 ${c.planned}건 중 ${c.ran}건 실행` });
    const 줄: 표줄[] = [
      ...c.notIncluded.map((x) => ({ 칸: [`${x.tcId} ${x.name}`, '—', '실행에 안 담김 · 사유 기록 없음'] })),
      ...c.notRun.map((x) => ({ 칸: [`${x.tcId} ${x.name}`, 디바이스이름[x.platform] ?? x.platform, `Not tested · ${미실행이유(x)}`] })),
    ];
    if (줄.length > 0) 덩이들.push({ 형태: '표', 머리: ['케이스', '디바이스', '사유'], 줄 });
  }
  const 안돈것 = [
    ['E2E 시나리오', s.plan.e2e],
    ['호환성 세트', s.plan.compat],
    ['성능 시나리오', s.plan.perf],
  ] as const;
  for (const [이름, 목록] of 안돈것) if (목록.length > 0) 덩이들.push({ 형태: '글', 글: `이번 빌드에 실행하지 않은 ${이름}: ${목록.join(' · ')}` });
  return 덩이들;
}

function 실패분류(s: 첫장): 덩이[] {
  const f = s.failures;
  const 덩이들: 덩이[] = [{ 형태: '절', 글: '실패 분류' }];
  if (f.counts.UNCLASSIFIED > 0) 덩이들.push({ 형태: '글', 글: `판정이 필요한 실패 ${f.counts.UNCLASSIFIED}건`, 결: '강조' });
  // 네 분류를 한 줄로 — 두 칸 세로 표는 이름과 숫자 사이가 벌어져 읽기 어렵다
  const 분류들 = ['PRODUCT', 'TEST', 'ENV', 'UNCLASSIFIED'] as const;
  덩이들.push({ 형태: '표', 머리: 분류들.map((k) => 분류이름[k]), 줄: [{ 칸: 분류들.map((k) => `${f.counts[k]}건`) }] });
  if (f.items.length === 0) 덩이들.push({ 형태: '글', 글: '통과하지 못한 케이스 없음' });
  else
    덩이들.push({
      형태: '표',
      머리: ['케이스', '종류', '디바이스', '분류', '가른 근거'],
      줄: f.items.map((x) => ({
        칸: [
          `${x.tcId} (RUN ${x.runId})`,
          종류이름[x.kind],
          x.platform === null ? '—' : (디바이스이름[x.platform] ?? x.platform),
          분류이름[x.class],
          x.by === 'PERSON' ? '사람 판정' : x.by === 'ISSUE' ? `Issue Bunker ${x.issueKey ?? ''}` : x.by === 'RULE' ? '원인 규칙' : '—',
        ],
      })),
    });
  return 덩이들;
}

/** 첫 장 — 개요 → 결과 요약 → 변경 사항 → 계획 대비 차이 → 실패 분류 → 남은 리스크 → 승인 (§3.17 결정 5). 절에 차례 번호를 단다(시안 B) */
export function 첫장글(r: 리포트응답): 덩이[] {
  let 번호 = 0;
  return [...개요(r), ...결과요약(r.summary), ...변경사항(r.summary), ...계획대비차이(r.summary), ...실패분류(r.summary), ...남은리스크(r), ...승인(r)].map((d) =>
    d.형태 === '절' ? { ...d, 글: `${++번호}. ${d.글}` } : d,
  );
}
