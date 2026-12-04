// 실행 창의 디바이스 선택 — Device VISION 디바이스를 이름으로 골라 나눠 실행하게 한다. 몇 대까지 나눌 수 있는지는 서버에 묻는다 (도메인/실행 §3.2 "멀티 디바이스 실행" · §8.2)

import { useState } from 'react';

import { api, type 대수범위 } from './api.js';
import { compatApi, type CompatDevice } from './compatApi.js';
import { CompatDevicePick } from './CompatDevicePick.js';
import { 예약막힘, 예약시각글 } from './compatView.js';
import { use말, use언어 } from './i18n.js';
import { 날요일글 } from './schedReserve.js';
import { useAsync } from './ui.js';

// 서버가 받는 상한이다(execution/multiDevice.ts 최대대수) — 넘기면 서버가 이유 없이 RANGE 로 거절한다
const 최대대수 = 20;

export interface 디바이스선택 {
  /** Android 앱 · 모바일 게임 항목이 없으면 거짓 — 칸을 그리지 않고 요청에도 안 싣는다 */
  보임: boolean;
  범위: 대수범위 | null;
  env: string;
  목록: CompatDevice[] | null;
  목록오류: boolean;
  고른: string[];
  바꾸기: (고른: string[]) => void;
  /** 이대로는 걸 수 없는 이유. 멀티 디바이스 케이스가 있는데 1대만 골랐거나 상한보다 많이 골랐거나 고른 디바이스에 지금 다른 예약이 있다 */
  막힘: string | null;
  /** 고른 디바이스 가운데 지금 다른 예약이 있는 것. 다시 실행 창이 미리 고른 디바이스가 그 사이 예약됐을 수 있다. 정기 실행 마법사는 안 쓴다 (DRS-F2-06) */
  예약막힌?: CompatDevice[];
}

/**
 * 범위(묶음 수 · 멀티 디바이스 케이스)는 대상 서버의 계정 수로 묶음을 세서 대상 서버를 고른 뒤에만 묻는다.
 * 안 고르면 지금처럼 비어 있는 디바이스로 실행한다. [Fail N건 다시 실행]은 원래 실행에서 고른 디바이스를 `초기` 로 준다.
 * `android` 는 정식 실행에 Android 앱 · 모바일 게임 항목이 있을 때만 참이다 — 시험 실행은 한 건씩 차례로 실행해 나눌 것이 없다
 */
export function use디바이스(env: string, tcIds: string[], android: boolean, 초기: string[] = []): 디바이스선택 {
  const 키 = `${env}|${tcIds.join(',')}`;
  const 읽음 = useAsync(async () => (android && env !== '' ? { 키, 범위: await api.deviceRange(env, tcIds) } : null), [키, android]);
  const 팜 = useAsync(() => (android ? compatApi.devices().then((r) => r.devices) : Promise.resolve(null)), [android]);
  const [고른값, 바꾸기] = useState<string[]>(초기);
  const 범위 = 읽음.data?.키 === 키 ? 읽음.data.범위 : null;
  // 이름으로 보이는 디바이스만 보낸다 — 목록을 아직 못 읽었거나 못 읽었으면 선택 없음(비어 있는 디바이스)이고, Device VISION 에서 빠진 디바이스는 다시 실행 창이 미리 선택했어도 뺀다
  const 목록 = 팜.data;
  const 고른 = 목록 === null ? [] : 고른값.filter((s) => 목록.some((d) => d.serial === s));
  const 예약막힌 = (목록 ?? []).filter((d) => 고른.includes(d.serial) && 예약막힘(d, Date.now(), true));
  return {
    보임: android,
    범위,
    env,
    목록,
    목록오류: 팜.error !== null,
    고른,
    바꾸기,
    막힘:
      범위?.multiDevice === true && 고른.length === 1
        ? '멀티 디바이스 케이스가 있어 디바이스를 2대 이상 선택해야 합니다'
        : 고른.length > 최대대수
          ? '디바이스는 20대까지 선택할 수 있습니다'
          : 예약막힌.length > 0
            ? '다른 예약과 시간이 맞물리는 디바이스가 있습니다'
            : null,
    예약막힌,
  };
}

/** 칸 아래 한 줄. 마침표 없는 "~합니다" — 실행 창의 다른 안내와 같은 말투다 */
export function 디바이스안내(t: ReturnType<typeof use말>, 선택: 디바이스선택): string {
  const { 범위, 고른 } = 선택;
  if (선택.막힘 !== null) return t(선택.막힘);
  const 최소 = 범위?.multiDevice === true ? 2 : 1;
  if (고른.length === 0) {
    const 앞 = t('선택하지 않으면 비어 있는 디바이스 {수}대로 실행합니다', { 수: 최소 });
    return 범위 !== null && 범위.max > 최소 ? [앞, t('최대 {수}대까지 나눌 수 있습니다', { 수: 범위.max })].join(' · ') : 앞;
  }
  if (고른.length === 1) return t('선택한 디바이스 1대에서 차례로 실행합니다');
  if (범위 !== null && 범위.groups <= 1 && !범위.multiDevice) return t('서로 겹치지 않게 나눌 수 있는 케이스가 없어 선택한 디바이스 가운데 1대에서 차례로 실행합니다');
  if (범위 !== null && 고른.length > 범위.max) {
    // 쓸 대수와 묶음 수는 다를 수 있다 — 멀티 디바이스 케이스는 묶음이 하나여도 2대를 쓴다
    const 앞 = t('선택한 {수}대 가운데 {쓸}대에 나눠 실행합니다', { 수: 고른.length, 쓸: 범위.max });
    return 범위.groups > 0 ? [앞, t('나눌 수 있는 케이스 묶음이 {수}개입니다', { 수: 범위.groups })].join(' · ') : 앞;
  }
  return t('선택한 {수}대에 케이스를 나눠 동시에 실행합니다', { 수: 고른.length });
}

const 이름 = (d: CompatDevice) => d.marketName ?? d.model;

/**
 * 새 작성처럼 [디바이스 선택] 창으로 고르고 고른 디바이스 이름을 줄에 늘어놓는다 — 2026-12-01 사용자가 2차 시안 2를 골랐다.
 * 줄 안에 디바이스를 다 늘어놓는 안(시안 1)은 디바이스가 많아지면 줄이 길어져서 접었다. 선택 창은 필터 · 검색이 있다
 */
export function 디바이스창({ 선택, 안내, 지금 = true }: { 선택: 디바이스선택; /** 칸 아래 한 줄을 바꿔 쓴다 — 정기 실행 예약은 나눠 실행 안내 대신 예약 안내를 적는다 */ 안내?: string; /** 지금 할당하는 창인가. 정기 실행 마법사는 거짓이라 지금 예약된 디바이스도 선택한다 */ 지금?: boolean }) {
  const t = use말();
  const 언어 = use언어();
  const [창, set창] = useState(false);
  const { 목록, 고른 } = 선택;
  const 고른것 = (목록 ?? []).filter((d) => 고른.includes(d.serial));
  return (
    <div className="run-dev">
      <span className="run-dev-pick">
        <span className="run-dev-name">Device VISION</span>
        <button type="button" className="btn ghost small" disabled={목록 === null} onClick={() => set창(true)}>
          {t('디바이스 선택')}
        </button>
      </span>
      {선택.목록오류 ? <span className="error-text">{t('Device VISION 디바이스 목록을 불러오지 못했습니다')}</span> : null}
      {고른것.length === 0 ? null : (
        <ul className="run-dev-chosen">
          {고른것.map((d) => (
            <li key={d.serial}>
              <b>{이름(d)}</b>
              <small className="mono">{`${d.model} · Android ${d.os}`}</small>
            </li>
          ))}
        </ul>
      )}
      {(선택.예약막힌 ?? []).map((d) => (
        <span key={d.serial} className="error-text">
          {t('{이름} 는 {시각} 에 다른 예약이 있어 사용할 수 없습니다. 다른 디바이스를 선택해 주세요', {
            이름: 이름(d),
            시각: 예약시각글(d.reservation!, (날) => 날요일글(날, 언어)),
          })}
        </span>
      ))}
      <span className={선택.막힘 === null ? 'hint' : 'hint run-dev-stop'}>{안내 ?? 디바이스안내(t, 선택)}</span>
      {창 && 목록 !== null ? (
        <CompatDevicePick
          작성
          지금={지금}
          내예약허용={지금}
          목록={목록}
          처음고른={고른}
          빠진={[]}
          처음모델별={false}
          닫기={() => set창(false)}
          완료={(새것) => {
            선택.바꾸기(새것);
            set창(false);
          }}
        />
      ) : null}
    </div>
  );
}

/** 시작 확인 창의 디바이스 줄 — 고른 디바이스 이름, 안 골랐으면 "비어 있는 디바이스" */
export function 디바이스요약(t: ReturnType<typeof use말>, 선택: 디바이스선택): string {
  const 고른것 = (선택.목록 ?? []).filter((d) => 선택.고른.includes(d.serial)).map(이름);
  return 고른것.length === 0 ? t('비어 있는 디바이스') : 고른것.join(', ');
}
