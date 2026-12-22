// 결정 목록 [결함 판정] 탭의 기획서와 다름 카드. 같은 질문은 한 장으로 묶고 기대 결과 · 화면 값 · Fail 순간 화면 글 · 사진을 같이 보인다 (작성-결정.md "기획서와 다름 카드")
// 묶어서 선택해도 서버로 가는 선택은 케이스마다 한 줄이다. PRD 수정은 요구사항 확인의 [수정]과 같은 손이라 칸을 열어 적고 [저장]해야 선택한 것이 된다

import { useState } from 'react';

import { 문장칸, 저장한문장, type 편집표, type 편집하기 } from './AuthoringDecideCheck.js';
import { 막힘줄, type 고름하기 } from './AuthoringDecideItems.js';
import type { 결정항목 } from './decideApi.js';
import { 기대화면, type 고른값, type 고른표 } from './decideView.js';
import { use말 } from './i18n.js';

type 다름항목 = Extract<결정항목, { kind: 'DIFF' }>;

/** 사진은 그 요청 폴더에 없으면 서버가 같은 애플리케이션 앞 요청에서 찾은 번호(shot)로 준다 */
const 사진주소 = (x: 다름항목) => `/api/authoring/requests/${String(x.shot)}/screenshots/diff-${encodeURIComponent(x.tcId)}.png`;

/** 케이스 한 건. 묶음이면 [따로 답하기]가 붙고, PRD 수정 칸은 그 케이스가 커버하는 요구사항 문장으로 열린다. [저장]은 카드가 받아 같은 요구사항을 커버하는 케이스 모두에 보낸다 */
function 다름한건({
  x,
  묶음,
  고른,
  편집,
  on편집,
  on따로,
  on저장요구,
}: {
  x: 다름항목;
  묶음: boolean;
  고른: 고른값 | undefined;
  편집: 편집표;
  on편집: 편집하기;
  on따로: (key: string) => void;
  on저장요구: (reqId: string, text: string) => void;
}) {
  const t = use말();
  const [차례, set차례] = useState(고른?.option ?? 0);
  const 요구 = x.reqs[차례] ?? x.reqs[0]!;
  const 적던 = 편집.get(x.key);
  const 저장함 = 고른?.pick === 'EDIT' ? (고른.text ?? '') : null;
  const 나눔 = 기대화면(x.statement);
  return (
    <div className="decide-diff">
      <div className="decide-box">
        <span className="hint">{t('테스트')}</span>
        <span>
          <span className="prd-id">{x.tcId}</span> {x.name === '' ? null : `${x.name} `}· {t('작성 #{번호}', { 번호: x.requestId })}
          {x.prUrl === null ? null : (
            <>
              {' · '}
              <a href={x.prUrl} target="_blank" rel="noreferrer">
                {t('테스트 검토하기')}
              </a>
            </>
          )}
          {!묶음 ? null : (
            <button className="btn ghost small decide-apart" type="button" onClick={() => on따로(x.key)}>
              {t('따로 답하기')}
            </button>
          )}
        </span>
        <span className="hint">{t('기획서')}</span>
        <span>
          {x.reqs.map((r) => (
            <span key={r.reqId} className="decide-req">
              <span className="prd-id">{r.reqId}</span> {r.text}
            </span>
          ))}
        </span>
        <span className="hint">{t('확인')}</span>
        <span>{나눔?.문장 ?? x.statement}</span>
        {나눔 === null ? null : (
          <>
            <span className="hint">{t('기대 결과')}</span>
            <span>{나눔.기대 ?? t('값 없음')}</span>
            <span className="hint">{t('화면 값')}</span>
            <span>{나눔.화면 ?? t('화면에서 값을 읽지 못했습니다')}</span>
          </>
        )}
        {x.screen === null ? null : (
          <>
            <span className="hint">{t('화면 글')}</span>
            <details className="decide-seen">
              <summary>{t('Fail 순간 화면에 있던 글 보기')}</summary>
              <span>{x.screen}</span>
            </details>
          </>
        )}
        {x.shot === null ? null : (
          <>
            <span className="hint">{t('사진')}</span>
            <span className="decide-shot">
              <a href={사진주소(x)} target="_blank" rel="noreferrer" title={t('원본 크기로 보기')}>
                <img src={사진주소(x)} alt={t('{번호} Fail 순간 화면', { 번호: x.tcId })} loading="lazy" />
              </a>
              {x.shot === x.requestId ? null : <small className="hint">{t('작성 #{번호}에서 찍은 사진입니다', { 번호: x.shot })}</small>}
            </span>
          </>
        )}
      </div>
      {적던 === undefined ? null : (
        <>
          {x.reqs.length < 2 ? null : (
            <span className="chip-group" role="group" aria-label={t('수정할 요구사항')}>
              {x.reqs.map((r, i) => (
                <button
                  key={r.reqId}
                  className="chip"
                  type="button"
                  aria-pressed={i === 차례}
                  onClick={() => {
                    set차례(i);
                    on편집(x.key, r.text);
                  }}
                >
                  {r.reqId}
                </button>
              ))}
            </span>
          )}
          <문장칸
            이름={묶음 ? `${x.tcId} ${t('수정할 요구사항')}` : t('수정할 요구사항')}
            기존={요구.text}
            글={적던}
            on글={(글) => on편집(x.key, 글)}
            on취소={() => on편집(x.key, null)}
            on저장={() => on저장요구(요구.reqId, 적던)}
          />
        </>
      )}
      {/* 같은 요구사항을 앞 케이스가 저장해 받은 답이면 차례가 0 이 아닐 수 있다 */}
      {적던 !== undefined || 저장함 === null ? null : (
        <저장한문장
          글={저장함}
          on다시={() => {
            set차례(고른?.option ?? 0);
            on편집(x.key, 저장함);
          }}
        />
      )}
    </div>
  );
}

/**
 * 카드 한 장(케이스 하나 또는 같은 질문 묶음). 답은 카드 안 모든 케이스에 간다.
 * 작성이 진행 중이면 최종 확인에서 Pass 해 사라질 수 있다고 적고, 같은 요구사항을 [요구사항 확인] 탭에서도 물으면 그렇게 적는다(D15 의 반대 방향)
 */
export function 다름카드({
  들,
  고른표,
  on고름,
  편집,
  on편집,
  on따로,
  확인요구,
}: {
  들: 다름항목[];
  고른표: 고른표;
  on고름: 고름하기;
  편집: 편집표;
  on편집: 편집하기;
  on따로: (key: string) => void;
  확인요구: ReadonlySet<string>;
}) {
  const t = use말();
  const 첫 = 들[0]!;
  const 묶음 = 들.length > 1;
  const 모두 = (pick: 'BUG' | 'TEST') => 들.every((x) => 고른표.get(x.key)?.pick === pick);
  const 답하기 = (pick: 'BUG' | 'TEST') => {
    const 켬 = !모두(pick);
    for (const x of 들) {
      on편집(x.key, null);
      on고름(x.key, 켬 ? { pick } : null);
    }
  };
  // 칸을 열기만 해서는 선택한 것이 그대로다. [저장]해야 PRD 수정이 된다. 같은 요구사항 칸은 처음 케이스에만 연다
  const 수정중 = 들.some((x) => 편집.has(x.key) || 고른표.get(x.key)?.pick === 'EDIT');
  const PRD수정 = () => {
    const 연요구 = new Set<string>();
    for (const x of 들) {
      if (수정중) {
        on편집(x.key, null);
        if (고른표.get(x.key)?.pick === 'EDIT') on고름(x.key, null);
      } else if (!연요구.has(x.reqs[0]!.reqId)) {
        연요구.add(x.reqs[0]!.reqId);
        on편집(x.key, x.reqs[0]!.text);
      }
    }
  };
  // 서버는 같은 요구사항 · 같은 문장이면 기획서를 한 번만 수정하고 판정은 케이스마다 남긴다 (작성-통로-결정 DIFF EDIT)
  const 저장 = (reqId: string, text: string) => {
    for (const y of 들) {
      const 차례 = y.reqs.findIndex((r) => r.reqId === reqId);
      if (차례 < 0) continue;
      on편집(y.key, null);
      on고름(y.key, { pick: 'EDIT', text, option: 차례 });
    }
  };
  const 단추 = (pick: 'BUG' | 'EDIT' | 'TEST', 이름: string, 눌림: boolean, on누름: () => void) =>
    !첫.picks.includes(pick) ? null : (
      <button className="chip" type="button" aria-pressed={눌림} onClick={on누름}>
        {이름}
      </button>
    );
  return (
    <div className="decide-item">
      <span className="decide-q">{t('작성 결과가 기획서와 다릅니다. 어떻게 처리할까요?')}</span>
      {!묶음 ? null : <span className="hint">{t('같은 질문 {수}건을 묶었습니다. 선택한 답은 {수}건 모두에 적용됩니다', { 수: 들.length })}</span>}
      {!첫.running ? null : <span className="hint">{t('작성 #{번호} 진행 중입니다. 최종 확인에서 Pass 하면 이 카드는 사라집니다', { 번호: 첫.requestId })}</span>}
      {!들.some((x) => x.reqs.some((r) => 확인요구.has(r.reqId))) ? null : <span className="hint">{t('같은 요구사항을 [요구사항 확인] 탭에서도 묻습니다')}</span>}
      {들.map((x) => (
        <다름한건 key={x.key} x={x} 묶음={묶음} 고른={고른표.get(x.key)} 편집={편집} on편집={on편집} on따로={on따로} on저장요구={저장} />
      ))}
      {첫.picks.length === 0 ? null : (
        <span className="chip-group decide-choices" role="group">
          {단추('BUG', t('이슈 등록'), 모두('BUG'), () => 답하기('BUG'))}
          {단추('EDIT', t('PRD 수정'), 수정중, PRD수정)}
          {단추('TEST', t('테스트 수정'), 모두('TEST'), () => 답하기('TEST'))}
        </span>
      )}
      {첫.picks.length > 0 && 첫.blockedBy !== 'NO_RUN_WRITE' ? null : <막힘줄 이유={첫.blockedBy} open={[]} />}
    </div>
  );
}

/** 적용 전 예고 아래 복원 방법. 이 탭에서 기획서와 다름 카드에 선택한 답만 적고, 판정 기록은 어느 답이든 복원할 수 없다 (작성-결정 "기획서와 다름 카드") */
export function 다름복원({ 답들 }: { 답들: ReadonlySet<string> }) {
  const t = use말();
  if (답들.size === 0) return null;
  return (
    <ul className="decide-list hint">
      {답들.has('BUG') ? <li>{t('등록한 이슈는 Issue Bunker 에서 닫습니다')}</li> : null}
      {답들.has('EDIT') ? <li>{t('PRD 수정은 PRD 관리 › 버전 기록에서 이전 버전으로 복원합니다')}</li> : null}
      {답들.has('TEST') ? <li>{t('테스트 수정은 [남은 Fail 수정]을 누르기 전에는 케이스를 변경하지 않습니다')}</li> : null}
      <li>{t('기획서와 다름 판정 기록은 적용한 뒤 복원할 수 없습니다')}</li>
    </ul>
  );
}
