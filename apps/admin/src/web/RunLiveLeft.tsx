// 정식 실행 진행 창의 왼쪽 칸 — 숫자 한 덩어리 → 진행 중 → 끝남 → 대기 (도메인/실행 §8.16 ⑤ · 점검표 D7)
// 줄 하나가 프로시저 하나다. 케이스 줄로 세우면 184건 실행이 끝없이 이어지고 어느 프로시저인지 안 보였다 (2026-11-30 사용자 시안 A)
// 이전 버전은 숫자 · 「11/12 완료」 · 남은 시간 · 「진행 중」이 한 줄씩 쌓여 화면 카드가 접힌 아래로 밀렸다

import { useState } from 'react';

import type { RunItemSummary } from './api.js';
import { groupByCase } from './group.js';
import { use말, use언어 } from './i18n.js';
import { 실행남은글 } from './remainText.js';
import { 프로시저머리줄 } from './RunFlowTable.js';
import { 짧은단계글 } from './RunLiveCards.js';
import { 막힌항목, 줄판정of } from './runFlow.js';
import { type RunDetail, type 진행, type 진행덩어리, 진행묶음 } from './runProgress.js';
import { PLATFORM_LABEL, STATUS_LABEL } from './ui.js';
import { 그중미확정글 } from './unconfirmed.js';

// 5000건짜리 실행도 2초마다 다시 그린다 — 끝남 · 대기는 앞 몇 줄만 그리고 나머지는 수로 말한다
const 줄최대 = 30;

/** 판정 알약 하나 — 0 은 점선 회색이라 실패가 없을 때 빨간색이 안 보인다 (시안 A ④ · trialResult.css) */
export function 셈알약({ 종류, 이름, 수, 덧 }: { 종류: 'pass' | 'fail' | 'na'; 이름: string; 수: number; 덧?: string }) {
  return (
    <span className={수 === 0 ? 'pill zero' : `pill ${종류}`}>
      {이름} <b>{수}</b>
      {덧 === undefined ? null : ` ${덧}`}
    </span>
  );
}

/** Blocked 는 Not tested 의 사유다 — 0 이면 괄호를 안 적는다 (WORDS 「Not tested 3 (Blocked 2)」) */
export const 막힌덧 = ({ blocked = 0 }: { blocked?: number }): string | undefined => (blocked === 0 ? undefined : `(Blocked ${String(blocked)})`);

const 알약종류 = { PASS: 'pass', FAIL: 'fail', NA: 'na' } as const;

/** 항목 하나의 오른쪽 알약 — 도는 것은 단계, 끝난 것은 판정, 러너가 지나갔지만 판정이 아직인 프로시저 안 케이스는 「종료」, 나머지는 「대기」다 */
function 알약({ 항목, 지금 }: { 항목: RunItemSummary; 지금: 진행 }) {
  const t = use말();
  const 도는 = 지금.지금도는것들.find((것) => 것.항목.historyId === 항목.historyId);
  if (도는 !== undefined) return <span className="pill run">{짧은단계글(도는.절차, t) ?? t('진행 중')}</span>;
  if (항목.finishedAt !== null) return <span className={`pill ${알약종류[항목.status]}`}>{막힌항목(항목) ? 'Blocked' : t(STATUS_LABEL[항목.status])}</span>;
  return <span className="pill wait">{지금.지나간것들.includes(항목) ? t('종료') : t('대기')}</span>;
}

function 줄({ 항목, 지금, 차례, 디바이스 = true }: { 항목: RunItemSummary; 지금: 진행; /** 프로시저 안 케이스면 실행 차례 */ 차례?: number | null; 디바이스?: boolean }) {
  const t = use말();
  const 기다림 = 항목.finishedAt === null && !지금.지금도는것들.some((것) => 것.항목.historyId === 항목.historyId) && !지금.지나간것들.includes(항목);
  return (
    <li className={기다림 ? 'wait' : undefined}>
      {차례 === undefined ? null : <span className="rl-seq num">{차례 ?? ''}</span>}
      <span className="mono">{항목.tcId}</span>
      {디바이스 ? <span className="dv">{t(PLATFORM_LABEL[항목.platform])}</span> : <span />}
      <알약 항목={항목} 지금={지금} />
    </li>
  );
}

/**
 * 프로시저 한 줄 — 머리 줄은 결과 표의 것을 그대로 쓴다(번호 · 이름 · 판정 점 · 건수). 눌러서 펼치면 안의 케이스가 실행 차례대로 선다.
 * 판정 점은 결과 표처럼 케이스 하나에 점 하나다 — 디바이스 · 회차가 여럿이면 항목 수와 점 수가 다르다
 */
function 프로시저줄({ b, 지금, 열림, on펼침 }: { b: 진행덩어리; 지금: 진행; 열림: boolean; on펼침: (열림: boolean) => void }) {
  const 칸 = [...new Set(b.항목들.map((i) => i.platform))];
  return (
    <li className={지금.지금도는것들.some((것) => 것.항목.procId === b.procId) ? 'rl-proc on' : 'rl-proc'}>
      <button type="button" className="rl-proc-head" aria-expanded={열림} onClick={() => on펼침(!열림)}>
        <span className="rl-caret" aria-hidden="true">
          {열림 ? '▾' : '▸'}
        </span>
        <프로시저머리줄 procId={b.procId ?? ''} procName={b.procName} 판정들={groupByCase(b.항목들).map((g) => 줄판정of(g, 칸))} />
      </button>
      {!열림 ? null : (
        // 프로시저는 보통 디바이스 하나다 — 같은 이름을 줄마다 되풀이하면 좁은 칸에서 단계 알약에 밀려 꺾인다
        <ul>
          {b.항목들.map((i) => (
            <줄 key={i.historyId} 항목={i} 지금={지금} 차례={i.execSeq ?? null} 디바이스={칸.length > 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

const 건수 = (bs: 진행덩어리[]) => bs.reduce((n, b) => n + b.항목들.length, 0);

/** 구획 하나 — 줄 수와 항목 수가 다르면(프로시저가 있으면) 항목 수도 적는다. 위 「129 / 184 완료」와 같은 단위다 */
function 묶음({ 이름, 덩어리들, 지금, 펼침, on펼침 }: { 이름: string; 덩어리들: 진행덩어리[]; 지금: 진행; 펼침: (b: 진행덩어리) => boolean; on펼침: (b: 진행덩어리, 열림: boolean) => void }) {
  const t = use말();
  if (덩어리들.length === 0) return null;
  const 보일 = 덩어리들.slice(0, 줄최대);
  const 남은건 = 건수(덩어리들.slice(줄최대));
  return (
    <>
      <div className="ih">
        {이름} {덩어리들.length}
        {건수(덩어리들) === 덩어리들.length ? null : <> · {t('{건수}건', { 건수: 건수(덩어리들) })}</>}
      </div>
      <ul>
        {보일.map((b) =>
          b.procId === null ? (
            <줄 key={b.열쇠} 항목={b.항목들[0]!} 지금={지금} />
          ) : (
            <프로시저줄 key={b.열쇠} b={b} 지금={지금} 열림={펼침(b)} on펼침={(열림) => on펼침(b, 열림)} />
          ),
        )}
      </ul>
      {남은건 <= 0 ? null : <p className="hint more">{t('외 {건수}건', { 건수: 남은건 })}</p>}
    </>
  );
}

export function 진행왼쪽({ data, 진행: 지금, 남은ms }: { data: RunDetail; 진행: 진행; 남은ms: number | null }) {
  const t = use말();
  const 언어 = use언어();
  const { 막대, 끝난수, 전체수 } = 지금;
  const 구획 = 진행묶음(data.items, 지금);
  // 사람이 누른 것만 기억한다. 누르지 않은 프로시저는 돌 때 펼쳐지고 끝나면 접힌다 — 2초마다 다시 그려도 지금 도는 것을 따라간다
  const [누름, set누름] = useState<Record<string, boolean>>({});
  const 묶음손 = {
    지금,
    펼침: (b: 진행덩어리) => 누름[b.열쇠] ?? 구획.도는것.includes(b),
    on펼침: (b: 진행덩어리, 열림: boolean) => set누름((앞) => ({ ...앞, [b.열쇠]: 열림 })),
  };
  const 미확정 = 그중미확정글(data.counts, 언어);

  return (
    <div className="rl-left">
      <div className="rl-prog">
        {/* 전체수가 0 이면 막대를 안 그린다 — 칸이 다 폭 0 이라 회색 빈 띠만 남는다 (RunResult.tsx 와 같은 판단) */}
        {전체수 === 0 ? null : (
          <div className="rl-bar" aria-hidden="true">
            <i style={{ flex: 막대.통과, background: 'var(--pass)' }} />
            <i style={{ flex: 막대.실패, background: 'var(--fail)' }} />
            <i style={{ flex: 막대.미실행, background: 'var(--na)' }} />
            <i style={{ flex: 막대.남은것, background: 'var(--well)' }} />
          </div>
        )}
        <div className="rl-row">
          <span>{t('{끝난} / {전체} 완료', { 끝난: 끝난수, 전체: 전체수 })}</span>
          <span className="hint">{실행남은글(남은ms, Date.now(), 언어)}</span>
        </div>
        {/* 색만으로 판정을 전하지 않는다 — 알약마다 글자와 수를 같이 적는다 (§8.9) */}
        <div className="rl-pills">
          <셈알약 종류="pass" 이름={t('Pass')} 수={막대.통과} />
          <셈알약 종류="fail" 이름={t('Fail')} 수={막대.실패} />
          <셈알약 종류="na" 이름={t('Not tested')} 수={막대.미실행} 덧={막힌덧(data.counts)} />
        </div>
        {미확정 === '' ? null : <p className="hint">{미확정}</p>}
      </div>
      <div className="rl-items">
        <묶음 이름={t('진행 중')} 덩어리들={구획.도는것} {...묶음손} />
        <묶음 이름={t('종료')} 덩어리들={구획.끝난것} {...묶음손} />
        <묶음 이름={t('대기')} 덩어리들={구획.대기것} {...묶음손} />
      </div>
    </div>
  );
}
