// 표시용 모델을 증거 카드형(C 양식) A4 문서로 그린다. 이 HTML 이 곧 PDF 의 원본이다 (도메인/리포팅 §8.4)
// 가공하지 않는다 — 라벨·마스킹·빈 값은 collect.ts 가 이미 끝냈다. 여기서 또 하면 마스킹이 새는 자리가 둘이 된다

import { 한국시각 } from '../kst.js';
import type { EvidenceDocument, EvidenceHeader, EvidenceItem } from './collect.js';
import type { E2E요약줄 } from './e2eSummary.js';
import { 프로시저글 } from './collectProc.js';
import { 디바이스순서, 케이스로묶는다 } from './failuresShape.js';
import { 미리보기, 미리줄, 원래결과, 원래결과부록, 원문고리, 접힌줄, type 항목칸 } from './htmlFold.js';
import { 디바이스, 본문, 안전, 원문몸, 판정, 판정글자, 프로시저줄, 항목줄, 후속줄 } from './htmlItem.js';
import { 증적스타일 } from './htmlStyle.js';
import { 요약 } from './summary.js';

export interface RenderOptions {
  /** 문서 머리말의 「만든 시각」. 렌더 입력으로 받는다 — 함수 안에서 new Date() 를 부르면 재현성이 깨진다 (SPEC §3.3) */
  generatedAt: string;
  /** 접힌 줄을 HTML 은 그 자리에서 펼치고(details) PDF 는 부록으로 건다 — 닫힌 details 는 인쇄되지 않는다 */
  format: 'HTML' | 'PDF';
  /**
   * 차례 5 「E2E 요약」 — 그 서비스의 시나리오마다 마지막 실행. 만드는 시점에 읽어 넘긴다(generate.ts).
   * 비면(시나리오가 없거나 안 넘기면) 절을 그리지 않는다 (도메인/리포팅 §8.4)
   */
  e2e?: E2E요약줄[];
}

type 칸 = 항목칸;

interface 케이스 {
  /** 문서 안 케이스 차례 — 부록 고리 이름(`c-차례`)이다 */
  차례: number;
  tcId: string;
  tcName: string;
  칸들: 칸[];
  /** 실행 때 박제한 사유다. 한 실행 안의 같은 케이스는 같은 값을 받는다 (run_item.unconfirmed) */
  미확정: string | null;
  /** 카드에 펼칠 칸 — 깨진 디바이스마다 처음 실패한 회차. 비면 실패가 없는 케이스(줄)다 */
  펼침: { 칸: 칸; 회차글: string }[];
  /** 프로시저 안 케이스만 — 케이스 하나는 프로시저 하나에만 들어 디바이스 · 회차가 달라도 같다 */
  프로시저: EvidenceItem['procedure'];
  /** 이 케이스에 막혀 Blocked 로 끝난 후속 케이스 번호 — 실패 카드 끝에 한 줄로 선다 */
  후속: string[];
}

// 어느 회차를 펼치고 「N회 중 M회 실패」를 어떻게 세는지는 화면 카드와 같은 함수가 정한다 (실행 §8.3 · failuresShape.ts).
// 변화(회귀 실패 · 기존 실패)는 다른 실행의 값이라 문서에 안 넣으므로 빈 표를 준다 (도메인/리포팅 §8.4)
function 케이스로(items: EvidenceItem[]): 케이스[] {
  const 행들 = items.map((item, 번호) => ({
    historyId: 번호,
    tcId: item.tcId,
    tcName: item.tcName,
    platform: item.platform,
    attempt: item.attempt,
    status: item.status === 'NOT_RUN' ? ('NA' as const) : item.status,
  }));
  const 실패표 = new Map(케이스로묶는다(행들, new Map()).map((c) => [c.tcId, c]));

  const 표 = new Map<string, 케이스>();
  items.forEach((item, 번호) => {
    const c = 표.get(item.tcId) ?? { 차례: 0, tcId: item.tcId, tcName: item.tcName, 칸들: [], 미확정: null, 펼침: [], 프로시저: null, 후속: [] };
    c.칸들.push({ item, 번호 });
    c.미확정 ??= item.unconfirmed;
    c.프로시저 ??= item.procedure ?? null;
    표.set(item.tcId, c);
  });

  // 화면 카드와 같은 비교다 — 변화가 없으면 화면도 케이스 번호 차례다.
  // 로캘은 못박는다 — 서버 언어 설정을 따르면 같은 실행의 문서 차례가 서버마다 달라질 수 있다 (SPEC §3.3)
  const 케이스들 = [...표.values()].sort((a, b) => a.tcId.localeCompare(b.tcId, 'en'));
  케이스들.forEach((c, 차례) => {
    c.차례 = 차례;
    c.후속 = [...new Set(items.flatMap((i) => (i.blocked?.by === c.tcId ? [i.tcId] : [])))].sort((a, b) => a.localeCompare(b, 'en'));
    c.칸들.sort(
      (a, b) =>
        디바이스순서.indexOf(a.item.platform) - 디바이스순서.indexOf(b.item.platform) || a.item.attempt - b.item.attempt,
    );
    c.펼침 = (실패표.get(c.tcId)?.devices ?? []).flatMap((d) => {
      const 칸 = c.칸들.find((k) => k.번호 === d.firstFailedHistoryId);
      const 회차글 = d.attempts > 1 ? `<span class="tries">${d.attempts}회 중 ${d.failedAttempts}회 Fail</span>` : '';
      return 칸 === undefined ? [] : [{ 칸, 회차글 }];
    });
  });
  return 케이스들;
}

/** 펼치지 않은 칸 — 카드의 나머지 회차 · 통과 디바이스, 줄이면 전부. HTML 펼침과 PDF 부록이 같은 목록을 본다 */
function 접힌칸들(c: 케이스): 칸[] {
  return c.칸들.filter((k) => !c.펼침.some((p) => p.칸 === k));
}

// 판정 색을 쓰지 않는다 — 꼬리표일 뿐 판정이 아니다 (DESIGN.md 「판정 표기」 미확정)
function 미확정줄(c: 케이스): string[] {
  return c.미확정 === null ? [] : [`  <div class="u-reason">미확정 · ${안전(c.미확정)}</div>`];
}

// 화면 결과 표의 줄 대표 판정과 같은 규칙이다 — 실패가 없고 전부 통과가 아니면 미실행 (web/runFlow.ts 줄판정of)
function 가장나쁜(칸들: 칸[]): EvidenceItem['status'] {
  if (칸들.some((k) => k.item.status === 'FAIL')) return 'FAIL';
  return 칸들.every((k) => k.item.status === 'PASS') ? 'PASS' : 'NA';
}

// 칸이 다 Blocked 면 케이스도 「Blocked」다 — 화면 결과 표의 줄 판정과 같다
function 케이스머리(c: 케이스): string {
  return `${판정(가장나쁜(c.칸들), c.칸들.every((k) => k.item.blocked !== undefined))}<span class="tc-id">${안전(c.tcId)}</span><span class="tc-name">${안전(c.tcName)}</span>`;
}

// 덮인 항목이면 다시 돈 블록 바로 아래에 접힌 줄 「원래 결과」가 붙는다 (도메인/리포팅 §8.4 「다시 실행이 붙은 실행」)
function 펼친항목(k: 칸, format: RenderOptions['format'], 덧말 = '', id = ''): string[] {
  return [`  <div class="dev"${id}>`, `    <div class="dev-head">${항목줄(k.item, 덧말)}</div>`, ...본문(k.item, 원문고리(format, k.번호)), ...원래결과(k, format), `  </div>`];
}

function 카드(c: 케이스, format: RenderOptions['format']): string[] {
  return [
    `<section class="card">`,
    `  <h3 class="card-head">${케이스머리(c)}</h3>`,
    ...프로시저줄(c.프로시저),
    ...미확정줄(c),
    ...c.펼침.flatMap((p) => 펼친항목(p.칸, format, p.회차글)),
    ...접힌칸들(c).flatMap((k) => 접힌줄(format, 항목줄(k.item), `i-${k.번호}`, () => [...본문(k.item), ...원래결과(k, format)])),
    ...후속줄(c.후속),
    `</section>`,
  ];
}

// 통과 · 미실행 케이스 한 줄 — 디바이스마다 판정, 회차가 여럿이면 「3/3 통과」 (실행 §8.3 회차 요약)
function 줄글(c: 케이스): string {
  const 디바이스들 = 디바이스순서.flatMap((p) => {
    const 칸들 = c.칸들.filter((k) => k.item.platform === p);
    return 칸들.length === 0 ? [] : [{ p, 칸들 }];
  });
  const 디바이스글 = 디바이스들
    .map(({ p, 칸들 }) => {
      const 통과 = 칸들.filter((k) => k.item.status === 'PASS').length;
      const 하나 = 칸들[0]!.item;
      return `${디바이스[p]} ${칸들.length === 1 ? (하나.blocked === undefined ? 판정글자[하나.status] : 'Blocked') : `${통과}/${칸들.length} Pass`}`;
    })
    .join(' · ');
  // 디바이스마다 사유가 다를 수 있다 — 하나만 남기면 나머지는 부록까지 가야 보인다
  const 사유 = [...new Set(c.칸들.flatMap((k) => (k.item.notRunReason === null ? [] : [k.item.notRunReason])))].join(' · ');
  return [
    케이스머리(c),
    `<span class="devs">${디바이스글}</span>`,
    사유 === '' ? '' : `<span class="not-run">${안전(사유)}</span>`,
    c.프로시저 == null ? '' : `<span class="proc">${안전(프로시저글(c.프로시저))}</span>`,
    c.미확정 === null ? '' : `<span class="u-reason">미확정 · ${안전(c.미확정)}</span>`,
  ].join('');
}

function 부록(케이스들: 케이스[]): string[] {
  const 실을것 = 케이스들.flatMap((c) => {
    const 칸들 = 접힌칸들(c);
    return 칸들.length === 0 ? [] : [{ c, 칸들 }];
  });
  if (실을것.length === 0) return [];
  return [
    `<section class="appendix">`,
    `<h2 class="sec">부록 — 접힌 줄의 상세</h2>`,
    ...실을것.flatMap(({ c, 칸들 }) => [
      `<section class="app-case" id="c-${c.차례}">`,
      `  <h3 class="card-head">${케이스머리(c)}</h3>`,
      ...프로시저줄(c.프로시저),
      ...미확정줄(c),
      ...칸들.flatMap((k) => 펼친항목(k, 'PDF', '', ` id="i-${k.번호}"`)),
      `</section>`,
    ]),
    `</section>`,
  ];
}

// API 항목의 절차 원문 — PDF 만. 카드 · 접힌 줄 · 부록 어디서 건 고리든 여기 한 곳으로 온다 (도메인/API §3.8 「리포트」)
function 원문부록(케이스들: 케이스[]): string[] {
  // 덮인 항목의 원래 결과도 같은 고리 규칙으로 싣는다(`t-o번호-절차`)
  const 실을것 = 케이스들.flatMap((c) =>
    c.칸들.flatMap((k) =>
      [{ item: k.item, 원래: false }, ...(k.item.rerun === undefined ? [] : [{ item: k.item.rerun.original, 원래: true }])].flatMap(({ item, 원래 }) =>
        item.steps.flatMap((s) => (s.httpTrace === undefined ? [] : [{ k, item, 원래, s, t: s.httpTrace }])),
      ),
    ),
  );
  if (실을것.length === 0) return [];
  return [
    `<section class="appendix">`,
    `<h2 class="sec">부록 — 요청 · 응답 원문</h2>`,
    ...실을것.flatMap(({ k, item, 원래, s, t }) => [
      `<section class="app-trace" id="t-${원래 ? 'o' : ''}${k.번호}-${s.seq}">`,
      `  <div class="dev-head"><span class="tc-id">${안전(item.tcId)}</span>${항목줄(item)}<span class="step-title">${s.seq}. ${안전(s.title)}</span></div>`,
      ...원문몸(t),
      `</section>`,
    ]),
    `</section>`,
  ];
}

// 시각은 머리말의 실행 시각과 같은 형태(한국 시간)로 적는다 — 같은 문서 안에서 두 형태가 섞이지 않게
function E2E요약절(줄들: E2E요약줄[]): string[] {
  if (줄들.length === 0) return [];
  return [
    `<h2 class="sec">E2E 요약</h2>`,
    `<p class="axis">이 요약은 문서를 만든 때 기준이다</p>`,
    ...줄들.map((z) => {
      const 이름 = `<span class="tc-id">SC-${z.scenarioId}</span><span class="tc-name">${안전(z.name)}</span>`;
      if (z.startedAt === null || z.verdict === null) return `<div class="fold fold-line">${이름}<span class="devs">실행 기록 없음</span></div>`;
      // 단계 행 없이 멈춘 실행은 판정 없음인데 멈춘 단계도 없다 — 「모두 통과」는 통과에만 붙인다
      const 멈춘곳 = z.stoppedAt !== null ? ` · ${z.stoppedAt}번에서 종료` : z.verdict === 'PASS' ? ' · 모두 Pass' : '';
      const 미확정 = z.unconfirmed ? `<span class="badge">미확정</span>` : '';
      return `<div class="fold fold-line">${판정(z.verdict)}${이름}<span class="devs">${안전(한국시각(z.startedAt))}${멈춘곳}</span>${미확정}</div>`;
    }),
    `<p class="axis">케이스 판정은 위 카드와 줄이 정본이다</p>`,
  ];
}

/** 문서 맨 앞 — 서비스 이름 · 저장소 주소 · 실행에 박제된 값들. E2E 증적(htmlScenario.ts)도 같은 머리를 쓴다 (도메인/리포팅 §8.4 「증적 문서 머리말」) */
export function 머리말(h: EvidenceHeader, generatedAt: string): string[] {
  const 기기 = h.devices ?? [];
  return [
    `<header class="doc-head">`,
    `  <div class="service">${안전(h.serviceName)}</div>`,
    `  <div class="repo">${안전(h.testsRepo)}</div>`,
    `  <dl class="meta">`,
    `    <dt>실행 제목</dt><dd>${안전(h.title)}</dd>`,
    `    <dt>종류</dt><dd>${안전(h.kind)}</dd>`,
    `    <dt>실행 시각</dt><dd>${안전(한국시각(h.startedAt))}</dd>`,
    `    <dt>실행자</dt><dd>${안전(h.triggeredByName)}</dd>`,
    `    <dt>대상 서버</dt><dd>${안전(h.env)}</dd>`,
    `    <dt>대상 주소</dt><dd>${안전(h.baseUrl)}</dd>`,
    // 앱 항목이 있는 실행만 — 브라우저 실행 · E2E 증적에는 줄이 없다 (도메인/리포팅 §8.4 · APP-F1-05)
    ...(기기.length === 0 ? [] : [`    <dt>디바이스</dt><dd>${안전(기기.join(' / '))}</dd>`]),
    `    <dt>만든 시각</dt><dd>${안전(한국시각(generatedAt))}</dd>`,
    `  </dl>`,
    `</header>`,
  ];
}

/** 문서 껍데기 — 제목 · 글꼴 · 종이. 케이스 증적과 E2E 증적이 같은 판을 쓴다 */
export function 문서판(제목: string, 몸: string[]): string {
  return [
    `<!doctype html>`,
    `<html lang="ko">`,
    `<head>`,
    `<meta charset="utf-8">`,
    `<title>${안전(제목)}</title>`,
    `<style>${증적스타일}</style>`,
    `</head>`,
    `<body>`,
    `<div class="doc">`,
    ...몸,
    `</div>`,
    `</body>`,
    `</html>`,
  ].join('\n');
}

// 실패 카드 → 통과 · 미실행 줄. 증적은 h2, QA 리포트 구획은 그 아래 h3 으로 건다
function 카드와줄(케이스들: 케이스[], format: RenderOptions['format'], 머리: (글: string) => string, 미리 = false): string[] {
  const 실패들 = 케이스들.filter((c) => c.펼침.length > 0);
  const 줄들 = 케이스들.filter((c) => c.펼침.length === 0);
  const 줄몸 = 줄들.flatMap((c) => 접힌줄(format, 줄글(c), `c-${c.차례}`, () => c.칸들.flatMap((k) => 펼친항목(k, format))));
  return [
    머리(`Fail 케이스 ${실패들.length}건`),
    ...(실패들.length === 0 ? [`<p class="none">Fail 케이스가 없습니다</p>`] : 실패들.flatMap((c) => 카드(c, format))),
    // 미확정도 따로 묶지 않고 제자리에 섞는다 — 줄마다 「미확정 · 사유」가 꼬리표 구실을 한다 (도메인/리포팅 · 실행 §3.2)
    ...(줄들.length === 0
      ? []
      : [
          머리(`Pass · Not tested 케이스 ${줄들.length}건`),
          // QA 리포트 HTML 만 앞 미리줄만 보인다. 증적 문서는 실행 하나라 다 보인다
          ...(미리 ? 미리보기(['<div class="more-lines">', ...줄몸, '</div>'], 줄들.length, 줄들.length - 미리줄, '건') : 줄몸),
        ]),
  ];
}

// 실패 카드가 먼저 서야 부록 차례가 증적과 같다
function PDF부록(케이스들: 케이스[]): string[] {
  const 차례 = [...케이스들.filter((c) => c.펼침.length > 0), ...케이스들.filter((c) => c.펼침.length === 0)];
  return [...부록(차례), ...원래결과부록(차례.flatMap((c) => c.칸들.map((k) => ({ 머리: 케이스머리(c), k })))), ...원문부록(차례)];
}

export function renderHtml(doc: EvidenceDocument, options: RenderOptions): string {
  const 케이스들 = 케이스로(doc.items);
  return 문서판(`${doc.header.serviceName} 리포트 — RUN ${doc.runId}`, [
    ...머리말(doc.header, options.generatedAt),
    ...요약(doc.items),
    ...카드와줄(케이스들, options.format, (글) => `<h2 class="sec">${글}</h2>`),
    ...E2E요약절(options.e2e ?? []),
    ...(options.format === 'PDF' ? PDF부록(케이스들) : []),
  ]);
}

/**
 * QA 리포트 구획 — 여러 실행에서 고른 항목을 증적과 같은 카드 · 줄로 그린다 (도메인/리포팅 §3.17 「종류별 구획」).
 * 부록 고리 번호(c- · i- · t-)가 문서 하나에서 겹치지 않게 모든 항목을 한 번에 센다. 부록은 문서 끝에 한 번만 붙인다
 */
export function 카드묶음(items: EvidenceItem[], format: RenderOptions['format']): { 구획: (고름: (tcId: string) => boolean) => string[]; 부록: string[] } {
  const 케이스들 = 케이스로(items);
  return {
    구획: (고름) => 카드와줄(케이스들.filter((c) => 고름(c.tcId)), format, (글) => `<h3 class="sub">${글}</h3>`, format === 'HTML'),
    부록: format === 'PDF' ? PDF부록(케이스들) : [],
  };
}
