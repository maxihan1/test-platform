// fun QA [실제 플레이] 칸 카드의 [영상 보기] 창. Device VISION 이 Windows PC 에 남긴 3분 녹화 조각을 칸 시작 초부터 칸 끝까지 이어 재생한다 (도메인/게임-플레이 "실제 플레이" 영상)

import { useRef, useState } from 'react';

import { funQa영상주소 } from './api.js';
import { use말 } from './i18n.js';
import { Modal } from './Modal.js';

/**
 * Device VISION pc-agent 의 ffmpeg segment_time — video-1.mp4 가 할당 뒤 0~180초, video-2.mp4 가 180~360초다.
 * ponytail: VISION 목록은 조각마다 이름 · 바이트만 주고 시각을 안 줘 3분 격자로 찾는다. 조각이 키프레임에서 잘려 1~2초,
 * 녹화 중 ffmpeg 가 혼자 꺼져 다시 뜨면(pc-agent 가 5초 뒤 다음 번호부터 다시 센다) 그 뒤 조각은 꺼진 만큼 어긋난다. 정확히 하려면 VISION manifest 가 조각마다 시작 시각을 싣게 한다
 */
const 조각초 = 180;

/** 녹화 시작부터의 초 → 조각 번호(1부터)와 그 조각 안의 초 */
export const 영상자리 = (초: number): { 조각: number; 안초: number } => ({ 조각: Math.floor(초 / 조각초) + 1, 안초: 초 % 조각초 });

/** 시작초 · 끝초는 리포트 칸 actual.video 의 from · to(녹화 시작부터 칸 시작 · 끝까지) */
export function 칸영상({ service, 번호, 키, 이름, 시작초, 끝초, onClose }: { service: string; 번호: number; 키: string; 이름: string; 시작초: number; 끝초: number; onClose: () => void }) {
  const t = use말();
  const 시작 = 영상자리(시작초);
  const [조각, set조각] = useState(시작.조각);
  const [못염, set못염] = useState(false);
  // 칸 끝에서 한 번만 멈춘다 — 이어서 보고 싶으면 다시 누르면 된다
  const 멈췄나 = useRef(false);
  const 초 = Math.round(끝초 - 시작초);
  const 시간 = 초 < 60 ? t('{초}초', { 초 }) : t('{분}분 {초}초', { 분: Math.floor(초 / 60), 초: 초 % 60 });
  const 제목 = t('{이름} · 실제 플레이 영상', { 이름 });
  return (
    <Modal
      제목={제목}
      onClose={onClose}
      버튼={
        <button type="button" className="btn ghost" onClick={onClose} data-first>
          {t('닫기')}
        </button>
      }
    >
      {못염 ? (
        <p className="fq-caveat" role="alert">
          {t('영상을 열지 못했습니다. 30일이 지났거나 Windows PC 가 꺼져 있을 수 있습니다')}
        </p>
      ) : (
        <video
          key={조각}
          className="fqs-video"
          controls
          autoPlay
          preload="metadata"
          src={funQa영상주소(service, 번호, 키, 조각)}
          aria-label={제목}
          onLoadedMetadata={(e) => {
            if (조각 === 시작.조각) e.currentTarget.currentTime = 시작.안초;
          }}
          onTimeUpdate={(e) => {
            if (멈췄나.current || (조각 - 1) * 조각초 + e.currentTarget.currentTime < 끝초) return;
            멈췄나.current = true;
            e.currentTarget.pause();
          }}
          onEnded={() => {
            if (조각 * 조각초 < 끝초) set조각(조각 + 1);
          }}
          onError={() => set못염(true)}
        />
      )}
      <dl className="fqs-video-meta">
        <dt>{t('길이')}</dt>
        <dd>{t('{시간} (이 칸 구간만)', { 시간 })}</dd>
        <dt>{t('보관')}</dt>
        <dd>{t('영상은 Windows PC 에 30일 남습니다. PC 디스크(20GB)가 차면 더 일찍 삭제되고, PC 가 꺼져 있으면 열리지 않습니다')}</dd>
      </dl>
    </Modal>
  );
}
