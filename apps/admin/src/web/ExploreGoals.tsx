// [탐색]의 신규 탐색 판. 후보 제안 상태 · 목표 직접 추가 · AI 검토 결과 · 목표 목록 하나 (도메인/탐색적테스트 §8.22 "[탐색]")

import { useState } from 'react';

import type { 탐색목록, 탐색목표 } from './exploreApi.js';
import { 검토중인가, 목표글최대, 목표종류, 제안실패글, 확정되나, 후보먼저, type 탐색자리 } from './exploreView.js';
import { use말, use언어 } from './i18n.js';
import { 빈화면 } from './ui.js';

export type 목표일 = { kind: 'SUGGEST' } | { kind: 'REVIEW'; text: string; id: number | null } | { kind: 'CONFIRM' | 'DELETE'; 목표: 탐색목표 };

function 목표글({ g, 작은글 }: { g: 탐색목표; 작은글: string }) {
  const 언어 = use언어();
  return (
    <>
      <span>
        <strong>{g.title}</strong>
        <small>{작은글}</small>
      </span>
      {/* 검토한 목표의 why 는 겹치는 케이스라 아래 검토 결과에 적는다 */}
      <span className="why">{g.state === 'READY' ? g.why : null}</span>
      <span className="tag">
        <span className="xt-tag">{목표종류(g.angle, 언어)}</span>
      </span>
    </>
  );
}

/** 직접 추가한 목표의 [수정] · [삭제]. 확정하기 전에도 뒤에도 같다 */
function 수정삭제({ g, 잠금, 수정중, on일, on수정 }: { g: 탐색목표; 잠금: boolean; 수정중: boolean; on일: (일: 목표일) => void; on수정: () => void }) {
  const t = use말();
  return (
    <>
      <button type="button" className="btn ghost small" disabled={잠금 || 수정중} onClick={on수정}>
        {t('수정')}
      </button>
      <button type="button" className="btn ghost small" disabled={잠금} onClick={() => on일({ kind: 'DELETE', 목표: g })}>
        {t('삭제')}
      </button>
    </>
  );
}

/** 확정하기 전의 직접 추가한 목표. 검토 중 · 검토 실패 · 사람이 확인할 차례 */
function 확인줄({ g, 쓰나, 잠금, 수정중, on일, on수정 }: { g: 탐색목표; 쓰나: boolean; 잠금: boolean; 수정중: boolean; on일: (일: 목표일) => void; on수정: () => void }) {
  const t = use말();
  const 검토중 = 검토중인가(g);
  const 되나 = 확정되나(g);
  const 작은글 = 검토중 ? t('AI가 검토하는 중입니다') : g.failed ? t('AI 검토에 실패했습니다') : 되나 ? t('검토 결과를 확인하고 확정하면 선택할 수 있습니다') : t('[수정]으로 목표를 다시 적으면 AI가 다시 검토합니다');
  const 결과 = [
    [t('탐색 방법'), g.how],
    [t('볼 것'), g.watch],
    [t('겹치는 케이스'), g.why],
  ].filter(([, 값]) => 값 !== '');
  return (
    <li>
      <div className="xt-goal">
        {쓰나 ? <input type="checkbox" disabled aria-label={t('{목표} · 확정하기 전에는 선택할 수 없습니다', { 목표: g.title })} /> : null}
        <목표글 g={g} 작은글={작은글} />
      </div>
      {검토중 || (g.failed && !쓰나) ? null : (
        <div className="xt-check">
          {g.failed ? null : (
            <>
              <h4>{t('AI 검토 결과')}</h4>
              {g.question === null ? null : <p className="xt-ask">{g.question}</p>}
              <dl>
                {결과.map(([이름, 값]) => (
                  <div key={이름}>
                    <dt>{이름}</dt>
                    <dd>{값}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {쓰나 ? (
            <div className="xt-check-acts">
              {g.failed ? (
                <button type="button" className="btn ghost small" disabled={잠금} onClick={() => on일({ kind: 'REVIEW', text: g.text ?? g.title, id: g.id })}>
                  {t('다시 검토 요청')}
                </button>
              ) : (
                <button type="button" className="btn ghost small" disabled={잠금 || !되나} onClick={() => on일({ kind: 'CONFIRM', 목표: g })}>
                  {t('확정')}
                </button>
              )}
              <수정삭제 g={g} 잠금={잠금} 수정중={수정중} on일={on일} on수정={on수정} />
            </div>
          ) : null}
        </div>
      )}
    </li>
  );
}

export function 신규탐색({ 목록, 쓰나, 잠금, 자리, set자리, on일 }: {
  목록: 탐색목록;
  쓰나: boolean;
  /** 서버에 보내는 중이다 */
  잠금: boolean;
  자리: 탐색자리;
  set자리: (고침: (앞: 탐색자리) => 탐색자리) => void;
  on일: (일: 목표일) => void;
}) {
  const t = use말();
  const 언어 = use언어();
  const [폄, set폄] = useState(false);
  const { goals, suggest } = 목록;
  const 제안중 = suggest.status === 'QUEUED' || suggest.status === 'RUNNING';
  const 후보있나 = goals.some((g) => g.source === 'AI');
  const 접은수 = goals.filter((g) => g.source === 'PERSON').length + 후보먼저;
  const 접힌것 = goals.slice(접은수);
  // 접힌 줄을 선택해 둔 채 돌아왔으면 편다. 한 번 펴면 그대로 둔다. 선택을 풀 때 다시 접히면 누르던 줄이 사라진다
  if (!폄 && 접힌것.some((g) => 자리.고른.includes(g.id))) set폄(true);
  const 보일것 = 폄 ? goals : goals.slice(0, 접은수);
  const 고른수 = goals.filter((g) => g.state === 'READY' && 자리.고른.includes(g.id)).length;
  const { 수정 } = 자리;
  const 입력글 = 수정?.글 ?? 자리.추가;
  const 적던 = 입력글?.trim() ?? '';
  // 수정하던 목표를 다른 사람이 삭제했으면 적은 글을 직접 추가로 보낸다
  const 수정할것 = 수정 !== null && goals.some((g) => g.id === 수정.id) ? 수정.id : null;

  if (!목록.learned) {
    return (
      <section className="authoring-panel" aria-label={t('신규 탐색')}>
        <h3>{t('신규 탐색')}</h3>
        <p className="fq-summary">{t('배운 데이터가 없습니다. 테스트 작성을 먼저 진행하세요')}</p>
      </section>
    );
  }
  const 수정열기 = (g: 탐색목표) => (): void => set자리((앞) => ({ ...앞, 수정: { id: g.id, 글: g.text ?? g.title } }));
  const 제안버튼 = (글: string) => (
    <button type="button" className="btn ghost small" disabled={잠금 || 제안중} onClick={() => on일({ kind: 'SUGGEST' })}>
      {글}
    </button>
  );
  return (
    <section className="authoring-panel" aria-label={t('신규 탐색')}>
      <h3>{t('신규 탐색')}</h3>
      <p className="fq-summary">{t('선택한 목표를 AI가 하나씩 플레이합니다. 발견한 결함 의심은 다른 AI가 절차만 보고 다시 확인하고, 재현된 것만 결과에 표시합니다')}</p>
      <div className="wiz-fq-sec">
        <div className="wiz-fq-head">
          <strong>{t('탐색 목표')}</strong>
          <span className="wiz-fq-count">{goals.length === 0 ? null : t('{수}개 선택 · {전체}개 중', { 수: 고른수, 전체: goals.length })}</span>
          {쓰나 ? (
            <>
              {후보있나 ? 제안버튼(t('후보 다시 제안')) : null}
              <button type="button" className="btn ghost small" disabled={입력글 !== null} onClick={() => set자리((앞) => ({ ...앞, 추가: '' }))}>
                {t('목표 직접 추가')}
              </button>
            </>
          ) : null}
        </div>
        {제안중 ? (
          <p className="fq-caveat" role="status">
            <span className="pulse" aria-hidden="true" />
            {t('AI가 후보를 만드는 중입니다')}
          </p>
        ) : suggest.status === 'FAILED' ? (
          <p className="fq-caveat" role="alert">
            {t('후보를 만들지 못했습니다')}
            {suggest.error === null ? null : ` · ${제안실패글(suggest.error, 언어)}`}
          </p>
        ) : null}
        {/* 다시 제안하다 실패하면 이전 후보가 남는다. 그 후보가 오래된 것도 같이 알린다 */}
        {!제안중 && suggest.stale && 후보있나 ? <p className="fq-caveat">{t('최근 탐색 결과를 반영하지 않은 후보입니다')}</p> : null}
        {쓰나 && 입력글 !== null ? (
          <form
            className="xt-add"
            onSubmit={(e) => {
              e.preventDefault();
              if (적던 !== '' && !잠금) on일({ kind: 'REVIEW', text: 적던, id: 수정할것 });
            }}
          >
            <input
              // 추가와 수정을 오가면 신규 입력으로 보고 다시 포커스한다
              key={수정?.id ?? 'new'}
              autoFocus
              value={입력글}
              maxLength={목표글최대}
              placeholder={t('예: 웨이브 중에 창 크기를 변경하며 식물 심기')}
              aria-label={수정할것 === null ? t('직접 추가할 목표') : t('수정할 목표')}
              onChange={(e) => {
                const 글 = e.target.value;
                set자리((앞) => (앞.수정 === null ? { ...앞, 추가: 글 } : { ...앞, 수정: { ...앞.수정, 글 } }));
              }}
            />
            <button type="button" className="btn ghost" onClick={() => set자리((앞) => (앞.수정 === null ? { ...앞, 추가: null } : { ...앞, 수정: null }))}>
              {t('취소')}
            </button>
            <button type="submit" className="btn ghost" disabled={적던 === '' || 잠금}>
              {t('검토 요청')}
            </button>
            <small>{t('AI가 배운 데이터와 케이스를 보고 탐색 방법을 정리합니다. 확정한 목표만 실행합니다')}</small>
          </form>
        ) : null}
        {goals.length === 0 ? null : (
          <ul className={쓰나 ? 'xt-goals' : 'xt-goals ro'} aria-label={t('탐색 목표')}>
            {보일것.map((g) =>
              g.state !== 'READY' ? (
                <확인줄 key={g.id} g={g} 쓰나={쓰나} 잠금={잠금} 수정중={수정 !== null} on일={on일} on수정={수정열기(g)} />
              ) : (
                <li key={g.id}>
                  {쓰나 ? (
                    <label className="xt-goal">
                      <input
                        type="checkbox"
                        checked={자리.고른.includes(g.id)}
                        onChange={(e) => {
                          const 고름 = e.target.checked;
                          set자리((앞) => ({ ...앞, 고른: 고름 ? [...앞.고른, g.id] : 앞.고른.filter((id) => id !== g.id) }));
                        }}
                      />
                      <목표글 g={g} 작은글={t('볼 것 · {글}', { 글: g.watch })} />
                    </label>
                  ) : (
                    <div className="xt-goal">
                      <목표글 g={g} 작은글={t('볼 것 · {글}', { 글: g.watch })} />
                    </div>
                  )}
                  {/* 줄이 통째로 label 이라 그 안에 두면 버튼을 눌러도 선택이 변경된다. 밖에 둔다 */}
                  {쓰나 && g.source === 'PERSON' ? (
                    <div className="xt-check-acts xt-own">
                      <수정삭제 g={g} 잠금={잠금} 수정중={수정 !== null} on일={on일} on수정={수정열기(g)} />
                    </div>
                  ) : null}
                </li>
              ),
            )}
          </ul>
        )}
        {보일것.length < goals.length ? (
          <div className="list-end">
            <button type="button" className="linklike" onClick={() => set폄(true)}>
              {t('{전체}개 중 {수}개 · 더 보기', { 전체: goals.length, 수: 보일것.length })}
            </button>
          </div>
        ) : null}
        {후보있나 || 제안중 ? null : <빈화면 제목={t('목표 후보가 없습니다')} 행동={쓰나 ? 제안버튼(t('후보 제안')) : undefined} />}
      </div>
    </section>
  );
}
