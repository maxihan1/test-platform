// 새 작성 첫 방법 단계의 게임 작성 종류 — 게임 기능 · fun QA (도메인/게임 §3.10 결정 42)

import { use말 } from './i18n.js';

/** 게임의 작성 종류 — 게임 기능(기본) · fun QA. fun QA 는 끝난 게임 기능 작성이 있어야 켜진다 (도메인/게임 결정 42) */
export interface 작성종류선택 {
  funQa: boolean;
  on고름: (funQa: boolean) => void;
  /** GET /api/authoring/funqa 의 canStart. 읽는 중이거나 못 읽으면 false */
  가능: boolean;
}

export function 종류칸({ 종류 }: { 종류: 작성종류선택 }) {
  const t = use말();
  return (
    <div className="wiz-new-cards" role="group" aria-label={t('작성 종류')}>
      <button type="button" className="wiz-new-card" aria-pressed={!종류.funQa} aria-label={t('게임 기능')} onClick={() => 종류.on고름(false)}>
        <strong>{t('게임 기능')}</strong>
        <small>{t('기획서나 화면을 기준으로 케이스를 작성합니다')}</small>
      </button>
      <button type="button" className="wiz-new-card" aria-pressed={종류.funQa} aria-label="fun QA" disabled={!종류.가능} onClick={() => 종류.on고름(true)}>
        <strong>fun QA</strong>
        <small>{종류.가능 ? t('지도 데이터로 맵 · 인원마다 시뮬레이션해 fun QA 리포트를 작성합니다') : t('게임 기능 작성이 완료되어야 선택할 수 있습니다')}</small>
      </button>
    </div>
  );
}
