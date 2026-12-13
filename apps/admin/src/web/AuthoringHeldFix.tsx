// [테스트 작성] 머리의 [남은 Fail 수정 N건] 버튼과 확인 창 — 남은 Fail 로 반영한 케이스를 테스트 작성 안에서 다시 수정한다 (도메인/작성-케이스 "남은 Fail 수정")

import { useState } from 'react';

import { api } from './api.js';
import { 확인창 } from './ConfirmBox.js';
import { use말, use언어 } from './i18n.js';
import { message, useAsync } from './ui.js';

/** 목록신호 — 작성 목록의 줄 상태가 바뀌면 대상과 열린 작성을 다시 읽는다(반영 · 삭제가 둘 다 바꾼다) */
export function AuthoringHeldFix({ service, 목록신호, on세웠다 }: { service: string; 목록신호: string; on세웠다: (id: number) => void }) {
  const t = use말();
  const 언어 = use언어();
  const 대상 = useAsync(() => api.getHeldFail(service), [service, 목록신호]);
  const [묻나, set묻나] = useState(false);
  const [보내는중, set보내는중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  // 못 읽었으면 버튼을 안 그린다 — 목록 화면의 다른 일을 막지 않는다
  if (대상.data === null) return null;
  const 수 = 대상.data.cases.length;
  const 막힘 = 대상.data.open ? t('반영하지 않은 테스트 작성 요청이 있습니다') : 수 === 0 ? t('남은 Fail 케이스가 없습니다') : null;

  function 시작() {
    if (보내는중) return;
    set보내는중(true);
    set오류(null);
    void api
      .startHeldFail(service)
      .then((r) => {
        set묻나(false);
        대상.reload();
        on세웠다(r.id);
      })
      .catch((err: unknown) => set오류(message(err, 언어)))
      .finally(() => set보내는중(false));
  }

  return (
    <>
      <button className="btn ghost" type="button" aria-haspopup="dialog" disabled={막힘 !== null} title={막힘 ?? undefined} onClick={() => set묻나(true)}>
        {t('남은 Fail 수정 {수}건', { 수 })}
      </button>
      {!묻나 ? null : (
        <확인창
          제목={t('남은 Fail 케이스 {수}건을 다시 수정합니다', { 수 })}
          확인={t('수정 시작')}
          onClose={() => {
            set묻나(false);
            set오류(null);
          }}
          on확인={시작}
        >
          <p>{t('케이스마다 그대로 한 번 실행하고, Fail 이면 3차까지 수정합니다. 조건을 지킨 수정은 자동으로 반영하고, 나머지는 목록에서 반영을 선택합니다')}</p>
          <ul>
            {대상.data.cases.map((c) => (
              <li key={c.tcId}>
                <span className="mono">{c.tcId}</span> {c.name}
              </li>
            ))}
          </ul>
          {대상.data.rest === 0 ? null : <p className="hint">{t('대상 서버가 다른 케이스 {수}건은 이 작성을 반영한 뒤에 다시 수정합니다', { 수: 대상.data.rest })}</p>}
          {오류 === null ? null : <p className="error-text">{오류}</p>}
        </확인창>
      )}
    </>
  );
}
