// 실패 카드 디바이스 칸의 시간축 증거 — 단계 띠 · 단계 목록 · 종류별 증거 칸이 고른 단계 하나를 같이 본다 (WEB-F7-13 · 11차 시안 「실행 결과」)

import { useEffect, useRef, useState } from 'react';

import { GAME_TREE_FILE } from '@platform/kit/protocol';
import { PC항목인가 } from '@platform/kit/types';

import { api, type FailureDevice, type ItemTrace, type RunItemDetail, type RunItemPage, type StepResult } from './api.js';
import { 팜영상인가, 팜증적 } from './FarmEvidence.js';
import { use말, use언어 } from './i18n.js';
import { Step } from './ItemSteps.js';
import { 기록없음, 네트워크표, 콘솔표 } from './ItemTrace.js';
import { API증거, FPS선, 게임오브젝트, 기기정보, 네트워크눈금 } from './RunEvidenceParts.js';
import { type Async, Failed, Loading, PLATFORM_LABEL, seconds, useAsync } from './ui.js';

export type 증거종류 = 'web' | 'app' | 'api';
type 탭 = 'shot' | 'obj' | 'net' | 'con' | 'log' | 'video' | 'dev' | 'req' | 'res' | 'diff';

/**
 * 애플리케이션 종류를 따로 받지 않고 항목으로 가른다 — API 케이스만 절차에 요청 · 응답 원문을 남긴다.
 * android 를 먼저 본다 — 게임 데이터 대조 케이스도 단계에서 서버 API 를 불러 요청 원문이 남는다. API 케이스는 늘 desktop 이다(도메인/API K8)
 */
export function 증거종류(item: RunItemDetail): 증거종류 {
  // 윈도우 PC 게임도 브라우저가 없어 네트워크 · 콘솔이 늘 빈 탭이다 — 앱 탭을 받는다 (게임-연결 §3.10 「증적 · 결과」)
  if (item.platform === 'android' || PC항목인가(item.platform)) return 'app';
  return item.steps.some((s) => s.httpTrace !== undefined) ? 'api' : 'web';
}

/** 처음엔 처음 깨진 단계를 고른다 — 실패 시점 화면 · 기대값 차이가 거기 있다 */
const 첫고름 = (steps: StepResult[]): number | null => (steps.find((s) => s.status === 'FAIL') ?? steps.at(-1))?.seq ?? null;

/** @param devices 같은 실패로 묶인 디바이스들 — 단계는 첫 디바이스 것을 한 번 그리고 화면 · logcat 은 디바이스마다 나란히 둔다 */
export function 시간축증거({ devices }: { devices: FailureDevice[] }) {
  const t = use말();
  const 언어 = use언어();
  const 대표 = devices[0]!.item;
  const [고른, set고른] = useState(() => 첫고름(대표.steps));
  // 고를 때마다 늘려 그 단계 줄을 새로 그린다 — 실패 확인 줄 깜박임이 다시 돈다(DESIGN 원칙 4 「증거 바꾸기」)
  const [깜박, set깜박] = useState(0);
  const 웹 = 증거종류(대표) === 'web';
  const 뿌리 = useRef<HTMLDivElement>(null);
  // 항목 상세는 네트워크 눈금과 네트워크 · 콘솔 탭이 같이 쓴다. 카드를 펼칠 때 한 번 읽는다 — 접힌 카드까지 미리 읽으면 쪽 하나에 스무 번 부른다
  const [읽음, set읽음] = useState(false);
  const 상세 = useAsync(() => (읽음 ? api.item(대표.runId, 대표.historyId) : Promise.resolve(null)), [읽음, 대표.runId, 대표.historyId]);
  useEffect(() => {
    const 접이 = 뿌리.current?.closest('details');
    if (!웹 || 접이 == null) return;
    const 펼침 = (): void => {
      if (접이.open) set읽음(true);
    };
    펼침();
    접이.addEventListener('toggle', 펼침);
    return () => 접이.removeEventListener('toggle', 펼침);
  }, [웹]);

  if (대표.steps.length === 0 || 고른 === null) return <span className="fc-faint">{t('실행된 절차가 없습니다.')}</span>;

  const 전체ms = 대표.steps.reduce((합, s) => 합 + s.durationMs, 0);
  const 고르기 = (seq: number): void => {
    set고른(seq);
    set깜박((n) => n + 1);
    // 칸이 좁아 증거 칸이 단계 목록 아래로 내려가 있으면 그리로 옮긴다 — 화면 밖에서 바뀌면 단계를 눌러도 아무 일 없어 보였다 (2026-10-31 시험 d1)
    const 목록 = 뿌리.current?.querySelector('.ev-steps');
    const 증거 = 뿌리.current?.querySelector('.ev-view');
    if (목록 != null && 증거 != null && 증거.getBoundingClientRect().top >= 목록.getBoundingClientRect().bottom) {
      증거.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    }
  };
  // 짧은 단계도 누를 자리는 남긴다 — 눈금 줄도 같은 폭을 받아 단계 칸과 줄이 맞는다
  const 폭 = (s: StepResult): number => Math.max(전체ms === 0 ? 1 : (s.durationMs / 전체ms) * 100, 2);
  // 단추를 다시 그리면 포커스가 빠진다 — 이름이 다른 같은 깜박임 둘을 번갈아 걸어 다시 돌린다
  const 깜박이 = 깜박 === 0 ? '' : 깜박 % 2 === 1 ? ' flash-a' : ' flash-b';
  const 기록 = 상세.data?.trace ?? null;

  return (
    <div className="ev" ref={뿌리}>
      <div className="ev-tl">
        <div className="ev-tl-h">
          <span>{t('타임라인 · 단계를 누르면 증거 칸이 그 단계로 변경됩니다')}</span>
          <span className="mono">{seconds(전체ms, 언어)}</span>
        </div>
        <div className="ev-track" role="group" aria-label={t('단계 선택')}>
          {대표.steps.map((s) => (
            <button
              key={s.seq}
              type="button"
              className={(s.status === 'FAIL' ? 'ev-seg bad' : 'ev-seg') + (s.seq === 고른 ? 깜박이 : '')}
              style={{ flex: 폭(s) }}
              aria-pressed={s.seq === 고른}
              aria-label={t('{번호}단계 {제목}', { 번호: s.seq, 제목: s.title })}
              title={`${String(s.seq)} ${s.title}`}
              onClick={() => 고르기(s.seq)}
            >
              {s.seq} {s.title}
            </button>
          ))}
        </div>
        {웹 ? <네트워크눈금 steps={대표.steps} trace={기록} 폭={폭} /> : null}
        {/* 단계를 한 번 그리듯 선도 첫 디바이스 것 하나다 */}
        <FPS선 steps={대표.steps} fps={devices[0]!.fps ?? []} 폭={폭} />
      </div>

      <div className="ev-grid">
        <ol className="ev-steps">
          {대표.steps.map((s) => (
            // 줄 어디를 눌러도 고른다 — 키보드는 위 띠의 단추로 고른다
            <li
              key={s.seq === 고른 ? `${String(s.seq)}-${String(깜박)}` : s.seq}
              className={s.seq !== 고른 ? undefined : 깜박 > 0 ? 'on flash' : 'on'}
              onClick={() => 고르기(s.seq)}
            >
              <Step step={s} tcId={대표.tcId} runId={대표.runId} historyId={대표.historyId} 코드={false} 화면={false} />
            </li>
          ))}
        </ol>
        <증거칸 devices={devices} seq={고른} 상세={상세} 읽기={() => set읽음(true)} />
      </div>
    </div>
  );
}

function 증거칸({ devices, seq, 상세, 읽기 }: { devices: FailureDevice[]; seq: number; 상세: Async<RunItemPage | null>; 읽기: () => void }) {
  const t = use말();
  const 대표 = devices[0]!.item;
  const 종류 = 증거종류(대표);
  const 묶임 = devices.length > 1;
  // 오브젝트 목록 파일은 「오브젝트」 탭이 펼쳐 보여 「받기」 줄에서 뺀다
  const 받기파일 = (d: FailureDevice) => d.farm.filter((f) => f.name !== GAME_TREE_FILE);
  const 목록있음 = (d: FailureDevice): boolean => d.farm.some((f) => f.name === GAME_TREE_FILE);
  const 팜 = devices.flatMap(받기파일);
  // 받아 둔 것만 탭이 선다 — 앱 항목은 팜이, 웹 항목은 러너가 받는다(실제 폰 Chrome 은 영상 · logcat, 데스크톱 · 서버 흉내 모바일은 Fail 탭 영상 — 도메인/러너 §5.2). 통과 항목 · 팜 기능 전 항목에는 없다.
  // 기기 정보는 폰 연결이 열려 판을 읽은 항목만 — 이 칸 전 기록에는 없다
  const 폰탭들: { id: 탭; 이름: string }[] = [
    // 윈도우 PC 는 logcat 이 없고 game-errors.txt 만 이 탭에 든다 — 이름은 묶인 디바이스가 아니라 실제로 든 파일로 정한다
    ...(팜.some((f) => !팜영상인가(f)) ? [{ id: 'log' as const, 이름: 팜.some((f) => f.name === 'logcat.txt') ? 'logcat' : t('게임 로그') }] : []),
    ...(팜.some(팜영상인가) ? [{ id: 'video' as const, 이름: t('화면 영상') }] : []),
    ...(devices.some((d) => d.device != null) ? [{ id: 'dev' as const, 이름: t('디바이스 정보') }] : []),
  ];
  const 탭들: { id: 탭; 이름: string }[] =
    종류 === 'api'
      ? [
          { id: 'req', 이름: t('요청') },
          { id: 'res', 이름: t('응답') },
          { id: 'diff', 이름: t('기대 결과 차이') },
        ]
      : 종류 === 'app'
        ? [
            { id: 'shot', 이름: t('화면') },
            // 게임 항목만 — 데이터 대조를 했거나 통과 못 해 오브젝트 목록이 남았을 때
            ...(devices.some((d) => (d.elementChecks?.length ?? 0) > 0 || 목록있음(d)) ? [{ id: 'obj' as const, 이름: t('오브젝트') }] : []),
            ...폰탭들,
          ]
        : [{ id: 'shot', 이름: t('화면') }, { id: 'net', 이름: t('네트워크') }, { id: 'con', 이름: t('콘솔') }, ...폰탭들];
  const [탭, set탭] = useState<탭>(탭들[0]!.id);
  const 단계 = (d: FailureDevice): StepResult | undefined => d.item.steps.find((s) => s.seq === seq);

  let 본문;
  if (탭 === 'shot') {
    // 멀티 디바이스 케이스는 실패한 절차에서 둘째 디바이스 화면도 한 장 더 남는다 — 첫째 사진 옆에 둔다 (도메인/러너 §5.2 "멀티 디바이스 케이스")
    const 사진들 = devices.flatMap((d): { d: FailureDevice; s: StepResult; 몇째: 1 | 2 | null }[] => {
      const s = 단계(d);
      if (s?.screenshotPath === undefined) return [];
      return d.device2 != null && s.status === 'FAIL' ? [{ d, s, 몇째: 1 }, { d, s, 몇째: 2 }] : [{ d, s, 몇째: null }];
    });
    본문 =
      사진들.length === 0 ? (
        <p className="fc-faint">{t('이 단계에서 찍은 화면이 없습니다')}</p>
      ) : (
        <div className={사진들.some((x) => x.몇째 !== null) ? 'ev-shots-2' : 'ev-shots'}>
        {사진들.map(({ d, s, 몇째 }) => {
          // 멀티 디바이스 케이스는 첫째 · 둘째를 이름과 모델로 가른다 — 두 사진의 대체 글이 같으면 화면 읽기가 둘을 못 가른다
          const 몇째글 = 몇째 === null ? null : [t(몇째 === 1 ? '첫째 디바이스' : '둘째 디바이스'), (몇째 === 1 ? d.device : d.device2)?.model].filter((x) => x != null).join(' ');
          const 앞 = [묶임 ? PLATFORM_LABEL[d.platform] : null, 몇째글].filter((x) => x !== null).join(' · ');
          return (
          <figure key={`${d.platform}-${몇째 ?? 0}`} className="ev-shot">
            <a href={api.screenshot(d.item.runId, d.item.historyId, s.seq, 몇째 === 2 ? 2 : undefined)} target="_blank" rel="noreferrer">
              <img
                src={api.screenshot(d.item.runId, d.item.historyId, s.seq, 몇째 === 2 ? 2 : undefined)}
                // 둘째 화면은 결과 줄에 칸이 없어 남았는지 모른다 — 둘째 연결 전에 깨졌거나 찍기가 실패했으면 깨진 그림 대신 그 칸을 숨긴다 (러너 §5.2 "멀티 디바이스 케이스")
                onError={몇째 === 2 ? (e) => { const 칸 = e.currentTarget.closest('figure'); if (칸 !== null) 칸.hidden = true; } : undefined}
                // capture:true 로 찍은 통과 단계 화면을 「실패 시점 화면」이라 부르지 않는다 (실행 §8.3)
                alt={t(
                  s.status === 'FAIL'
                    ? 앞 !== '' ? '{디바이스} {절차} 실패 시점 화면' : '{절차} 실패 시점 화면'
                    : 앞 !== '' ? '{디바이스} {절차} 화면' : '{절차} 화면',
                  { 디바이스: 앞, 절차: s.title },
                )}
                loading="lazy"
              />
            </a>
            <figcaption>
              {[앞 === '' ? null : 앞, t('{번호}단계', { 번호: s.seq }), s.status === 'FAIL' ? t('실패 시점') : null].filter((x) => x !== null).join(' · ')}
            </figcaption>
          </figure>
          );
        })}
        </div>
      );
  } else if (탭 === 'net' || 탭 === 'con') {
    본문 =
      상세.error !== null ? (
        <Failed error={상세.error} />
      ) : 상세.data === null ? (
        <Loading />
      ) : (
        <단계기록 trace={상세.data.trace} seq={seq} 탭={탭} 앞말={묶임 ? PLATFORM_LABEL[대표.platform] : null} />
      );
  } else if (탭 === 'log' || 탭 === 'video') {
    본문 = (
      <>
        <p className="hint">{t('실행 전체의 기록입니다 — 단계를 변경해도 같습니다')}</p>
        {/* 받아 둔 것이 있는 디바이스만 — 웹 묶음의 PC 칸은 늘 비어 이름만 덩그러니 선다 */}
        {devices.filter((d) => 받기파일(d).length > 0).map((d) => (
          <div key={d.platform}>
            {묶임 ? <b>{PLATFORM_LABEL[d.platform]}</b> : null}
            <팜증적 주소={(name) => api.farmFile(d.item.runId, d.item.historyId, name)} files={받기파일(d)} 보일={탭} />
          </div>
        ))}
      </>
    );
  } else if (탭 === 'obj') {
    본문 = (
      <>
        <p className="hint">{t('항목 전체의 기록입니다 — 단계를 변경해도 같습니다')}</p>
        {devices.map((d) => (
          <게임오브젝트
            key={d.platform}
            대조={d.elementChecks ?? []}
            목록주소={목록있음(d) ? api.farmFile(d.item.runId, d.item.historyId, GAME_TREE_FILE) : null}
            이름={묶임 ? PLATFORM_LABEL[d.platform] : null}
          />
        ))}
      </>
    );
  } else if (탭 === 'dev') {
    // 판을 읽은 디바이스만 — 웹 묶음의 PC 칸은 폰이 없어 「모름」만 늘어선다
    // 멀티 디바이스 케이스는 두 대를 차례로 — 첫째 · 둘째는 케이스가 선언한 차례다
    본문 = devices
      .filter((d) => d.device != null)
      .flatMap((d) => {
        const 앞 = 묶임 ? `${PLATFORM_LABEL[d.platform]} · ` : '';
        return d.device2 == null
          ? [<기기정보 key={d.platform} device={d.device ?? null} 이름={묶임 ? PLATFORM_LABEL[d.platform] : null} />]
          : [
              <기기정보 key={`${d.platform}-1`} device={d.device ?? null} 이름={`${앞}${t('첫째 디바이스')}`} />,
              <기기정보 key={`${d.platform}-2`} device={d.device2} 이름={`${앞}${t('둘째 디바이스')}`} />,
            ];
      });
  } else {
    본문 = <API증거 step={단계(devices[0]!)} 탭={탭} />;
  }

  return (
    <div className="ev-view">
      <div className="trace-tabs" role="tablist" aria-label={t('증거 종류')}>
        {탭들.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={탭 === x.id}
            className="trace-tab"
            onClick={() => {
              set탭(x.id);
              // 네트워크 · 콘솔은 실패 카드 통로에 없다 — 펼치지 않은 채 탭을 누르면 여기서 읽는다
              if (x.id === 'net' || x.id === 'con') 읽기();
            }}
          >
            {x.이름}
          </button>
        ))}
      </div>
      {/* 탭 · 단계가 바뀌면 새로 그려 겹쳐 바뀐다(DESIGN 원칙 4 「증거 바꾸기」) */}
      <div key={`${탭}-${String(seq)}`} className="ev-pane" role="tabpanel">
        {본문}
      </div>
    </div>
  );
}

/** 고른 단계의 줄만 — 준비 · 정리(seq 없음) 줄은 「상세」에서 본다 */
function 단계기록({ trace, seq, 탭, 앞말 }: { trace: ItemTrace | null; seq: number; 탭: 'net' | 'con'; 앞말: string | null }) {
  const t = use말();
  if (trace === null || trace.status !== 'DONE') return <기록없음 trace={trace} />;
  const 전체 = 탭 === 'net' ? trace.network.length : trace.console.length;
  const 안내 = t('{번호}단계 것만 보입니다 · 전체 {건수}건은 「상세」에서 봅니다', { 번호: seq, 건수: 전체 });
  return (
    <>
      <p className="hint">{앞말 === null ? 안내 : `${앞말} · ${안내}`}</p>
      {탭 === 'net' ? (
        <네트워크표 key={seq} 줄들={trace.network.filter((n) => n.seq === seq)} />
      ) : (
        <콘솔표 줄들={trace.console.filter((c) => c.seq === seq)} />
      )}
    </>
  );
}
