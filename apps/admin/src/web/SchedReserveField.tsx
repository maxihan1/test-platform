// 정기 실행 마법사 4단계의 디바이스 예약 칸 — 완료 시각 · 디바이스 선택 · 다른 예약 확인, 5단계 요약 줄 (도메인/정기실행 §8.20 4 · 5단계 · §3.16 "디바이스 예약")

import type { ServiceRow } from './api.js';
import { compatApi, type CompatDevice } from './compatApi.js';
import { 앱플랫폼 } from './compatView.js';
import { use말, use언어 } from './i18n.js';
import { 디바이스창, type 디바이스선택 } from './RunPickDevices.js';
import { schedApi, type 다른예약 } from './schedApi.js';
import { 반복글 } from './SchedCards.js';
import type { 마법사값, 후보 } from './schedForm.js';
import { 길이들, 날요일글, 반시각인가, 예약실패, 예약하는세트인가, 예약할디바이스들, 완료시각, 처음길이, 최대예약대수, 호환성예약들 } from './schedReserve.js';
import { 시간글, 시간대로, 시각글, type 칩 } from './schedView.js';
import { useAsync } from './ui.js';

type 말 = ReturnType<typeof use말>;

export interface 예약상태 {
  /** 디바이스를 쓰는 줄이 있고 Device VISION 목록을 읽었다 — 칸을 그리고 본문에 싣는다 */
  함: boolean;
  목록: CompatDevice[] | null;
  /** 디바이스를 쓰는 줄이 있는데 목록을 못 읽었다 — 칸 대신 한 줄만 적고 막지 않는다(저장 때 서버가 다시 본다) */
  목록오류: boolean;
  길이: number;
  /** 고른 디바이스 가운데 Device VISION 목록에 있는 것. 목록을 못 읽었으면 세트 값 그대로 */
  devices: string[];
  /** 본문에 실을 길이. 디바이스를 쓰는 줄이 없으면 null — 목록을 못 읽어도 세트에 디바이스가 있으면 그대로 실어 서버가 판단한다 */
  보낼길이: number | null;
  호환성: { name: string; devices: string[] }[];
  /** 맞물리는 다른 예약. 아직 안 읽었으면 null */
  충돌: 다른예약[] | null;
  확인못함: boolean;
  막힘: string | null;
  다시보기: () => void;
}

/** 4단계 [다음]을 막는 디바이스 예약 사유. 맞물리는 다른 예약은 부르는 쪽이 따로 본다 */
function 예약막는이유(at: string, devices: readonly string[], 호환성: readonly { devices: string[] }[]): string | null {
  if (!반시각인가(at)) return '디바이스를 예약하는 세트는 시각을 정시나 30분으로 정합니다';
  if (devices.length === 0) return '디바이스를 하나 이상 선택해 주세요';
  if (예약할디바이스들(devices, 호환성).length > 최대예약대수) return '디바이스 예약은 호환성 세트 디바이스와 합쳐 20대까지입니다';
  return null;
}

export function use예약(q: { projectId: number; setId: number | null; v: 마법사값; 후: 후보 | null; tz: string; days: number[] | null; onceOn: string | null; avg: number | null; 앱들: readonly ServiceRow[] }): 예약상태 {
  const { v, 후 } = q;
  const pc앱 = new Set(q.앱들.filter((a) => 앱플랫폼(a) === 'windows').map((a) => a.prefix));
  const 씀 = 예약하는세트인가(v.items, 후, pc앱);
  const 팜 = useAsync(() => (씀 ? compatApi.devices().then((r) => r.devices) : Promise.resolve(null)), [씀]);
  const 함 = 씀 && 팜.data !== null;
  const 목록오류 = 씀 && 팜.error !== null;
  const 길이 = v.reserveMinutes ?? 처음길이(q.avg);
  const 호환성 = 호환성예약들(v.items, 후, pc앱);
  // Device VISION 에서 빠진 디바이스는 칸에 안 보이니 고른 값에서도 뺀다 — 실행 창 use디바이스 와 같다
  const devices = 팜.data === null ? v.devices : v.devices.filter((s) => 팜.data!.some((d) => d.serial === s));
  const serials = 예약할디바이스들(devices, 호환성);
  const 키 = [serials.join(','), v.at, 길이, q.days?.join(',') ?? '', q.onceOn ?? ''].join('|');
  const 읽음 = useAsync(
    async () =>
      // 요일을 다 해제한 동안은 묻지 않는다 — 4단계가 요일 사유로 이미 막는다
      함 && serials.length > 0 && q.days?.length !== 0
        ? { 키, conflicts: (await schedApi.deviceBusy({ projectId: q.projectId, serials, at: v.at, tz: q.tz, minutes: 길이, days: q.days, onceOn: q.onceOn, setId: q.setId })).conflicts }
        : null,
    [키, 함],
  );
  // 값을 바꾼 뒤 늦게 온 옛 답을 쓰지 않는다
  const 충돌 = 읽음.data?.키 === 키 ? 읽음.data.conflicts : null;
  // 목록을 읽는 동안 [다음]을 열어 두면 디바이스 없이 5단계로 넘어가 저장이 서버 400 이 된다
  const 읽는중 = 씀 && 팜.data === null && 팜.error === null;
  const 기본막힘 = 읽는중 ? '디바이스 목록을 불러오는 중입니다' : 함 ? 예약막는이유(v.at, devices, 호환성) : null;
  return {
    함,
    목록: 팜.data,
    목록오류,
    길이,
    devices,
    보낼길이: 함 || (목록오류 && v.devices.length > 0) ? 길이 : null,
    호환성,
    충돌,
    확인못함: 함 && 읽음.error !== null,
    막힘: 기본막힘 ?? ((충돌?.length ?? 0) > 0 ? '다른 예약과 시간이 맞물리는 디바이스가 있습니다' : null),
    다시보기: () => void 읽음.reload(),
  };
}

const 이름 = (목록: readonly CompatDevice[] | null, serial: string) => {
  const d = 목록?.find((x) => x.serial === serial);
  return d === undefined ? serial : (d.marketName ?? d.model);
};

/** 길이 글자 — 2시간 · 1시간 30분 · 30분 */
const 완료글 = (at: string, 분: number, t: 말) => `${완료시각(at, 분)} (${시간글(분, t)})`;

/** 맞물리는 다른 예약 한 줄 — 날짜 · 시각은 세트 시간대로 적는다 */
export function 충돌문장들(예약: 예약상태, tz: string, t: 말, 언어: string): string[] {
  return (예약.충돌 ?? []).map((c) => {
    const 앞 = 시간대로(new Date(c.from), tz);
    const 뒤 = 시간대로(new Date(c.to), tz);
    return t('{이름} 는 {날} {시작} ~ {끝} 에 다른 예약이 있어 사용할 수 없습니다. 다른 디바이스나 시각을 선택해 주세요', {
      이름: 이름(예약.목록, c.serial),
      날: 날요일글(앞.날, 언어),
      시작: 시각글(앞.분),
      // 여러 날에 걸친 예약은 끝에도 날짜를 붙인다
      끝: 뒤.날 === 앞.날 ? 시각글(뒤.분) : `${날요일글(뒤.날, 언어)} ${시각글(뒤.분)}`,
    });
  });
}

export function 예약칸({ v, 예약, on값, tz }: { v: 마법사값; 예약: 예약상태; on값: (덮: Partial<마법사값>) => void; tz: string }) {
  const t = use말();
  const 언어 = use언어();
  if (예약.목록오류) return <p className="error-text">{t('Device VISION 디바이스 목록을 불러오지 못했습니다')}</p>;
  if (!예약.함) return null;
  const 선택: 디바이스선택 = {
    보임: true,
    범위: null,
    env: '',
    목록: 예약.목록,
    목록오류: false,
    고른: 예약.devices,
    바꾸기: (devices) => on값({ devices }),
    막힘: 예약.막힘 === '디바이스를 하나 이상 선택해 주세요' || 예약.막힘 === '디바이스 예약은 호환성 세트 디바이스와 합쳐 20대까지입니다' ? 예약.막힘 : null,
  };
  const 충돌들 = 충돌문장들(예약, tz, t, 언어);
  const days = v.반복 === 'once' ? null : v.반복 === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : v.days;
  const 안내 =
    선택.막힘 !== null
      ? t(선택.막힘)
      : t('{반복} {시작} ~ {끝} 에 선택한 디바이스 {수}대를 Device VISION 에 예약합니다. 예약한 시간에는 다른 사람이 사용할 수 없습니다', {
          반복: 반복글({ days, onceOn: v.반복 === 'once' ? v.onceOn : null }, t, 언어),
          시작: v.at,
          끝: 완료시각(v.at, 예약.길이),
          수: 예약.devices.length,
        });
  return (
    <>
      <label className="authoring-field">
        <span>{t('완료 시각')}</span>
        <select aria-label={t('완료 시각')} value={예약.길이} onChange={(e) => on값({ reserveMinutes: Number(e.target.value) })}>
          {길이들.map((분) => (
            <option key={분} value={분}>
              {완료글(v.at, 분, t)}
            </option>
          ))}
        </select>
        <small>{t('시작부터 최대 4시간까지 선택합니다. 완료 시각을 넘기면 뒤에 다른 예약이 없을 때 30분씩 자동으로 연장합니다')}</small>
      </label>
      <div className="authoring-field">
        <span>{t('디바이스')}</span>
        <디바이스창 선택={선택} 안내={안내} 지금={false} />
      </div>
      {예약.호환성.map((c) => (
        <p key={c.name} className="sched-wiz-hint">
          {t('호환성 테스트는 호환성 세트 "{이름}"의 디바이스 {수}대를 그 세트 목록대로 같이 예약합니다', { 이름: c.name, 수: c.devices.length })}
        </p>
      ))}
      {충돌들.map((x, i) => (
        <p key={i} className="error-text">
          {x}
        </p>
      ))}
      {예약.확인못함 ? <p className="sched-wiz-hint">{t('Device VISION 예약을 확인하지 못했습니다')}</p> : null}
    </>
  );
}

/** 달력 칸 창의 예약 문장 — 앞으로 예약하지 못한 날 · 예약 없이 실행한 지난 회차 · 디바이스 1대라 멀티 디바이스 케이스를 뺀 지난 회차 (§8.20 "달력") */
export function 칸예약글({ c }: { c: 칩 }) {
  const t = use말();
  const 실패 = 예약실패(c);
  return (
    <>
      {실패 === undefined ? null : (
        <p className="error-text">
          {t('디바이스 예약 실패')} · {실패.reason} · {t('{시각} 전까지 다시 시도합니다', { 시각: 시각글(c.정한분) })}
        </p>
      )}
      {c.회차?.notes.some((n) => n.reason === 'DEVICE_NOT_RESERVED') === true ? <p className="sched-wait">{t('디바이스를 예약하지 못해 예약 없이 선택한 디바이스로 실행했습니다')}</p> : null}
      {c.회차?.notes.some((n) => n.reason === 'MULTI_DEVICE_ONE') === true ? <p className="sched-wait">{t('디바이스가 1대라 멀티 디바이스 케이스는 빼고 실행했습니다')}</p> : null}
    </>
  );
}

/** 5단계 요약 줄 — 디바이스 예약 · 호환성 디바이스 예약 */
export function 예약요약(v: 마법사값, 예약: 예약상태, t: 말): [string, string][] {
  if (!예약.함) return [];
  const 디바이스 = [`${v.at} ~ ${완료글(v.at, 예약.길이, t)}`, ...예약.devices.map((s) => 이름(예약.목록, s))].join(' · ');
  return [
    [t('디바이스 예약'), 디바이스],
    ...예약.호환성.map((c): [string, string] => [t('호환성 디바이스 예약'), t('{이름} {수}대', { 이름: c.name, 수: c.devices.length })]),
  ];
}
