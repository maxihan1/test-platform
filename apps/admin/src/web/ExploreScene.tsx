// 결함 의심 하나의 영상과 그림. 탐색 때 것과 재현 확인 때 것을 넘겨 보고, 일이 일어난 때의 10초 앞부터 재생한다 (도메인/탐색적테스트 §8.22)

import { useState } from 'react';

import { 의심그림주소, 의심영상주소, type 어느것 } from './exploreApi.js';
import { 보관지났나, type 결함의심 } from './exploreResultView.js';
import { 영상자리 } from './FunQaVideo.js';
import { use말 } from './i18n.js';

const 앞초 = 10;
const 조각초 = 180;

type 못본이유 = 'GONE' | 'MISSING' | 'FAIL';

function 영상({ id, which, 자리, 포스터, 이름, on못봄 }: { id: number; which: 어느것; 자리: { part: number; at: number }; 포스터: string | undefined; 이름: string; on못봄: (이유: 못본이유) => void }) {
  const 시작 = 영상자리(Math.max(0, (자리.part - 1) * 조각초 + 자리.at - 앞초));
  const [조각, set조각] = useState(시작.조각);
  const 주소 = 의심영상주소(id, which, 조각);
  const 열지못함 = async (): Promise<void> => {
    // 녹화가 거기서 종료되어 다음 조각이 없는 것이다. 처음으로 돌아간다
    if (조각 > 자리.part) return set조각(시작.조각);
    // video 요소는 왜 못 열었는지 알려 주지 않는다. 한 바이트만 다시 물어 본다
    const 답 = await fetch(주소, { headers: { range: 'bytes=0-0' } }).catch(() => null);
    void 답?.body?.cancel();
    on못봄(답?.status === 404 ? 'MISSING' : 'FAIL');
  };
  return (
    // 누르기 전에는 받지 않는다. ← → 로 넘길 때마다 Windows PC 에서 녹화를 꺼내 오게 하지 않는다
    <video
      key={조각}
      controls
      preload="none"
      autoPlay={조각 !== 시작.조각}
      poster={포스터}
      src={주소}
      aria-label={이름}
      onLoadedMetadata={(e) => {
        if (조각 === 시작.조각) e.currentTarget.currentTime = 시작.안초;
      }}
      onEnded={() => set조각(조각 + 1)}
      onError={() => void 열지못함()}
    />
  );
}

/** 녹화한때 — 보관 기간을 세는 때 */
export function 장면({ f, 녹화한때 }: { f: 결함의심; 녹화한때: string }) {
  const t = use말();
  const [고른, set고른] = useState<어느것 | null>(null);
  const [못본, set못본] = useState<Partial<Record<어느것, 못본이유>>>({});
  const [깨진그림, set깨진그림] = useState<Partial<Record<어느것, boolean>>>({});
  const 것 = { explore: { video: f.video, image: f.image && 깨진그림.explore !== true }, repro: { video: f.repro.video, image: f.repro.image && 깨진그림.repro !== true } };
  const 있나 = (w: 어느것): boolean => 것[w].video !== null || 것[w].image;
  const which = 고른 ?? (있나('explore') || !있나('repro') ? 'explore' : 'repro');
  const { video, image } = 것[which];
  const 주소 = 의심그림주소(f.id, which);
  const 이유 = 못본[which] ?? (video !== null && 보관지났나(녹화한때) ? 'GONE' : undefined);
  const 글 = (w: 어느것): string => {
    const 그림뿐 = 것[w].video === null && 것[w].image;
    return w === 'explore' ? t(그림뿐 ? '탐색 그림' : '탐색 영상') : t(그림뿐 ? '재현 그림' : '재현 영상');
  };
  const 틀렸다 = (): void => set깨진그림((앞) => ({ ...앞, [which]: true }));
  return (
    <div className="xt-video">
      <figure className="xt-scene">
        {video !== null && 이유 === undefined ? (
          <영상 key={which} id={f.id} which={which} 자리={video} 포스터={image ? 주소 : undefined} 이름={`${f.title} · ${글(which)}`} on못봄={(왜) => set못본((앞) => ({ ...앞, [which]: 왜 }))} />
        ) : image ? (
          <img src={주소} alt={t('{제목} 순간의 게임 화면', { 제목: f.title })} onError={틀렸다} />
        ) : (
          <p>{video === null ? t('영상과 그림이 없습니다') : t('그림이 없습니다')}</p>
        )}
      </figure>
      {video === null ? (image ? <p className="xt-note">{t('영상이 없습니다')}</p> : null) : null}
      {이유 === undefined ? null : (
        <p className="xt-note" role="status">
          {이유 === 'GONE' ? t('영상 보관 기간이 지났습니다') : 이유 === 'MISSING' ? t('Device VISION에 이 영상이 없습니다. 아직 준비하는 중이거나 이미 삭제되었습니다') : t('영상을 열지 못했습니다. Windows PC가 꺼져 있을 수 있습니다')}
        </p>
      )}
      <div className="chip-group" role="group" aria-label={t('영상 선택')}>
        {(['explore', 'repro'] as const).map((w) => (
          <button key={w} type="button" className="chip" aria-pressed={w === which} disabled={!있나(w)} onClick={() => set고른(w)}>
            {글(w)}
          </button>
        ))}
      </div>
    </div>
  );
}
