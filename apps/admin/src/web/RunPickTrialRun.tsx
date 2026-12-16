// 실행 창의 시험 실행 중 · 결과 모양과 중단 확인 창 (도메인/실행 §8.16 ③ ④ · 시안 A)
// 같은 창의 내용이 바뀐다 — 새 창을 겹치지 않는다. 겹치는 것은 작은 중단 확인 창 하나뿐이다. 결과 모양은 RunPickTrialDone 이다

import { useEffect, useState } from 'react';

import { PC항목인가, type DoneCase } from '@platform/kit/types';
import { api, type CaseRow } from './api.js';
import { use말 } from './i18n.js';
import { Modal } from './Modal.js';
import { 분초, 시분 } from './perfRunView.js';
import type { 여러건시험 } from './RunPickTrial.js';
import { 결과바닥, 시험결과 } from './RunPickTrialDone.js';
import { 장면칸 } from './TrialLive.js';
import { 도는단계줄들, 시험막힘 } from './trialView.js';
import { type 장면, type 진행줄, type 줄상태, 먼저온판정, 실행중화면, 실행정보띠 } from './RunLiveView.js';
import { PLATFORM_LABEL } from './ui.js';
import type { 시험줄 } from './useTrialQueue.js';

type 말 = (키: string, 값?: Record<string, string | number>) => string;

export function 시험제목(t: 말, 시험: 여러건시험): string {
  if (시험.보기 === 'done') return 시험.중단함 ? t('시험 실행 중단함') : t('시험 실행 결과');
  if (시험.중단함) return t('시험 실행을 중단하는 중');
  const 지금 = 시험.지금;
  return 지금 !== null && 지금.전체 > 1 ? t('시험 실행 · {전체}번 중 {차례}번째', { 차례: 지금.차례, 전체: 지금.전체 }) : t('시험 실행');
}


export function 시험화면({ 시험, 케이스들, env, 앱 = '' }: { 시험: 여러건시험; 케이스들: CaseRow[]; env: string; /** 애플리케이션 이름 — 실행 중 띠가 적는다 */ 앱?: string }) {
  if (시험.보기 === 'running') return <진행 시험={시험} 케이스들={케이스들} env={env} 앱={앱} />;
  // 결과 띠도 실행 중과 같은 테스트 정보다 (도메인/실행 §8.16 ④ — ③ 과 같다)
  return (
    <>
      <결과띠 시험={시험} 케이스들={케이스들} env={env} 앱={앱} />
      <시험결과 시험={시험} 케이스들={케이스들} env={env} mobileOn={시험.mobileOn} />
    </>
  );
}

function 결과띠({ 시험, 케이스들, env, 앱 }: { 시험: 여러건시험; 케이스들: CaseRow[]; env: string; 앱: string }) {
  const t = use말();
  const 디바이스 = [...new Set(Object.values(시험.줄들).flat().map((칸) => t(PLATFORM_LABEL[칸.platform])))].join(' / ');
  return <실행정보띠 정식={false} 정보={[앱, t('대상 서버 {서버}', { 서버: env }), 디바이스, t('케이스 {건수}건', { 건수: 케이스들.length })]} />;
}

/**
 * 시험 줄 하나의 상태. 같은 프로시저는 시험 하나로 같이 돌아 모두 run 으로 온다. 서버가 먼저 알린 판정이 있으면 그 판정이고,
 * 없이 지금 케이스 앞이면 Not tested, 뒤는 대기다 (2026-12-07 · 2026-12-09 사용자)
 */
function 줄상태of(줄: 시험줄, c: CaseRow, 지금케이스: CaseRow | undefined, 첫케이스: boolean, 모르는케이스: boolean, 먼저: DoneCase | undefined): 줄상태 {
  if (줄.종류 === 'wait') return 'wait';
  if (줄.종류 === 'done') return 줄.결과.status === 'PASS' ? 'pass' : 줄.결과.status === 'FAIL' ? 'fail' : 시험막힘(줄.결과) ? 'blocked' : 'na';
  if (줄.종류 !== 'run') return 'na';
  if (c.procId == null) return 'run';
  if (먼저 !== undefined) return 먼저온판정(먼저);
  // 알린 케이스가 창에 없다(프로시저 케이스를 못 받아 온 창) — 앞뒤를 모르니 진행 중을 짐작하지 않는다
  if (모르는케이스) return 'wait';
  // 지금 케이스를 아직 모르면(첫 단계 전 · 옛 서버) 프로시저 첫 케이스가 도는 것으로 둔다
  if (지금케이스?.procId !== c.procId) return 첫케이스 ? 'run' : 'wait';
  const 앞뒤 = (c.procSeq ?? 0) - (지금케이스.procSeq ?? 0);
  return 앞뒤 < 0 ? 'na' : 앞뒤 === 0 ? 'run' : 'wait';
}

/** 프로시저 안 차례대로 — 사람이 고른 순서가 실행 순서와 다를 수 있다 */
function 실행순(케이스들: CaseRow[]): CaseRow[] {
  const 첫자리 = new Map<string, number>();
  케이스들.forEach((c, i) => {
    const 키 = c.procId ?? c.tcId;
    if (!첫자리.has(키)) 첫자리.set(키, i);
  });
  return [...케이스들].sort((a, b) => (첫자리.get(a.procId ?? a.tcId) ?? 0) - (첫자리.get(b.procId ?? b.tcId) ?? 0) || (a.procSeq ?? 0) - (b.procSeq ?? 0));
}

/** 정식 실행과 같은 화면(RunLiveView)에 시험 줄 · 단계 · 장면을 옮겨 싣는다 */
function 진행({ 시험, 케이스들, env, 앱 }: { 시험: 여러건시험; 케이스들: CaseRow[]; env: string; 앱: string }) {
  const t = use말();
  const { 줄들, 지금, 도는중 } = 시험;
  // 누른 뒤 첫 시험이 시작되기 전에는 큐의 첫 칸(첫 케이스의 첫 디바이스)으로 칸을 연다
  const 첫 = 케이스들.flatMap((c) => (줄들[c.tcId] ?? []).map((칸) => 칸.platform))[0];
  const 디바이스 = 지금?.platform ?? 첫;
  const 지금줄 = 지금 === null ? undefined : 줄들[지금.tcId]?.find((칸) => 칸.platform === 지금.platform)?.줄;
  const 부제 = 디바이스 === 'mobile' && 시험.mobileOn === 'server' ? t('가상 디바이스 · iPhone 14') : undefined;
  const 지금케이스 = 지금?.케이스 === undefined ? undefined : 케이스들.find((c) => c.tcId === 지금.케이스);

  const 순서 = 실행순(케이스들);
  const 줄목록: 진행줄[] = 순서.flatMap((c) =>
    (줄들[c.tcId] ?? []).map((칸) => {
      const 첫케이스 = 순서.find((o) => o.procId != null && o.procId === c.procId && (줄들[o.tcId] ?? []).some((k) => k.platform === 칸.platform)) === c;
      // 먼저 알린 판정은 지금 시험의 것이라 같은 디바이스 칸에만 쓴다
      const 먼저 = 칸.platform === 지금?.platform ? 지금.끝난케이스?.find((d) => d.tcId === c.tcId) : undefined;
      return { 키: `${c.tcId}·${칸.platform}`, tcId: c.tcId, 이름: c.name, procId: c.procId ?? null, procName: c.procName ?? null, 상태: 줄상태of(칸.줄, c, 지금케이스, 첫케이스, 지금?.케이스 !== undefined && 지금케이스 === undefined, 먼저), 디바이스: t(PLATFORM_LABEL[칸.platform]) };
    }),
  );
  // 요약은 판정이 실제로 난 줄만 센다. 프로시저가 지나간 판정 전 케이스는 줄에서만 Not tested 다 — 정식 실행 요약(서버 counts)과 같다
  const 원래줄 = 순서.flatMap((c) => 줄들[c.tcId] ?? []);
  const 판정난 = 줄목록.filter((_, i) => 원래줄[i]?.줄.종류 !== 'run');
  const 수 = (...상태들: 줄상태[]) => 판정난.filter((줄) => 상태들.includes(줄.상태)).length;

  const 장면칸들: 장면[] =
    지금 === null
      ? 도는중
        ? [{ 키: '시작', 그린다: (크게단추) => <장면칸 주소={null} 도는중 vision={null} 부제={부제} 폰만={첫 === 'android' || (첫 !== undefined && PC항목인가(첫))} 모바일웹={첫 === 'mobile'} 늦춤글={false} 뼈대 머리끝={크게단추} /> }]
        : []
      : [
          {
            키: 지금.trialId,
            그린다: (크게단추) => (
              <장면칸
                // 윈도우 PC 는 장면 사진이 안 온다. PC 를 잡으면 VISION 화면 영상을 그린다 (도메인/게임 §3.10)
                주소={PC항목인가(지금.platform) ? null : api.trialLive(지금.tcId, 지금.trialId)}
                영상주소={PC항목인가(지금.platform) && 지금.vision !== null ? api.trialPcScreen(지금.tcId, 지금.trialId) : null}
                도는중={지금줄?.종류 === 'run'}
                vision={지금.vision}
                부제={부제}
                폰만={지금.platform === 'android' || PC항목인가(지금.platform)}
                PC={PC항목인가(지금.platform)}
                모바일웹={지금.platform === 'mobile'}
                늦춤글={false}
                뼈대
                머리끝={크게단추}
              />
            ),
          },
        ];

  return (
    <>
      {/* Android 앱은 Appium 이라 늦추지 않는다 (러너 §5.2) */}
      <실행정보띠
        정식={false}
        정보={[앱, t('대상 서버 {서버}', { 서버: env }), [...new Set(줄목록.map((줄) => 줄.디바이스))].join(' / '), t('케이스 {건수}건', { 건수: 케이스들.length })]}
        늦춤={디바이스 === 'desktop' || 디바이스 === 'mobile'}
      />
      <실행중화면
        요약={{ 전체: 줄목록.length, pass: 수('pass'), fail: 수('fail'), na: 수('na', 'blocked'), blocked: 수('blocked') }}
        줄들={줄목록}
        단계={지금 === null ? null : { 줄들: 도는단계줄들(지금.단계들, 지금.제목들), 끝남: 지금줄?.종류 === 'done', 제목앎: 지금.제목들 !== null }}
        장면들={장면칸들}
      />
    </>
  );
}

/** 실행 중 바닥 — 왼쪽 「중단」, 그 곁에 시작 시각 · 경과. 결과 바닥은 RunPickTrialDone 이다 */
export function 시험바닥({ 시험, 케이스들, 정식, on실행, on닫기 }: { 시험: 여러건시험; 케이스들: CaseRow[]; 정식: boolean; on실행: () => void; on닫기: () => void }) {
  const t = use말();
  if (시험.보기 !== 'running') return <결과바닥 시험={시험} 케이스들={케이스들} 정식={정식} on실행={on실행} on닫기={on닫기} />;
  return (
    <>
      <button className="btn ghost trial-stop" onClick={시험.중단열기} disabled={시험.중단함}>
        {시험.중단함 ? t('중단하는 중') : t('중단§버튼')}
      </button>
      <경과 시작시각={시험.시작시각} />
    </>
  );
}

export function 경과({ 시작시각 }: { 시작시각: number }) {
  const t = use말();
  const [지금, set지금] = useState(() => Date.now());
  useEffect(() => {
    const 틱 = setInterval(() => set지금(Date.now()), 1000);
    return () => clearInterval(틱);
  }, []);
  return (
    <span className="note">
      {t('시작 {시각} · 경과 {경과}', { 시각: 시분(new Date(시작시각).toISOString()), 경과: 분초((지금 - 시작시각) / 1000) })}
    </span>
  );
}

/** 실행 창 위에 작게 겹친다. 떠 있어도 실행은 멈추지 않는다 — 단계 한가운데서 세우면 기다린 시간이 제한 시간에 들어가 실패한다 (7차 시안 ⑤) */
export function 중단확인({ 시험 }: { 시험: 여러건시험 }) {
  const t = use말();
  if (!시험.중단묻기) return null;
  const 모든칸 = Object.values(시험.줄들).flat();
  const 남은 = 모든칸.filter((칸) => 칸.줄.종류 === 'wait').length;
  const 끝난 = 모든칸.filter((칸) => 칸.줄.종류 === 'done').length;
  const 지금 = 시험.지금 !== null && 모든칸.some((칸) => 칸.줄.종류 === 'run') ? 시험.지금.tcId : null;
  const 첫줄 =
    지금 === null
      ? t('남은 {수}건은 실행하지 않습니다', { 수: 남은 })
      : 남은 > 0
        ? t('진행 중인 {케이스}는 즉시 중단하고 남은 {수}건은 실행하지 않습니다', { 케이스: 지금, 수: 남은 })
        : t('진행 중인 {케이스}는 바로 중단합니다', { 케이스: 지금 });
  return (
    <Modal
      제목={t('시험 실행을 중단할까요?')}
      onClose={시험.중단닫기}
      버튼={
        <>
          <button className="btn ghost" onClick={시험.중단닫기} data-first>
            {t('계속 실행')}
          </button>
          <button className="btn trial-stop-go" onClick={시험.중단}>
            {t('중단§버튼')}
          </button>
        </>
      }
    >
      <p>{첫줄}</p>
      {끝난 === 0 ? null : <p className="hint">{t('완료된 {수}건의 결과는 완료 창에 그대로 남습니다', { 수: 끝난 })}</p>}
      <p className="hint">{t('확인하는 동안에도 실행은 계속됩니다')}</p>
    </Modal>
  );
}
