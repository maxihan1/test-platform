// 호환성 세트의 디바이스 선택 상자 — 거르는 칩 · 검색 · 같은 모델은 1대만 · 사용 가능만 · 디바이스 표 (도메인/호환성 §8.17 ②-1)

import { useState } from 'react';

import type { CompatDevice, CompatSetDevice } from './compatApi.js';
import { 같은모델들, 같은모델있나, 디바이스요약글, 모델별하나만, 상태글자, 안드로이드, 예약막힘, 예약시각글, 요약, 인치글, 잠겼나, 플랫폼이름, 해상도글, 형태글자, 형태로, type 형태, type 호환성플랫폼 } from './compatView.js';
import { use말, use언어 } from './i18n.js';
import { 날요일글 } from './schedReserve.js';
import { Modal } from './Modal.js';

const 상태칸: Record<CompatDevice['state'], string> = { IDLE: 'compat-idle', OCCUPIED: 'compat-busy', MAINTENANCE: 'compat-off', OFFLINE: 'compat-off' };

/** 칩 한 줄 — 전체 하나와 값마다 하나. 하나만 고른다 */
function 칩줄<T extends string | number>({ 이름, 값들, 고른, 고침, 글 }: { 이름: string; 값들: T[]; 고른: T | null; 고침: (v: T | null) => void; 글: (v: T) => string }) {
  const t = use말();
  return (
    <div className="compat-chips" role="group" aria-label={이름}>
      <span>{이름}</span>
      <button type="button" className="compat-chip" aria-pressed={고른 === null} onClick={() => 고침(null)}>
        {t('전체')}
      </button>
      {값들.map((v) => (
        <button key={String(v)} type="button" className="compat-chip" aria-pressed={고른 === v} onClick={() => 고침(v)}>
          {글(v)}
        </button>
      ))}
    </div>
  );
}

export function CompatDevicePick({
  플랫폼 = 'android',
  앱이름,
  목록,
  처음고른,
  빠진,
  처음모델별,
  닫기,
  완료,
  작성 = false,
  지금 = false,
  내예약허용 = false,
}: {
  /** 세트 애플리케이션의 플랫폼. 신규 작성 · 실행 창 · 정기 실행 마법사는 주지 않아 Android 다 (§8.17 "Windows(PC 게임) 화면 · 입력 영역") */
  플랫폼?: 호환성플랫폼;
  /** 세트 화면만 준다 — 상자 위 플랫폼 줄의 `PC 게임은 Windows 디바이스로만 실행합니다` */
  앱이름?: string;
  /** 실행 창이다. 누른 사람 이름으로 할당해서 Device VISION 이 내 예약(mine)을 받으므로 잠그지 않고 "내 디바이스 예약" 으로 단다 (호환성 §8.17 ②-1 · LEFT-F1-55) */
  내예약허용?: boolean;
  /** 지금 할당하는 창(실행 창 · 신규 작성)이다. 시작했거나 30분 안에 시작하는 예약이 있는 디바이스는 선택하지 못한다 (DRS-F2-06) */
  지금?: boolean;
  /** 새 작성에서 연다 — 같은 모델 두 대를 막지 않아 토글이 없고, 점검 상태 대신 대수만 센다 (도메인/작성 §3.6 "★ 멀티 디바이스") */
  작성?: boolean;
  목록: CompatDevice[];
  처음고른: string[];
  /** 세트에 있지만 팜 등록에서 빠진 디바이스. 목록에 없어도 여기서 뺄 수 있어야 한다 — 안 그러면 세트에서 영영 못 지운다 */
  빠진: CompatSetDevice[];
  처음모델별: boolean;
  닫기: () => void;
  완료: (고른: string[], 모델별: boolean) => void;
}) {
  const t = use말();
  const 언어 = use언어();
  const [고른, set고른] = useState<string[]>(처음고른);
  const [모델별, set모델별] = useState(처음모델별);
  const [가능만, set가능만] = useState(false);
  const [찾기, set찾기] = useState('');
  const [제조사, set제조사] = useState<string | null>(null);
  const [버전, set버전] = useState<number | null>(null);
  const [형, set형] = useState<형태 | null>(null);

  const 고른칸 = new Set(고른);
  const 윈 = 플랫폼 === 'windows';
  const 플랫폼글 = 플랫폼이름(플랫폼);
  const [윈버전, set윈버전] = useState<string | null>(null);
  const [해상, set해상] = useState<string | null>(null);
  // 등록에서 빠진 디바이스도 모델을 안다(세트 사본) — 같은 모델 둘을 서버가 거절하지 않게 같이 본다
  const 모델표 = [...목록, ...빠진];
  const 같은 = 모델별 ? 같은모델들(목록, 고른칸) : new Set<string>();
  const 막힘 = (d: CompatDevice) => 지금 && 예약막힘(d, Date.now(), 내예약허용);
  const 고를수 = (d: CompatDevice) => !잠겼나(d) && !같은.has(d.serial) && !막힘(d);
  const 낱말 = 찾기.trim().toLowerCase();
  const 보일것 = 목록.filter(
    (d) =>
      // 고른 디바이스는 [사용 가능만] 에서도 남긴다. 다시 실행 창이 미리 고른 예약 디바이스를 뺄 수 있어야 한다
      (!가능만 || 고른칸.has(d.serial) || (d.state === 'IDLE' && !막힘(d))) &&
      (제조사 === null || d.manufacturer === 제조사) &&
      (버전 === null || 안드로이드(d.os) === 버전) &&
      (윈버전 === null || d.os === 윈버전) &&
      (해상 === null || d.resolution === 해상) &&
      (형 === null || 형태로(d) === 형) &&
      (낱말 === '' || `${d.marketName ?? ''} ${d.model}`.toLowerCase().includes(낱말)),
  );
  const 고를것 = 보일것.filter(고를수);
  const 다골랐나 = 고를것.length > 0 && 고를것.every((d) => 고른칸.has(d.serial));
  // 고른 차례가 실행 순서다 (§3.13 「호환성 세트」) — 새로 고른 것은 뒤에 붙는다
  const 바꾸기 = (serial: string, 켬: boolean) => set고른((앞) => (켬 ? [...앞, serial] : 앞.filter((s) => s !== serial)));
  const 고른디바이스 = 목록.filter((d) => 고른칸.has(d.serial));
  const 제조사들 = [...new Set(목록.map((d) => d.manufacturer).filter((m) => m !== ''))].sort();
  const 버전들 = [...new Set(목록.flatMap((d) => { const v = 안드로이드(d.os); return v === null ? [] : [v]; }))].sort((a, b) => b - a);
  // 못 읽은 칸('')은 칩을 만들지 않는다
  const 값칩 = (값들: string[]) => [...new Set(값들.filter((v) => v !== ''))].sort();

  return (
    <Modal
      제목={t('디바이스 선택')}
      onClose={닫기}
      바깥눌러닫기={false}
      버튼={
        <>
          <span className="compat-pick-sum">
            {/* 원격 접기가 없어 폴더블도 상태 하나다 — 점검 상태 수 = 디바이스 수 (§3.13 「디바이스 · 점검 상태」) */}
            <b>{작성 ? t('{대}대 선택', { 대: 고른.length }) : t('{대}대 선택 · 점검 상태 {상태}개', { 대: 고른.length, 상태: 고른.length })}</b>
            {고른.length === 0 ? null : <span className="compat-faint"> {디바이스요약글(요약(고른디바이스), t).join(' · ')}</span>}
            {작성 && 같은모델있나(고른디바이스) ? <span className="compat-faint"> · {t('같은 모델이면 화면 차이를 확인할 수 없습니다')}</span> : null}
          </span>
          <button type="button" className="btn ghost" onClick={닫기}>
            {t('취소')}
          </button>
          <button type="button" className="btn" onClick={() => 완료(모델별 ? 모델별하나만(모델표, 고른) : 고른, 모델별)}>
            {t('선택 완료')}
          </button>
        </>
      }
    >
      <div className="compat-pick">
        {앱이름 === undefined ? (
          <p className="compat-faint">{t('Device VISION 등록 디바이스 {수}대', { 수: 목록.length })}</p>
        ) : (
          // 시안 A — 탭 없이 세트 플랫폼의 디바이스만 보이고 이유를 한 줄로 적는다
          <p className="compat-plat-line">
            <span className="compat-plat">{플랫폼글}</span> {t('Device VISION 등록 {플랫폼} 디바이스 {수}대', { 플랫폼: 플랫폼글, 수: 목록.length })}
            <span className="compat-faint"> · {t('{앱}은 {플랫폼} 디바이스로만 실행합니다', { 앱: 앱이름, 플랫폼: 플랫폼글 })}</span>
          </p>
        )}
        <div className="compat-pick-tools">
          <input type="search" className="compat-search" aria-label={t(윈 ? 'PC 이름 검색' : '기종 · 모델 검색')} placeholder={t(윈 ? 'PC 이름 검색' : '기종 · 모델 검색')} value={찾기} onChange={(e) => set찾기(e.target.value)} />
          {작성 || 윈 ? null : (
          <label className="compat-toggle">
            <input
              type="checkbox"
              checked={모델별}
              onChange={(e) => {
                set모델별(e.target.checked);
                if (e.target.checked) set고른((앞) => 모델별하나만(모델표, 앞));
              }}
            />
            {t('같은 모델은 1대만')}
          </label>
          )}
          <label className="compat-toggle">
            <input type="checkbox" checked={가능만} onChange={(e) => set가능만(e.target.checked)} />
            {t('사용 가능만')}
          </label>
        </div>
        <div className="compat-pick-chips">
          {윈 ? (
            <>
              <칩줄 이름="Windows" 값들={값칩(목록.map((d) => d.os))} 고른={윈버전} 고침={set윈버전} 글={(v) => v} />
              <칩줄 이름={t('해상도')} 값들={값칩(목록.map((d) => d.resolution))} 고른={해상} 고침={set해상} 글={(v) => v} />
            </>
          ) : (
            <>
              <칩줄 이름={t('제조사')} 값들={제조사들} 고른={제조사} 고침={set제조사} 글={(v) => v} />
              <칩줄 이름="Android" 값들={버전들} 고른={버전} 고침={set버전} 글={(v) => String(v)} />
              <칩줄 이름={t('형태')} 값들={['phone', 'foldable', 'tablet'] as 형태[]} 고른={형} 고침={set형} 글={(v) => t(형태글자[v])} />
            </>
          )}
        </div>
        <div className="compat-pick-table">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label={t('보이는 디바이스 모두 선택')}
                    checked={다골랐나}
                    disabled={고를것.length === 0}
                    onChange={(e) => {
                      const 켬 = e.target.checked;
                      // 같은 모델은 1대만이면 보이는 것 가운데서도 모델마다 하나만 더한다
                      set고른((앞) => {
                        if (!켬) return 앞.filter((s) => !고를것.some((d) => d.serial === s));
                        const 더 = [...앞, ...고를것.map((d) => d.serial).filter((s) => !앞.includes(s))];
                        return 모델별 ? 모델별하나만(모델표, 더) : 더;
                      });
                    }}
                  />
                </th>
                {윈 ? (
                  <>
                    <th>{t('PC 이름')}</th>
                    <th>Serial</th>
                    <th>Windows</th>
                    <th>{t('해상도')}</th>
                    <th>{t('상태')}</th>
                  </>
                ) : (
                  <>
                    <th>{t('기종')}</th>
                    <th>{t('모델')}</th>
                    <th>{t('제조사')}</th>
                    <th>Android</th>
                    <th>{t('해상도')}</th>
                    <th>{t('밀도')}</th>
                    <th>{t('화면')}</th>
                    <th>{t('형태')}</th>
                    <th>{t('상태')}</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {빠진.map((d) => (
                <tr key={d.serial} className="dim">
                  <td>
                    <input type="checkbox" aria-label={`${d.name} ${d.model}`} checked={고른칸.has(d.serial)} onChange={(e) => 바꾸기(d.serial, e.target.checked)} />
                  </td>
                  <td>
                    <b>{d.name}</b>
                  </td>
                  <td className="mono">{윈 ? d.serial : d.model}</td>
                  <td colSpan={윈 ? 2 : 6}>-</td>
                  <td>
                    <span className="compat-off">{t('등록 해제')}</span>
                  </td>
                </tr>
              ))}
              {보일것.length === 0 && 빠진.length === 0 ? (
                <tr>
                  <td colSpan={윈 ? 6 : 10} className="compat-faint">
                    {t('조건에 맞는 디바이스가 없습니다')}
                  </td>
                </tr>
              ) : (
                보일것.map((d) => {
                  const 흐림 = !고를수(d);
                  const 기종 = d.marketName ?? '-';
                  const 이름 = 윈 ? d.model : `${기종} ${d.model}`;
                  return (
                    <tr key={d.serial} className={흐림 ? 'dim' : undefined}>
                      <td>
                        {/* 골라 둔 뒤 점검 중이 된 디바이스도 뺄 수는 있어야 한다 */}
                        <input type="checkbox" aria-label={이름} checked={고른칸.has(d.serial)} disabled={흐림 && !고른칸.has(d.serial)} onChange={(e) => 바꾸기(d.serial, e.target.checked)} />
                      </td>
                      {윈 ? (
                        <>
                          <td>
                            <b>{d.model}</b>
                          </td>
                          <td className="mono">{d.serial}</td>
                          <td className="mono">{d.os || '-'}</td>
                          <td className="mono">{d.resolution || '-'}</td>
                        </>
                      ) : (
                        <>
                          <td>
                            <b>{기종}</b>
                            {같은.has(d.serial) ? <span className="compat-dup">{t('같은 모델')}</span> : null}
                          </td>
                          <td className="mono">{d.model}</td>
                          <td>{d.manufacturer || '-'}</td>
                          <td className="mono">{d.os || '-'}</td>
                          <td className="mono">{해상도글(d) || '-'}</td>
                          <td className="mono">{d.density ?? '-'}</td>
                          <td className="mono">{인치글(d)}</td>
                          <td>{t(형태글자[형태로(d)])}</td>
                        </>
                      )}
                      <td>
                        <span className={상태칸[d.state]}>{t(상태글자[d.state])}</span>
                        {d.reservation === undefined ? null : (
                          <small className="compat-rsv">
                            {t(내예약허용 && d.reservation.mine === true ? '내 디바이스 예약 {시각}' : '디바이스 예약 {시각}', { 시각: 예약시각글(d.reservation, (날) => 날요일글(날, 언어)) })}
                          </small>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
