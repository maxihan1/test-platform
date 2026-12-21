// 확인 필요 카드에서 요구사항 줄 아래에 붙는 출처 줄 · 이유 줄 · 케이스 줄. 무엇을 근거로 왜 묻는지와 커버하는 케이스 결과를 보인다 (작성-결정 "출처 줄" · "이유 줄 · 케이스 줄")

import { Fragment, useState } from 'react';

import { 직접작성, 화면에서 } from '../prd/rules.js';
import type { 결정항목 } from './decideApi.js';
import { use말 } from './i18n.js';

type 확인항목 = Extract<결정항목, { kind: 'CHECK' }>;

/**
 * 요구사항 문장 아래 출처 줄. 근거 차례로 원문과 자료 이름을 보이고, 원문이 길면 두 줄까지만 보이다 [펴기]로 다 본다.
 * 화면 기준 · 판정 요청 · 그 밖의 확인 필요 카드가 쓴다. 문장 하나만 보고는 무엇을 확인하라는지 몰랐다 (작성-결정 "출처 줄" · 2026-12-18)
 */
export function 출처줄들({ options }: { options: 확인항목['options'] }) {
  const t = use말();
  const 풀이: Record<string, string> = { [화면에서]: t('실제 화면에서 본 것'), [직접작성]: t('사람이 직접 적은 것') };
  return options.map((o, i) => (
    <Fragment key={`${String(i)}-${o.asset}`}>
      <span className="hint">{i === 0 ? t('출처') : ''}</span>
      <출처원문 글={o.quote} 자료={풀이[o.asset] ?? o.asset} />
    </Fragment>
  ));
}

function 출처원문({ 글, 자료 }: { 글: string; 자료: string }) {
  const t = use말();
  const [폈나, set폈나] = useState(false);
  const 긴글 = 글.length > 100;
  return (
    <span className="decide-source">
      <q className={긴글 && !폈나 ? 'decide-clip' : undefined}>{글}</q> <span className="hint">· {자료}</span>
      {!긴글 ? null : (
        <button type="button" className="btn ghost small" aria-expanded={폈나} onClick={() => set폈나(!폈나)}>
          {폈나 ? t('접기') : t('펴기')}
        </button>
      )}
    </span>
  );
}

/**
 * 출처 줄 다음 자리다. 이유가 없는 이전 항목과 실행을 못 보는 사람(cases null)에게는 그 줄을 그리지 않는다.
 * 겹침은 같은 응답의 [결함 판정] 항목이 커버하는 요구사항 번호다. 확인 필요 504건 중 이유가 적힌 것은 59건이라 문장만 보고 확정했다(2026-12-17 측정)
 */
export function 이유케이스줄들({ x, 겹침 }: { x: 확인항목; 겹침: ReadonlySet<string> }) {
  const t = use말();
  const c = x.cases;
  // 케이스 하나는 결과 하나에만 든다(decisionCases.ts 요구케이스셈). 0 인 결과는 적지 않는다
  const 결과들 =
    c === null
      ? []
      : [
          [c.pass, t('Pass {수}', { 수: c.pass })],
          [c.fail, t('Fail {수}', { 수: c.fail })],
          [c.specDiffers, t('기획서와 다름 {수}', { 수: c.specDiffers })],
          [c.held, t('입력이 필요한 케이스 {수}', { 수: c.held })],
          [c.notTested, t('Not tested {수}', { 수: c.notTested })],
        ].flatMap(([수, 글]) => (수 === 0 ? [] : [글]));
  return (
    <>
      {x.reason === null ? null : (
        <>
          <span className="hint">{t('이유')}</span>
          <span>{x.reason}</span>
        </>
      )}
      {c === null ? null : (
        <>
          <span className="hint">{t('케이스')}</span>
          <span>
            {c.total === 0 ? t('이 요구사항을 커버하는 케이스가 없습니다') : [t('{수}건', { 수: c.total }), ...결과들].join(' · ')}
            {/* 반영 전 작성의 결과를 같이 셌다. 그 작성 상세에서 케이스를 본다 */}
            {c.roots.map((r) => (
              <Fragment key={r}>
                {' · '}
                <a href={`#/authoring/${String(r)}`}>{t('반영 전 작성 #{번호}', { 번호: r })}</a>
              </Fragment>
            ))}
          </span>
        </>
      )}
      {!겹침.has(x.reqId) ? null : (
        <>
          <span />
          <span className="hint">{t('같은 요구사항을 [결함 판정] 탭에서도 묻습니다')}</span>
        </>
      )}
    </>
  );
}
