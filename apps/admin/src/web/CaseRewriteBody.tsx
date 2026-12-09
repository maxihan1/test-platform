// 기획서대로 다시 쓰기 확인 창의 본문 조각 — 나눈 요청 목록 · 제외 줄 · 한 건 창의 두 칸 (도메인/작성-케이스 "★ 기획서대로 다시 쓰기")
// 창 자체(불러오기 · 보내기)는 CaseRewrite.tsx 가 맡는다

import type { 나눈결과, 다시쓸케이스 } from '../authoring/rewrite.js';

import { use말 } from './i18n.js';

type 요청들 = 나눈결과['requests'];

/** 안내 줄 묶음 — 프로시저 안내(`프로시저`) 아래에 제외 이유마다 한 줄. 0건이면 줄을 안 그린다 */
export function 제외줄들({ 제외, 프로시저 = false }: { 제외: 나눈결과['excluded']; 프로시저?: boolean }) {
  const t = use말();
  const 열린번호 = [...new Set(제외.open.map((x) => x.requestId))].join(' · ');
  return (
    <div className="rw-ex hint">
      {!프로시저 ? null : <p>{t('테스트 프로시저는 나누지 않고 한 요청에 담습니다')}</p>}
      {제외.changed.length === 0 ? null : <p>{t('기획서가 변경되어 반영을 기다리는 {수}건은 제외했습니다([테스트 업데이트]에서 반영합니다)', { 수: 제외.changed.length })}</p>}
      {제외.noReq.length === 0 ? null : <p>{t('연결된 요구사항이 없는 {수}건은 제외했습니다', { 수: 제외.noReq.length })}</p>}
      {제외.unconfirmed.length === 0 ? null : (
        <p>{t('확인 필요 요구사항에 연결된 {수}건은 제외했습니다(미확정 케이스는 화면 값 기준이라 다시 쓰지 않습니다)', { 수: 제외.unconfirmed.length })}</p>
      )}
      {제외.inactive.length === 0 ? null : <p>{t('비활성 {수}건은 제외했습니다', { 수: 제외.inactive.length })}</p>}
      {제외.open.length === 0 ? null : (
        <p>{t('다른 작성 요청이 수정 중인 {수}건은 제외했습니다 (작성 요청 {번호들}번)', { 수: 제외.open.length, 번호들: 열린번호 })}</p>
      )}
    </div>
  );
}

/** 건수 줄(굵게) — 요청이 하나면 나눈다는 말을 빼고, 여럿이면 건수와 차례로 실행된다는 말을 붙인다 */
export function 나눔줄({ 요청 }: { 요청: 요청들 }) {
  const t = use말();
  const 수 = 요청.reduce((n, r) => n + r.cases.length, 0);
  if (수 === 0) return <p>{t('다시 쓸 수 있는 케이스가 없습니다')}</p>;
  return (
    <>
      <p>
        <strong>
          {요청.length === 1
            ? t('{수}건을 작성 요청 1건으로 보냅니다', { 수 })
            : t('{수}건을 작성 요청 {n}건으로 나눠 보냅니다 ({건수들}). 요청은 차례로 실행됩니다', { 수, n: 요청.length, 건수들: 요청.map((r) => r.cases.length).join(' · ') })}
        </strong>
      </p>
    </>
  );
}

/** 따를 요구사항 한 줄 — 번호 · (한 건 창이면 축 칩) · 문장 */
function 요구줄({ r, 축 }: { r: 다시쓸케이스['reqs'][number]; 축: boolean }) {
  const t = use말();
  return (
    <>
      <span className="mono">{r.reqId}</span> {축 ? <span className="axis-tag">{t(r.axis)}</span> : null} {r.text}
    </>
  );
}

/** 요청마다 머리 아래 프로시저 머리 · 케이스 · 요구사항. 같은 프로시저의 케이스는 이어져 있어 프로시저가 바뀔 때만 머리를 낸다 */
export function 요청목록({ 요청 }: { 요청: 요청들 }) {
  const t = use말();
  return (
    <>
      {요청.map((한건, i) => (
        <section key={한건.cases[0]?.tcId ?? i} className="rw-request">
          <h4>{t('작성 요청 {번호} · {건수}건', { 번호: i + 1, 건수: 한건.cases.length })}</h4>
          {한건.cases.map((c, j) => (
            <div key={c.tcId} className="rw-case">
              {c.procId === null || 한건.cases[j - 1]?.procId === c.procId ? null : (
                <div className="rw-proc">
                  <span className="mono">{c.procId}</span> {c.procName}
                </div>
              )}
              <div>
                <span className="mono">{c.tcId}</span> {c.name}
              </div>
              {c.reqs.map((r) => (
                <div key={`${r.reqId}:${r.axis}`} className="rw-req">
                  <요구줄 r={r} 축={false} />
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

/** 한 건 창 — 지금 기대 결과와 따를 요구사항을 나란히, 프로시저 케이스면 다시 실행한다는 말을 덧붙인다 */
export function 두칸({ 기대, 케이스 }: { 기대: readonly string[]; 케이스: 다시쓸케이스 }) {
  const t = use말();
  return (
    <>
      <div className="rw-two">
        <div className="rw-box">
          <div className="rw-box-title">{t('지금 기대 결과')}</div>
          <ul>
            {기대.map((줄) => (
              <li key={줄}>{줄}</li>
            ))}
          </ul>
        </div>
        <div className="rw-box">
          <div className="rw-box-title">{t('따를 요구사항')}</div>
          <ul>
            {케이스.reqs.map((r) => (
              <li key={`${r.reqId}:${r.axis}`}>
                <요구줄 r={r} 축 />
              </li>
            ))}
          </ul>
        </div>
      </div>
      {케이스.procId === null ? null : <p className="hint">{t('테스트 프로시저 {번호}의 케이스입니다. 프로시저를 다시 실행한 뒤 PR 을 등록합니다', { 번호: 케이스.procId })}</p>}
    </>
  );
}
