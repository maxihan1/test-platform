// 승인 카드의 결과 막대. 작성 중 마지막 실행의 판정을 나눠 칠하고 줄마다 수와 다음 할 일을 적는다 (도메인/작성-결정 "승인 카드의 결과 숫자" · AHI-F2-08)

import { Fragment } from 'react';

import type { 목록요약 } from '../authoring/listSummary.js';

import { use말 } from './i18n.js';

/** 케이스 하나는 한 칸에만 든다. 0 인 칸은 그리지 않고, 판정 색은 판정에만 쓴다 (DESIGN.md 원칙 1). 판정을 모르면 그리지 않는다 */
export function 결과막대({ r }: { r: NonNullable<목록요약['result']> }) {
  const t = use말();
  if (r.pass === null || r.fail === null) return null;
  const 다름 = r.specDiffers ?? 0;
  // Blocked · 건너뜀 · 실행 기록 없음은 Fail 이 아니라 Not tested 다. 이 칸이 없는 서버는 fail 에 넣어 보낸다(0)
  const 미실행 = r.notTested ?? 0;
  const 이어서 = r.heldFail ?? 0;
  const 자동불가 = r.heldNoAuto ?? 0;
  const 제외 = r.heldOut ?? 0;
  // 값을 넣어 풀린 보류다. 막대 합이 케이스 수와 맞게 따로 칸을 둔다
  const 넣음 = Math.max(0, (r.held ?? 0) - 이어서 - 자동불가 - 제외);
  const 칸들 = [
    { 색: 'pass', 이름: 'Pass', 수: r.pass, 글: t('작성 중 마지막 실행에서 Pass 했습니다') },
    { 색: 'diff', 이름: t('기획서와 다름'), 수: 다름, 글: t('[결함 판정]에서 판정합니다') },
    { 색: 'fail', 이름: 'Fail', 수: r.fail - 다름, 글: t('작성 중 마지막 실행에서 Pass 하지 못했습니다') },
    { 색: 'nt', 이름: t('마지막 실행에서 결과가 없는 케이스'), 수: 미실행, 글: t('작성 중 마지막 실행에서 Blocked 됐거나 실행하지 않았습니다. 결과는 정식 실행에서 나옵니다') },
    { 색: 'next', 이름: t('AI 가 이어서 확인'), 수: 이어서, 글: t('승인한 뒤 [남은 Fail 수정]으로 AI 가 이어서 수정합니다. 그동안 정식 실행에서는 Not tested 입니다') },
    { 색: 'noauto', 이름: t('자동으로 확인할 수 없는 케이스'), 수: 자동불가, 글: t('실행할 때 건너뜁니다. 필요 없으면 [케이스 제외]를 누릅니다') },
    { 색: 'input', 이름: t('입력값을 넣은 케이스'), 수: 넣음, 글: t('반영할 때 넣은 입력값으로 3번 실행합니다') },
    { 색: 'out', 이름: t('제외한 케이스'), 수: 제외, 글: t('[값 입력]에서 제거했거나 [다음에 작성]으로 넘겨 케이스 목록에 들어가지 않습니다') },
  ].filter((칸) => 칸.수 > 0);
  const 누락 = r.reqsMissing ?? 0;
  return (
    <div className="decide-result">
      <div className="decide-result-bar" aria-hidden="true">
        {칸들.map((칸) => (
          <i key={칸.색} className={칸.색} style={{ flexGrow: 칸.수 }} />
        ))}
      </div>
      <dl className="decide-box decide-result-rows">
        {칸들.map((칸) => (
          <Fragment key={칸.색}>
            <dt>
              <i className={`decide-result-sw ${칸.색}`} aria-hidden="true" />
              {칸.이름}
            </dt>
            <dd>
              {t('{수}건', { 수: 칸.수 })} · {칸.글}
            </dd>
          </Fragment>
        ))}
        {누락 === 0 ? null : (
          <>
            <dt>{t('누락된 요구사항')}</dt>
            <dd>
              {t('{수}건', { 수: 누락 })} · {t('승인한 뒤 [남은 요구사항으로 이어 작성]으로 추가합니다')}
            </dd>
          </>
        )}
      </dl>
      {/* 정식 실행 결과가 아니라 작성 중 마지막 실행의 판정이라 예상으로만 적는다 */}
      <small className="hint">
        {t('승인하면 {수}건이 케이스 목록에 들어갑니다. 작성 중 마지막 실행으로 예상한 다음 정식 실행 결과는 Pass {pass} · Fail {fail} · Not tested {nt} 입니다', {
          수: r.pass + r.fail + 미실행 + 이어서 + 자동불가 + 넣음,
          pass: r.pass,
          fail: r.fail,
          nt: 이어서 + 자동불가,
        })}
      </small>
    </div>
  );
}
