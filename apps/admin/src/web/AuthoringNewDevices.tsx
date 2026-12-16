// 새 작성의 디바이스 선택 — 작성에 쓸 Device VISION 디바이스를 여러 대 고른다. 고르는 창은 호환성의 것을 그대로 띄운다
// (도메인/작성 §3.6 "★ 멀티 디바이스" "디바이스 고르기" · 2026-12-01 사용자 결정 5)

import { useState } from 'react';

import { compatApi, type CompatDevice } from './compatApi.js';
import { 단계머리 } from './AuthoringNewSteps.js';
import { CompatDevicePick } from './CompatDevicePick.js';
import { 같은모델있나 } from './compatView.js';
import { use말 } from './i18n.js';
import { useAsync } from './ui.js';

/** 고른 디바이스 — 보내는 값은 serial, 확인 단계에 보일 이름을 같이 든다 */
export interface 고른디바이스 {
  serial: string;
  이름: string;
}

const 이름 = (d: CompatDevice) => d.marketName ?? d.model;

/** 서버 authoring/devices.ts 의 상한과 같은 값 — 넘기면 서버가 BAD_DEVICES 로 거절해 단계에서 먼저 막는다 */
export const 디바이스상한 = 20;

/** 고른 수에 따라 무엇이 달라지는지 한 줄 — 안 고르면 지금처럼 빈 디바이스 한 대다 */
export function 디바이스안내(수: number): string {
  if (수 === 0) return '선택하지 않으면 비어 있는 디바이스 한 대로 작성합니다';
  if (수 === 1) return '한 대만 선택하면 나눠 실행하지 않고, 마지막 회차도 같은 디바이스에서 실행합니다';
  return '{수}대에 케이스를 나눠 실행하고, 마지막 회차는 디바이스를 변경해 실행합니다';
}

type 칸값 = { 고른: 고른디바이스[]; on고름: (고른: 고른디바이스[]) => void; disabled: boolean };

/** 마법사의 디바이스 단계 — 2026-12-01 사용자가 시안 A(따로 한 단계)를 골랐다. 확인 단계 아래에 두면 지나치고 시작하기 쉽다 */
export function 디바이스단계(p: 칸값) {
  const t = use말();
  return (
    <>
      <단계머리 제목={t('디바이스 선택')} 설명={t('선택한 디바이스에 케이스를 나눠 실행해 작성 시간을 줄입니다')} />
      <디바이스칸 {...p} />
    </>
  );
}

function 디바이스칸({ 고른: 고른줄, on고름, disabled }: 칸값) {
  const t = use말();
  const 팜 = useAsync(() => compatApi.devices(), []);
  const [창, set창] = useState(false);
  const 목록 = 팜.data?.devices ?? null;
  const 고른 = 고른줄.map((d) => d.serial);
  const 고른것 = (목록 ?? []).filter((d) => 고른.includes(d.serial));
  return (
    <div className="wiz-new-dev">
      <div className="wiz-new-dev-head">
        <strong>{t('작성에 쓸 디바이스')}</strong>
        <button type="button" className="btn ghost small" disabled={disabled || 목록 === null} onClick={() => set창(true)}>
          {t('디바이스 선택')}
        </button>
      </div>
      {팜.error === null ? null : <span className="error-text">{t('Device VISION 디바이스 목록을 불러오지 못했습니다')}</span>}
      {고른.length === 0 ? null : (
        <ul className="wiz-new-dev-list">
          {고른.map((s, i) => {
            const d = 고른것.find((x) => x.serial === s);
            return (
              <li key={s}>
                {/* 맨 처음 선택한 디바이스가 작성 내내 주 디바이스다 — 나머지는 나눠 실행 · 다시 보기에만 쓴다 (작성 §3.6 "주 디바이스와 서브 디바이스") */}
                {i === 0 && 고른.length > 1 ? <span className="wiz-new-dev-main">{t('주§디바이스')}</span> : null}
                <b>{d === undefined ? (고른줄.find((x) => x.serial === s)?.이름 ?? s) : 이름(d)}</b>
                <span className="mono">{d === undefined ? s : `${d.model} · Android ${d.os}`}</span>
              </li>
            );
          })}
        </ul>
      )}
      <small className="wiz-new-hint">{t(디바이스안내(고른.length), { 수: 고른.length })}</small>
      {같은모델있나(고른것) ? <small className="wiz-new-hint">{t('같은 모델이면 화면 차이를 확인할 수 없습니다')}</small> : null}
      {창 && 목록 !== null ? (
        <CompatDevicePick
          작성
          지금
          목록={목록}
          처음고른={고른}
          빠진={[]}
          처음모델별={false}
          닫기={() => set창(false)}
          완료={(새것) => {
            on고름(새것.flatMap((s) => { const d = 목록.find((x) => x.serial === s); return d === undefined ? [] : [{ serial: s, 이름: 이름(d) }]; }));
            set창(false);
          }}
        />
      ) : null}
    </div>
  );
}
