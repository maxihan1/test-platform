// 실행 창 (SPEC §8.10). 실행을 거는 곳은 모두 이 창 하나를 연다 — 목록 줄 ▶ · 선택한 N건 · 실패 다시 실행 · 값 바꿔 재실행
// 실제로 거는 것은 이 조각이 하지 않는다 — onRun 을 부르는 데까지다

import { useState } from 'react';

import { PC항목인가 } from '@platform/kit/types';
import { ApiError, type ServiceRow, type User, type 모바일위치 } from './api.js';
import { use첫오류 } from './FieldError.js';
import { Form } from './Form.js';
import { use말, use언어 } from './i18n.js';
import { Modal } from './Modal.js';
import { type 글자표, type 실행요청, 몇건, 실행항목, 안드로이드있나, 모바일있나 } from './pickRun.js';
import { 마지막서버 } from './layout.js';
import { RunLocation } from './RunLocation.js';
import { use디바이스, 디바이스요약, 디바이스창 } from './RunPickDevices.js';
import { use닫기묻기, 바닥한줄, 반복과알림, 실행버튼들 } from './RunPickFoot.js';
import { 한건머리 } from './RunPickOne.js';
import { 저장한값줄 } from './RunPickSaved.js';
import { 머리줄 } from './RunPickHead.js';
import { 케이스줄, 프로시저안내 } from './RunPickProc.js';
import { type 담은줄, 한건케이스 } from './pickProc.js';
import { use디바이스고르기 } from './RunPickTabs.js';
import { use입력값저장, 출처줄 } from './RunPickSource.js';
import { 넘었나 } from './runPlan.js';
import { 시작확인 } from './RunPickConfirm.js';
import { use여러건시험, 시험절차 } from './RunPickTrial.js';
import { 시험바닥, 시험제목, 시험화면, 중단확인 } from './RunPickTrialRun.js';
import { 케이스서비스, 할수있나 } from './role.js';
import { message } from './ui.js';
import { useRunPickValues } from './useRunPickValues.js';
import { messagesByKey } from './validation.js';

interface Props {
  /** 돌릴 것. 비활성·결과칩 거르기는 여는 쪽이 이미 했다 */
  케이스들: 담은줄[];
  /** 목록 줄에서 이미 고쳐 둔 값(2026-09-21 ②) · 지난 실행의 값. 칸은 이 글자에서 시작한다 */
  초기글자?: 글자표;
  /** 미리 고를 대상 서버. 그 서비스에 없는 이름이면 고르지 않은 채로 연다 — 기본값은 없다 (SPEC §8.2) */
  초기서버?: string;
  /** 대상 서버 목록과 Slack 칸 여부가 여기 실려 온다 (SPEC §8.2 → §7) */
  service: ServiceRow | null;
  /** 한 건 창의 묶음 · 저장값 권한. 없으면 그 칸들을 그리지 않는다 */
  user?: User | null;
  /**
   * 걸었다가 서버가 거절한 사유 한 줄.
   *
   * **칸별이 아니다.** `POST /api/runs` 는 입력값을 명세로 검증하지 않아 `violations` 를 내지 않는다 —
   * 어느 칸인지 서버가 모르므로 지어내지 않고 준 말을 그대로 싣는다.
   * 여기 없으면 사유가 창 뒤에 깔려 사람은 「눌렀는데 아무 일도 안 일어난다」로 겪는다
   */
  사유?: string;
  /** 고른 것 중 무엇이 왜 빠졌는지. 조용히 줄어든 채로 걸지 않는다 */
  안내?: string;
  /** 실행을 걸어 놓고 응답을 기다리는 중. 최대 5000건을 만드는 동안 화면이 침묵하면 안 된다 */
  거는중?: boolean;
  onClose: () => void;
  /** 값을 고쳤다. 아까 거절당한 사유는 더 이상 지금 화면의 사실이 아니다 */
  on값고침?: () => void;
  /** 저장값을 바꿨다. 그 케이스를 새로 읽어 「저장값 · 누가 · 언제」를 맞춘다 */
  on다시읽기?: (tcId: string) => void;
  onRun: (요청: 실행요청) => void;
  /** 미리 고를 모바일 실행 위치. 다시 실행은 원래 실행이 돈 곳이고 그 밖은 서버 흉내다 (도메인/실행 §3.2 「모바일 웹 실행 위치」) */
  초기모바일?: 모바일위치;
  /** 실행 칸이 `trial` 이면 거짓 — 시험 실행만 하고 반복 · 알림은 기록이 남는 실행 몫이라 안 그린다. 모바일 웹 실행 위치는 시험 실행도 따른다 (도메인/인증 §3.5 「테스트 모드」 · 2026-11-05 WEB-F9-11) */
  정식?: boolean;
  /** 「실패 1건 다시 실행」의 원래 실행 — 정식 실행 시작 확인 창이 그 실행에 붙는지 읽는다 */
  원래실행?: number;
  /** 미리 고를 Device VISION 디바이스(serial). 다시 실행은 원래 실행에서 고른 디바이스다 (도메인/실행 §3.2 "멀티 디바이스 실행") */
  초기디바이스?: string[];
}

export function RunPickModal({ 케이스들, service, 초기글자, 초기서버, user, 사유, 안내, 거는중, onClose, on값고침, on다시읽기, onRun, 초기모바일, 정식 = true, 원래실행, 초기디바이스 }: Props) {
  const t = use말();
  const 언어 = use언어();
  // **기본값을 두지 않는다.** 안 고르면 빈 칸이 아니라 틀린 값이 증적에 남는다 (SPEC §8.2).
  // 여는 쪽이 준 서버(실패 다시 실행 — 그 실행의 서버)와 이 서비스에서 마지막에 고른 서버는 사람이 이미 고른 값이다. 서버가 하나뿐이면 고를 것이 없어 그것이다
  // 넘겨받은 서버가 서비스에서 지워졌으면 빈 칸이다 — 원래 실행과 다른 서버가 말없이 골라지면 안 된다
  const [env, setEnv] = useState(() =>
    초기서버 !== undefined
      ? service?.envs.some((it) => it.env === 초기서버) === true ? 초기서버 : ''
      : service === null ? '' : 마지막서버(service.prefix, service.envs),
  );
  const [repeat, setRepeat] = useState('1');
  const [mobileOn, setMobileOn] = useState<모바일위치>(초기모바일 ?? 'server');
  const [notifySlack, setNotifySlack] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [서버사유, set서버사유] = useState<string | null>(null);
  const { 상자, 첫오류로 } = use첫오류();
  // 칸 아래 사유를 언제 보일까. 치는 동안 빨간 글이 따라다니면 다 적기도 전에 틀렸다고 말한다
  const [오류보임, set오류보임] = useState(false);
  // 값 칸을 편 케이스(여러 건은 접힌 채 시작한다). 저절로 접지 않는다 — 고치는 도중 사유가 사라졌다고 칸이 닫히면 안 된다 (도메인/실행 §8.10)
  // 한 건 창은 편 채로 시작한다 — 고칠 값이 그것뿐이다
  const [펼친, set펼친] = useState<ReadonlySet<string>>(() => new Set(케이스들.length === 1 ? [케이스들[0]!.tcId] : []));
  const 뒤집기 = (tcId: string) => set펼친((전) => new Set(전.has(tcId) ? [...전].filter((it) => it !== tcId) : [...전, tcId]));

  /** 사람이 뭔가 손댔다. 방금 누른 것에 대한 답과 옛 사유를 함께 치운다 */
  function 손댐() {
    setNotice(null);
    set서버사유(null);
    on값고침?.();
  }

  const 값 = useRunPickValues(케이스들, 초기글자, 손댐);
  // 명세에 안 맞아 저장을 안 했다 — 걸기 전 검사와 같은 자리에 사유를 보인다
  const { 저장중, 저장 } = use입력값저장(값, on다시읽기, 저장실패, (틀린) => {
    set오류보임(true);
    set펼친((전) => new Set([...전, ...틀린]));
    setNotice(t('입력값이 명세와 맞지 않습니다.'));
    첫오류로();
  });
  // 창의 케이스는 한 서비스 것이다 (SPEC §7) — 권한은 맨 앞 케이스의 서비스로 본다
  const 저장된다 = 할수있나(user ?? null, 케이스서비스(케이스들[0]?.tcId ?? ''), '입력값저장');
  const 닫기 = use닫기묻기(값.안저장.length > 0, onClose, 저장된다 ? () => void 저장(값.안저장).then((됨) => { if (됨) onClose(); }) : undefined);
  const 한건 = 케이스들.length === 1 ? 케이스들[0]! : null;
  // 한 건 · 여러 건 모두 머리 줄 체크칸에서 끈 디바이스를 뺀다 — 거는 것 · 세는 것 · 보이는 줄이 모두 이것이다 (RunPickTabs · 도메인/실행 §8.16 ①)
  const 디바이스 = use디바이스고르기(케이스들);
  const 돌릴것 = 디바이스.돌릴것;
  // 다 끄면 표 자리에 사유를 두고 단추를 잠근다 — 누른 뒤 뜬 경고가 다시 켜도 남던 이전 버전을 걷었다 (§8.16 ① · 점검표 B9)
  const 다껐나 = 돌릴것.length === 0;

  // 보내는 값과 같은 규칙으로 센다. 소수를 그대로 세면 화면 건수와 실제 항목 수가 갈린다
  const 반복수 = Math.max(1, Math.floor(Number(repeat) || 1));
  // 서버가 한 건(SINGLE)으로 만드는 요청인가 — 같은 프로시저의 케이스 여럿도 한 건이다. Slack 알림 칸과 시작 확인의 붙는 곳이 이것을 본다
  const 한건실행 = 한건케이스(돌릴것, 반복수) !== null;
  const 건수 = 몇건(돌릴것, 반복수);
  const 너무많나 = 넘었나(건수);
  const [android, 모바일] = [안드로이드있나(돌릴것), 모바일있나(돌릴것)];
  // 「시험 실행」 — 기록 없이 한 건씩 차례로 (도메인/실행 §8.10)
  const 선택 = use디바이스(env, 돌릴것.filter((c) => c.자동포함 !== true).map((c) => c.tcId), 정식 && android, 초기디바이스);
  const 시험 = use여러건시험({ 케이스들: 돌릴것, 고친값: 값.고친값, env, mobileOn, 알림: setNotice });
  const { 줄, 빨갛나 } = 바닥한줄(t, { notice, 정식, 너무많나, 건수, 사유 });

  /** 서버가 칸별 사유를 주면 그 칸 아래에 붙인다. 아니면 창의 한 줄로 (SPEC §8.2) */
  function 저장실패(err: unknown, tcId?: string) {
    if (err instanceof ApiError && err.violations.length > 0) {
      set오류보임(false);
      값.set서버오류(messagesByKey(err.violations), tcId ?? null);
      // 여러 건 창은 값 칸이 접혀 있다 — 사유가 붙은 케이스를 편다
      if (tcId !== undefined) set펼친((전) => new Set([...전, tcId]));
      setNotice(t('입력값이 명세와 맞지 않습니다.'));
      첫오류로();
    } else {
      setNotice(message(err, 언어));
    }
  }

  /** 고친 칸이 명세와 맞나. 안 맞으면 칸 아래 사유를 보이고 거짓 — 실행 · 테스트 실행이 같은 검사를 거친다 (§8.10) */
  function 값이맞나(): boolean {
    set오류보임(true);
    if (Object.keys(값.오류).length === 0) return true;
    set펼친((전) => new Set([...전, ...Object.keys(값.오류)]));
    setNotice(t('입력값이 명세와 맞지 않습니다.'));
    첫오류로();
    return false;
  }

  /** 대상 서버를 골랐나. 버튼을 비활성화하지 않는다 — 누르면 서버 칸 아래에 사유를 보이고 그 칸으로 간다 (SPEC §8.2 · DESIGN.md) */
  function 서버골랐나(사유글: string): boolean {
    if (env !== '') return true;
    set서버사유(사유글);
    첫오류로();
    return false;
  }

  /** 「실행」 — 걸기 전에 시작 확인 창을 띄운다. 결과 창의 「재실행」도 같은 길이다 (§8.16 ② ④) */
  function 실행() {
    if (다껐나 || !값이맞나()) return;
    if (선택.막힘 !== null) return setNotice(t(선택.막힘)); // 멀티 디바이스 케이스에 1대 — 서버가 BAD_DEVICES 로 거절할 것을 먼저 막는다
    if (서버골랐나(t('대상 서버를 선택하세요. 리포트에는 어느 서버에서 실행했는지가 꼭 남아야 합니다.'))) 시험.정식묻기();
  }

  function 건다() {
    시험.확인닫기();
    // 완료 창에서 걸었어도 값 창으로 돌아간다 — 「실행을 시작하는 중」과 거절 사유는 값 창 바닥에 뜬다
    시험.값으로();
    onRun({
      env,
      // 화면이 세는 것과 같은 값을 보낸다. 소수를 그대로 보내면 서버의 z.number().int() 가 400 을 낸다
      repeat: 반복수,
      notifySlack,
      items: 실행항목(돌릴것.filter((c) => c.자동포함 !== true), 값.고친값),
      ...(모바일 ? { mobileOn } : {}),
      ...(선택.보임 && 선택.고른.length > 0 ? { devices: 선택.고른 } : {}),
    });
  }

  return (
    <Modal
      제목={시험.보기 !== 'edit' ? 시험제목(t, 시험) : t(정식 ? '케이스 {건수}건 실행' : '케이스 {건수}건 시험 실행', { 건수: 다껐나 ? 케이스들.length : 돌릴것.length })}
      onClose={닫기.요청}
      on닫기단추={닫기.닫기단추}
      틀={시험.보기 === 'edit' ? '준비' : 시험.보기 === 'running' ? '실행 중' : '결과'}
      바깥눌러닫기={false}
      버튼={
        // 고친 값을 두고 닫으려 하면 어느 단계든 바닥이 묻는다 — 시험 실행 중 · 결과에서 × 를 눌렀는데 아무 일도 없던 것을 막는다
        닫기.묻나 ? 닫기.줄 : 시험.보기 !== 'edit' ? <시험바닥 시험={시험} 케이스들={돌릴것} 정식={정식} on실행={실행} on닫기={닫기.요청} /> : (
        <>
          {/* 반복 · 알림은 바닥 왼쪽이다 (§8.16 ① · 시안 A) */}
          {!정식 ? null : (
            <반복과알림
              repeat={repeat}
              on반복={(값) => { 손댐(); setRepeat(값); }}
              slack칸={service?.hasSlackWebhook === true}
              한건한번={한건실행}
              notifySlack={notifySlack} onSlack={setNotifySlack}
            />
          )}
          {/* 사유도 건수도 말풍선이 아니라 화면 줄이다. 오류는 실패 글자색(--fail-text)으로 적는다 (DESIGN.md 원칙 1 오류 예외) */}
          <span className="note" role="status" style={빨갛나 ? { color: 'var(--fail-text)' } : undefined}>
            {줄}
          </span>
          <button className="btn ghost" onClick={닫기.요청}>
            {t('취소')}
          </button>
          <실행버튼들
            on시험={() => { if (값이맞나() && 서버골랐나(t('시험 실행할 대상 서버를 선택하세요.'))) 시험.누름(); }}
            on실행={실행}
            다껐나={다껐나}
            실행막힘={너무많나}
            거는중={거는중 === true}
            정식={정식}
          />
        </>
        )
      }
    >
      {시험.확인 === null ? null : (
        <시작확인 종류={시험.확인} 케이스들={시험.확인할것} env={env} 반복수={시험.확인 === 'trial' ? 1 : 반복수}
          slack={service?.hasSlackWebhook === true && !한건실행 ? notifySlack : null}
          mobileOn={모바일 ? mobileOn : null} 원래실행={원래실행} 디바이스글={시험.확인 === 'formal' && 선택.보임 ? 디바이스요약(t, 선택) : null} onClose={시험.확인닫기} on시작={시험.확인 === 'trial' ? 시험.시작 : 건다} />
      )}
      <중단확인 시험={시험} />
      {시험.보기 !== 'edit' ? <시험화면 시험={시험} 케이스들={돌릴것} env={env} 앱={service?.name ?? ''} /> : (
      // 첫 오류 칸을 찾는 범위다. 창 본문의 배치는 그대로 둔다
      <div ref={상자} style={{ display: 'contents' }}>
      <머리줄 디바이스={디바이스} service={service} env={env} 서버사유={서버사유} on서버={(값) => { 손댐(); setEnv(값); }}
        mobileOn={mobileOn} on모바일={(값) => { 손댐(); setMobileOn(값); }} />
      <RunLocation android={android} 앱종류={service?.kind} 게임플랫폼={service?.gamePlatform} 디바이스={선택.보임 ? <디바이스창 선택={선택} /> : null} />
      {한건 === null ? null : <한건머리 케이스={한건} />}

      {/* 고른 것이 왜 줄었는지. 제목의 건수만 보면 어디서 사라졌는지 아무 데도 안 적힌다 */}
      {안내 === undefined ? null : <div className="mnote">{안내}</div>}
      <프로시저안내 케이스들={돌릴것} />

      {/* 여기만 스크롤한다. 머리와 바닥은 고정이다 (SPEC §8.10). 열은 TC ID · 케이스명 · 디바이스 · 입력값 넷이다 (§8.16 ① · 점검표 D4) */}
      {다껐나 ? (
        <p className="picked picked-none" role="status">{t('실행할 디바이스를 하나 이상 선택하세요')}</p>
      ) : (
      <div className="picked">
        <div className="prow prow-head" aria-hidden="true">
          <span>{t('TC ID')}</span>
          <span>{t('케이스명')}</span>
          <span>{t('디바이스')}</span>
          <span>{t('입력값')}</span>
        </div>
        {돌릴것.map((c, 자리) => {
          const 칸 = 값.칸들.get(c.tcId);
          // 자동 포함 줄은 서버가 저장값으로 채우므로 값 칸을 펴지 않는다
          const 값수 = c.자동포함 === true ? 0 : (칸?.params.length ?? 0) + (칸?.expected.length ?? 0);
          // 돈 디바이스 칸에만 남긴다 — 시험 뒤 디바이스를 바꾸면 끈 디바이스의 결과는 걷는다 (도메인/실행 §8.16 ① · 점검표 B5)
          // 「Windows」로 접은 케이스는 패드 값 칸도 그 케이스 것이다 — 시험은 선언 값마다 돈다
          const 시험줄 = 시험.줄들[c.tcId]?.filter((칸) => c.platforms.includes(칸.platform) || (c.platforms.includes('windows') && PC항목인가(칸.platform)));
          const 폈나 = 펼친.has(c.tcId);

          return (
            <div key={c.tcId} className={폈나 && 값수 > 0 ? 'prow-wrap open' : 'prow-wrap'}>
              <케이스줄 c={c} 머리={c.procId != null && 돌릴것[자리 - 1]?.procId !== c.procId} 시험줄={시험줄} 값수={값수} 칸있나={(칸?.params.length ?? 0) + (칸?.expected.length ?? 0) > 0} 폈나={폈나} on접기={() => 뒤집기(c.tcId)} />
              {한건 !== null ? <시험절차 칸들={시험줄} /> : null}
              {값수 === 0 || 칸 === undefined ? null : (
                <div className={폈나 ? 'prow-edit open' : 'prow-edit'}>
                  {/* 한 건 · 여러 건 · 앱 창 모두 같은 두 칸 격자다 */}
                  <div className="prow-vals">
                    {(['params', 'expected'] as const).map((쪽) => 칸[쪽].length === 0 ? null : (
                      <Form key={쪽} idPrefix={`${쪽 === 'params' ? 'p' : 'e'}-${c.tcId}`} fields={칸[쪽]} text={값.글자of(c.tcId, 쪽)}
                        errors={값.칸오류(c.tcId, 쪽, 오류보임)} onChange={값.고치기(c.tcId, 쪽)} />
                    ))}
                  </div>
                  <출처줄 케이스={c} 상태={값.출처(c.tcId)} 저장된다={저장된다} 저장중={저장중}
                    on저장={() => void 저장([c.tcId])} on되돌리기={() => 값.되돌리기(c.tcId)} />
                  {한건 === null ? null : (
                    <저장한값줄
                      케이스={한건}
                      user={user ?? null}
                      값={값.저장할값(c.tcId)}
                      on불러오기={(글자) => 값.불러오기(c.tcId, 글자)}
                      on다시읽기={() => { 값.저장잊기(c.tcId); on다시읽기?.(c.tcId); }}
                      on실패={저장실패}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}
      </div>)}
    </Modal>
  );
}
