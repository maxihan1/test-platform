// 케이스를 기획서대로 다시 쓰는 요청 — 목록 선택 바의 여러 건 · 상세 [세부 사항] 카드의 한 건 (도메인/작성-케이스 "★ 기획서대로 다시 쓰기")
// 열자마자 미리 보기(dryRun)로 나눈 결과를 받아 보이고, 확인하면 같은 케이스로 실제 요청을 보낸다. 나누기 · 제외는 서버가 정한다

import { useEffect, useRef, useState } from 'react';

import type { 나눈결과 } from '../authoring/rewrite.js';

import { api, ApiError, type CaseRow } from './api.js';
import { 나눔줄, 두칸, 요청목록, 제외줄들 } from './CaseRewriteBody.js';
import { 요청오류문장 } from './errorText.js';
import { use말, use언어 } from './i18n.js';
import { Modal } from './Modal.js';
import { message } from './ui.js';

interface 읽음 {
  tcIds: string[];
  잘렸나: boolean;
  결과: 나눈결과;
}

/** 서버 BAD_REWRITE 는 짚은 케이스 번호를 붙여 사람 말로. 그 밖의 오류는 공용 문장 */
function 오류문장(err: unknown, 언어: ReturnType<typeof use언어>): string {
  return err instanceof ApiError && err.code === 'BAD_REWRITE' ? 요청오류문장('BAD_REWRITE', 언어, err.message) : message(err, 언어);
}

/**
 * 창 하나. `모으기` 가 보낼 tcId 를 모아 주면(모두 선택이면 목록 조건의 모든 쪽) 미리 보기를 받아 그린다.
 * 한 건이면(`row`) 지금 기대 결과와 따를 요구사항을 나란히 보인다.
 * `다되면` — 요청이 선 창을 닫았다. 목록이 고른 것을 비운다. 창이 떠 있는 동안 비우면 창을 연 버튼이 사라져 포커스가 돌아갈 자리가 없다
 */
function 다시쓰기창({
  service,
  건수,
  row,
  모으기,
  onClose,
  다되면,
}: {
  service: string;
  건수: number;
  row?: CaseRow;
  모으기: () => Promise<{ tcIds: string[]; 잘렸나: boolean }>;
  onClose: () => void;
  다되면: () => void;
}) {
  const t = use말();
  const 언어 = use언어();
  const [읽음, set읽음] = useState<읽음 | null>(null);
  const [오류, set오류] = useState<string | null>(null);
  const [보내는중, set보내는중] = useState(false);
  const [번호들, set번호들] = useState<number[]>([]);
  const 보냄 = 번호들.length > 0;
  // Esc 는 창이 전에 받은 닫기를 부를 수 있다 — 지금 값으로 가른다
  const 지금 = useRef({ 보내는중, 보냄 });
  지금.current = { 보내는중, 보냄 };

  useEffect(() => {
    let 살아있나 = true;
    void (async () => {
      try {
        const { tcIds, 잘렸나 } = await 모으기();
        const 결과 = await api.authoringRewrite(service, tcIds, true);
        if (살아있나) set읽음({ tcIds, 잘렸나, 결과 });
      } catch (err: unknown) {
        if (살아있나) set오류(오류문장(err, 언어));
      }
    })();
    return () => {
      살아있나 = false;
    };
    // 창을 열 때 한 번만 받는다. 그 뒤로 모으기가 새로 만들어져도 다시 받지 않는다
  }, []);

  // 보내는 동안은 닫지 않는다 — 닫으면 실패 이유도 만든 요청 번호도 볼 자리가 없이 고른 것만 비워진다
  function 닫는다() {
    if (지금.current.보내는중) return;
    onClose();
    if (지금.current.보냄) 다되면();
  }

  async function 보낸다() {
    if (읽음 === null) return;
    set보내는중(true);
    set오류(null);
    try {
      // 서버가 보내는 순간 다시 나눈다 — 그사이 열린 요청이 생겼으면 미리 보기와 다를 수 있어 받은 번호를 그대로 보인다
      const 보낸 = await api.authoringRewrite(service, 읽음.tcIds, false);
      const 번호 = 보낸.requests.flatMap((r) => (r.id === null ? [] : [r.id]));
      if (번호.length === 0) set오류(t('그사이 보낼 케이스가 모두 제외됐습니다. 목록을 새로고침한 뒤 다시 선택합니다'));
      else set번호들(번호);
    } catch (err: unknown) {
      set오류(오류문장(err, 언어));
    }
    set보내는중(false);
  }

  const 요청 = 읽음?.결과.requests ?? [];
  const 보낼수 = 요청.reduce((n, r) => n + r.cases.length, 0);
  const 첫케이스 = 요청[0]?.cases[0];
  const 제목 = row === undefined ? t('선택한 {건수}건 기획서대로 다시 쓰기', { 건수: 읽음?.tcIds.length ?? 건수 }) : t('{번호} 기획서대로 다시 쓰기', { 번호: row.tcId });

  return (
    <Modal
      제목={제목}
      onClose={닫는다}
      버튼={
        보냄 ? (
          // 누른 보내기 버튼이 사라진다 — 닫기로 포커스를 받는다. key 로 새로 그려야 autoFocus 가 걸린다
          <button key="close" className="btn" type="button" autoFocus onClick={닫는다}>
            {t('닫기')}
          </button>
        ) : (
          <>
            <button className="btn ghost" type="button" onClick={닫는다}>
              {t('닫기')}
            </button>
            {/* 한 건이 제외되면 보낼 것이 없다 — 보내기 버튼 대신 제외 이유가 선다 */}
            {row !== undefined && 읽음 !== null && 보낼수 === 0 ? null : (
              <button className="btn" type="button" disabled={보내는중 || 읽음 === null || 보낼수 === 0} onClick={() => void 보낸다()}>
                {보내는중 ? t('보내는 중') : t('다시 쓰기 요청 보내기')}
              </button>
            )}
          </>
        )
      }
    >
      {/* 창을 넓히는 표시. display: contents 라 본문 배치는 그대로다 (caseRewrite.css) */}
      <div className="rw-body">
        {!보냄 ? null : (
          <p role="status">
            {t('요청을 보냈습니다.')}{' '}
            {번호들.map((번호, i) => (
              <span key={번호}>
                {i > 0 ? ' · ' : null}
                <a href={`#/authoring/${String(번호)}`}>{t('작성 요청 {번호}번', { 번호 })}</a>
              </span>
            ))}{' '}
            {t('반영은 테스트 작성 화면에서 합니다.')}
          </p>
        )}
        <p className="hint">{t('AI 가 연결된 요구사항 문장에 있는 것만 기대 결과로 다시 쓰고, 디바이스에서 실행한 뒤 PR 을 등록합니다. 반영은 테스트 작성 화면에서 합니다')}</p>
        {읽음 === null && 오류 === null ? <p className="hint">{t('불러오는 중')}</p> : null}
        {읽음 === null ? null : (
          <>
            {읽음.잘렸나 ? <p className="hint">{t('목록이 너무 길어 앞 {수}건까지만 담았습니다. 검색으로 좁혀서 다시 요청하세요', { 수: 읽음.tcIds.length })}</p> : null}
            {row === undefined ? (
              <>
                <나눔줄 요청={요청} />
                <제외줄들 제외={읽음.결과.excluded} 프로시저={요청.some((r) => r.cases.some((c) => c.procId !== null))} />
                <요청목록 요청={요청} />
              </>
            ) : 첫케이스 === undefined ? (
              <제외줄들 제외={읽음.결과.excluded} />
            ) : (
              <두칸 기대={row.verifyStatements ?? []} 케이스={첫케이스} />
            )}
          </>
        )}
        {오류 === null ? null : <p className="error-text">{오류}</p>}
      </div>
    </Modal>
  );
}

/**
 * 목록 선택 바의 버튼 — 낱개로 고른 것이면 그 tcId 들로, 모두 선택이면 목록 조건의 모든 쪽을 모아 만든 tcId 로 연다.
 * 권한은 부르는 쪽이 본다(작성 요청). 비활성도 같이 보낸다 — 제외는 서버가 정해 창이 이유를 건수로 말한다
 */
export function 고른것다시쓰기({
  service,
  고른,
  모두,
  건수,
  쪽모으기,
  다되면,
}: {
  service: string;
  고른: ReadonlyMap<string, CaseRow>;
  모두: boolean;
  /** 창 제목이 미리 보기를 받기 전에 말할 건수 */
  건수: number;
  쪽모으기: () => Promise<{ 모은: CaseRow[]; 잘렸나: boolean }>;
  다되면: () => void;
}) {
  const t = use말();
  const [열린, set열린] = useState(false);
  return (
    <>
      <button type="button" className="btn ghost" onClick={() => set열린(true)}>
        {t('기획서대로 다시 쓰기')}
      </button>
      {!열린 ? null : (
        <다시쓰기창
          service={service}
          건수={건수}
          모으기={async () => {
            if (!모두) return { tcIds: [...고른.keys()], 잘렸나: false };
            const { 모은, 잘렸나 } = await 쪽모으기();
            return { tcIds: 모은.map((r) => r.tcId), 잘렸나 };
          }}
          onClose={() => set열린(false)}
          다되면={다되면}
        />
      )}
    </>
  );
}

/** 상세 [세부 사항] 카드의 버튼 — 이 케이스 하나로 연다. 활성 케이스만(비활성은 서버가 제외한다) */
export function 케이스다시쓰기({ row, service }: { row: CaseRow; service: string }) {
  const t = use말();
  const [열린, set열린] = useState(false);
  if (!row.isActive) return null;
  return (
    <div className="dm-card-body">
      <div className="dm-card-foot">
        <button type="button" className="btn ghost" onClick={() => set열린(true)}>
          {t('기획서대로 다시 쓰기')}
        </button>
      </div>
      {!열린 ? null : <다시쓰기창 service={service} 건수={1} row={row} 모으기={() => Promise.resolve({ tcIds: [row.tcId], 잘렸나: false })} onClose={() => set열린(false)} 다되면={() => {}} />}
    </div>
  );
}
