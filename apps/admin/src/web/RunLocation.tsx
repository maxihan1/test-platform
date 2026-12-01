// 실행 위치 덩이 — 디바이스마다 어디서 도는지 한 줄. 모바일 웹만 가상 기기 · 실제 기기를 고른다 (도메인/실행 §8.2 「실행할 때 같이 고르는 것」 · 시안 A)

import { type ReactNode, useId } from 'react';

import type { 게임플랫폼, 모바일위치, 앱종류 } from './api.js';
import { use말, use언어 } from './i18n.js';
import { 종류, 종류이름 } from './kind.js';
import { PLATFORM_LABEL } from './ui.js';

/** 모바일 웹 줄의 값과 바꾸기. 고를 케이스에 모바일이 없으면 넘기지 않는다 — 그 줄이 안 선다 */
export interface 모바일고르개 {
  값: 모바일위치;
  on바꿈: (값: 모바일위치) => void;
  /** 실제 폰을 골랐을 때 덧붙이는 글. 없으면 덧붙이지 않는다 — 시나리오는 폰을 시나리오에 한 번 잡아 그것을 알린다 */
  덧붙임?: string;
}

/**
 * Android 앱 정식 실행은 늘 디바이스 팜에서 돈다 — 고를 값이 하나라 그 줄은 안내이고, 요청에는 아무것도 싣지 않는다 (2026-10-20 APP-F1-10).
 * Android 앱 · 게임 애플리케이션은 고른 케이스와 상관없이 늘 띄운다 (도메인/러너 §5.2 종류 표).
 * 모바일 웹은 기본이 가상 기기다 — 폰이 적어 기본을 실제 폰으로 두면 앱 · 게임 실행이 줄줄이 기다린다 (도메인/실행 §3.2 「모바일 웹 실행 위치」)
 */
export function RunLocation({ android, 앱종류, 게임플랫폼, 모바일, 디바이스 }: { android: boolean; 앱종류?: 앱종류; 게임플랫폼?: 게임플랫폼 | null; 모바일?: 모바일고르개; 디바이스?: ReactNode }) {
  const t = use말();
  const 언어 = use언어();
  // 한 화면에 둘이 서도(E2E 목록 · 실행 창) 라디오 묶음이 섞이지 않게 이름을 따로 짓는다
  const 이름 = useId();
  const 늘 = 종류(앱종류).실행위치늘;
  const 앱줄 = android || 늘;

  if (!앱줄 && 모바일 === undefined) return null;

  return (
    <div className="run-loc">
      {모바일 === undefined ? null : (
        <>
          <span className="run-loc-k" id={이름}>
            {t('모바일 웹')}
          </span>
          <div className="run-loc-v">
            <div className="run-loc-radios" role="radiogroup" aria-labelledby={이름}>
              {/* 이름은 짧게, 무엇인지는 아래 작은 글로 — 라디오 이름에 설명이 섞이지 않게 aria-label 로 이름만 주고 설명은 aria-describedby 로 읽힌다 */}
              <label>
                <input type="radio" name={이름} aria-label={t('가상 디바이스')} aria-describedby={`${이름}-s`} checked={모바일.값 === 'server'} onChange={() => 모바일.on바꿈('server')} />
                <span>
                  {t('가상 디바이스')}
                  <small className="hint" id={`${이름}-s`}>{t('서버에서 iPhone 14 화면 크기로 실행')}</small>
                </span>
              </label>
              <label>
                <input type="radio" name={이름} aria-label={t('실제 디바이스')} aria-describedby={`${이름}-v`} checked={모바일.값 === 'vision'} onChange={() => 모바일.on바꿈('vision')} />
                <span>
                  {t('실제 디바이스')}
                  <small className="hint" id={`${이름}-v`}>{t('Device VISION 의 Android 디바이스 Chrome')}</small>
                </span>
              </label>
            </div>
            {모바일.값 === 'vision' && 모바일.덧붙임 !== undefined ? <span className="hint">{t(모바일.덧붙임)}</span> : null}
          </div>
        </>
      )}
      {!앱줄 ? null : (
        <>
          <span className="run-loc-k">{늘 ? 종류이름(앱종류, 언어, 게임플랫폼) : t(PLATFORM_LABEL.android)}</span>
          <div className="run-loc-v">
            {/* 정식 실행은 같은 줄에서 나눠 실행할 Device VISION 디바이스를 고른다 (도메인/실행 §3.2 "멀티 디바이스 실행") */}
            {디바이스 ?? <span>Device VISION</span>}
          </div>
        </>
      )}
    </div>
  );
}
