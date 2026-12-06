// 정식 실행 진행 창의 실행 중 내용. 실행 항목 · 러너 진행을 시험 실행과 같은 화면(RunLiveView)의 줄 · 단계 · 장면으로 옮긴다 (2026-12-07 사용자 "시험실행과 정식실행 둘다 동일 UI")

import { useEffect, useState } from 'react';

import { PC항목인가 } from '@platform/kit/types';
import { api, type RunItemSummary, type 항목진행 } from './api.js';
import { use말, use언어 } from './i18n.js';
import { 실행남은글 } from './remainText.js';
import { 제한경과글 } from './RunLiveCards.js';
import { type 장면, type 진행줄, type 줄상태, 실행중화면, 실행정보띠 } from './RunLiveView.js';
import { 막힌항목 } from './runFlow.js';
import { type RunDetail, type 진행, type 도는것, 진행상황 } from './runProgress.js';
import { 장면칸 } from './TrialLive.js';
import { 도는단계줄들 } from './trialView.js';
import { PLATFORM_LABEL } from './ui.js';
import { 그중미확정글 } from './unconfirmed.js';
import { 단계쌓기, type 쌓인단계 } from './useTrialQueue.js';

const 판정상태 = { PASS: 'pass', FAIL: 'fail', NA: 'na' } as const;

/** 러너가 지나갔지만 프로시저가 끝나야 판정이 오는 케이스는 Not tested 다 (2026-12-07 사용자 "Not tested로 처리 해도 됨") */
function 상태of(항목: RunItemSummary, 지금: 진행): 줄상태 {
  if (지금.지금도는것들.some((것) => 것.항목.historyId === 항목.historyId)) return 'run';
  if (항목.finishedAt !== null) return 막힌항목(항목) ? 'blocked' : 판정상태[항목.status];
  return 지금.지나간것들.includes(항목) ? 'na' : 'wait';
}

/** 같은 프로시저는 처음 나온 자리에 모으고 그 안은 실행 차례대로 */
function 실행순(items: RunItemSummary[]): RunItemSummary[] {
  const 첫자리 = new Map<string, number>();
  items.forEach((i, n) => {
    const 키 = i.procId ?? `#${String(i.historyId)}`;
    if (!첫자리.has(키)) 첫자리.set(키, n);
  });
  const 자리 = (i: RunItemSummary) => 첫자리.get(i.procId ?? `#${String(i.historyId)}`) ?? 0;
  return [...items].sort((a, b) => 자리(a) - 자리(b) || (a.execSeq ?? 0) - (b.execSeq ?? 0));
}

/** 진행 조회는 지금 단계만 준다. 2초마다 받은 단계를 쌓아 지난 단계의 걸린 시간을 낸다 — 시험 실행이 1.5초마다 쌓는 것과 같다 */
function use단계기록(것: 도는것 | undefined): 쌓인단계[] {
  const 키 = 것 === undefined ? null : (것.항목.execId ?? 것.항목.historyId);
  const 절차 = 것?.절차 ?? null;
  const [기록, set기록] = useState<{ 키: number | null; 단계들: 쌓인단계[] }>({ 키: null, 단계들: [] });
  const seq = 절차?.seq;
  const elapsedMs = 절차?.elapsedMs;
  const title = 절차?.title;
  useEffect(() => {
    const 새 = seq === undefined || title === undefined ? undefined : { seq, title, elapsedMs: elapsedMs ?? 0 };
    set기록((앞) => (앞.키 === 키 ? { 키, 단계들: 단계쌓기(앞.단계들, 새) } : { 키, 단계들: 단계쌓기([], 새) }));
  }, [키, seq, title, elapsedMs]);
  return 기록.키 === 키 ? 기록.단계들 : [];
}

/** 저장한 단계 제목이 지금 단계와 맞을 때만 쓴다. 동적으로 만든 단계면 남은 단계가 틀린다 (도메인/실행 §3.2) */
function 맞는제목(절차: 항목진행 | null): string[] | null {
  const 제목들 = 절차?.stepTitles;
  if (제목들 === undefined || 절차 === null) return null;
  return 절차.seq === undefined || 제목들[절차.seq - 1] === 절차.title ? 제목들 : null;
}

function 장면하나(runId: number, 것: 도는것, t: ReturnType<typeof use말>): 장면 {
  const { 항목, 절차 } = 것;
  const PC = PC항목인가(항목.platform);
  return {
    // 프로시저는 케이스마다 줄 번호가 바뀐다. 실행 단위로 묶어야 케이스가 넘어갈 때 칸이 다시 열리지 않는다
    키: String(항목.execId ?? 항목.historyId),
    그린다: (크게단추) => (
      <장면칸
        주소={절차?.live === true && !PC ? api.itemLive(runId, 항목.historyId) : null}
        영상주소={PC && 절차?.vision !== undefined ? api.itemPcScreen(runId, 항목.historyId) : null}
        도는중
        vision={절차?.vision?.url ?? null}
        폰이름={절차?.vision?.name ?? null}
        부제={항목.platform === 'mobile' && 절차?.vision === undefined ? t('가상 디바이스 · iPhone 14') : undefined}
        폰만={항목.platform === 'android' || PC}
        PC={PC}
        모바일웹={항목.platform === 'mobile'}
        늦춤글={false}
        뼈대={항목.platform === 'desktop' || 항목.platform === 'mobile'}
        머리끝={크게단추}
      />
    ),
  };
}

export function 정식진행내용({ data, 진행목록, 남은ms }: { data: RunDetail; 진행목록: 항목진행[]; 남은ms: number | null }) {
  const t = use말();
  const 언어 = use언어();
  const 지금 = 진행상황(data, 진행목록);
  const 첫것 = 지금.지금도는것들[0];
  const 단계들 = use단계기록(첫것);
  // 동시에 도는 항목이 기본 둘(EXECUTION_CONCURRENCY)이라 장면도 둘까지다
  const 도는것들 = 지금.지금도는것들.slice(0, 2);

  const 줄들: 진행줄[] = 실행순(data.items).map((i) => ({
    키: String(i.historyId),
    tcId: i.tcId,
    이름: i.tcName,
    procId: i.procId ?? null,
    procName: i.procName ?? null,
    상태: 상태of(i, 지금),
    디바이스: t(PLATFORM_LABEL[i.platform]),
  }));

  return (
    <>
      <실행정보띠 정식 정보={[data.serviceName, t('대상 서버 {서버}', { 서버: data.env }), [...new Set(줄들.map((줄) => 줄.디바이스))].join(' / '), t('케이스 {건수}건', { 건수: data.counts.total })]} />
      <실행중화면
      요약={{ 전체: data.counts.total, pass: data.counts.pass, fail: data.counts.fail, na: data.counts.na, blocked: data.counts.blocked ?? 0, 남은글: 실행남은글(남은ms, Date.now(), 언어), 미확정글: 그중미확정글(data.counts, 언어) }}
      줄들={줄들}
      단계={첫것 === undefined ? null : { 줄들: 도는단계줄들(단계들, 맞는제목(첫것.절차)), 끝남: false, 시간: 제한경과글(첫것.절차, 언어, t, 첫것.프로시저 !== undefined), 제목앎: 맞는제목(첫것.절차) !== null }}
      장면들={도는것들.map((것) => 장면하나(data.runId, 것, t))}
      />
    </>
  );
}
