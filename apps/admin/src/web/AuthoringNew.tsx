// 새 작성 마법사 — 가운데 창에서 가이드 → 작성 방법 → 자료 → 대상 서버 → 디바이스 → 확인을 한 단계씩 넘기고 작성을 요청한다
// (도메인/작성 §3.6 · §7 「자료」 · 2026-11-11 사용자 시안 WizardB). 이전 버전은 오른쪽 서랍 한 폼에 칸이 다 있어 무엇부터 채울지 몰랐다
//
// **경로가 아니라 파일 자체를 올린다.** 맥은 다른 기계라 이 서버의 파일 경로를 못 읽는다.
// 작성 시작은 세 걸음이다 — 만들기(DRAFT) → 파일마다 올리기 → 줄에 세우기. 다 올리기 전에 줄에 서면 맥이 집어 가서 빈 것을 보고 실패한다

import { useState } from 'react';

import { api, ApiError, type EnvRow, type 패드, type 앱종류 } from './api.js';
import { ApiDocFields, useApiDocs } from './AuthoringNewApi.js';
import { 가이드저장다음, 작성시작 } from './AuthoringNewConfirm.js';
import { 디바이스단계, 디바이스상한, type 고른디바이스 } from './AuthoringNewDevices.js';
import { 맵인원칸, use펀QA선택, 펀QA요약줄 } from './AuthoringNewFunQaPick.js';
import { 빌드없음말, 패드칸, type PC게임 } from './AuthoringNewPads.js';
import { 단계띠, 단계머리, 방법칸, 서버칸, 파일칸, 확인요약, 확인칸, type 단계, type 방법 } from './AuthoringNewSteps.js';
import { 거절묶음, 자료상한, 요청오류말, 피그마거절말, 가이드까닭 } from './authoringNewText.js';
import { GuideBody, useGuideEdit } from './GuideBody.js';
import { 구획들 } from './GuideSection.js';
import { use말, use언어 } from './i18n.js';
import { 종류 } from './kind.js';
import { 떠나기상자 } from './leaveGuard.js';
import { Modal } from './Modal.js';
import { Failed, Loading } from './ui.js';

export { 가이드받는종류, 거절사유, 받는종류 } from './authoringNewText.js';

export function AuthoringNew({
  service,
  envs = [],
  운영자 = false,
  피그마토큰 = true,
  serviceId,
  앱종류,
  pc,
  on넣었다,
  onClose = () => undefined,
}: {
  service: string;
  /** 이 애플리케이션의 번호. 있으면 API 종류인지 물어 API 문서 칸으로 바꾼다. 없으면 화면 폼이다 */
  serviceId?: number;
  /** 띠의 서비스가 가진 대상 서버. 계정 여부는 모른다 — `/auth/me` 에는 안 온다 (도메인/인증 §7) */
  envs?: EnvRow[];
  /** 설정 메뉴를 볼 수 있는 사람(admin). 아니면 「관리자에게 요청하세요」로 안내한다 */
  운영자?: boolean;
  /** 서비스에 피그마 토큰이 있나. 없는데 주소를 적으면 알리고 보내기를 막는다 — 보내도 서버가 거절한다. 모르면(옛 응답) 막지 않는다 (도메인/인증 §7) */
  피그마토큰?: boolean;
  /** Android 앱 · 게임은 대조가 화면 읽기로 바뀌고 시작 주소가 없다 (도메인/러너 §5.2 종류 표) */
  앱종류?: 앱종류;
  /** PC 게임이면 지원 패드 체크 · Windows 빌드. 아니면 undefined */
  pc?: PC게임;
  /** 줄에 세운 요청 번호. 목록이 시작 모달을 연다 */
  on넣었다: (id: number) => void;
  onClose?: () => void;
}) {
  const t = use말();
  const 언어 = use언어();
  const 줄 = 종류(앱종류);
  // 가이드는 마법사가 열린 동안 한 벌을 든다 — 단계를 오가도 고치던 글이 남는다 (2026-11-11 사용자 「작성 전에 가이드 먼저」)
  const 가이드 = useGuideEdit(service);
  const [빈가이드, set빈가이드] = useState<boolean | null>(null);
  // 처음 읽었을 때 비었는지로 칸 모양을 정한다 — 파일을 첨부해 버전이 생겨도 쓰던 칸이 읽기로 바뀌지 않게
  if (빈가이드 === null && 가이드.now !== null) set빈가이드(가이드.now.version === 0);
  const [칸, set칸] = useState(0);
  const [고른방법, set고른방법] = useState<방법 | null>(null);
  const [파일들, set파일들] = useState<File[]>([]);
  const [피그마, set피그마] = useState('');
  const [고른서버, set고른서버] = useState<string | null>(null);
  const [시작주소, set시작주소] = useState('');
  const [보내는중, set보내는중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  const 문서 = useApiDocs(serviceId);
  const api모드 = 문서.버전들 !== null;
  const [고른판, set고른판] = useState<number | null>(null);
  const [패드들, set패드들] = useState<패드[]>(pc?.패드 ?? []);
  const [고른펀QA, set고른펀QA] = useState(false);
  const 펀QA고름 = use펀QA선택(service, 앱종류 === 'GAME');
  const 펀QA = 앱종류 === 'GAME' && 고른펀QA && 펀QA고름.가능;
  const [디바이스들, set디바이스들] = useState<고른디바이스[]>([]);

  // API 애플리케이션은 화면이 없다 — 대조도 피그마도 없다 (도메인/작성 §7).
  // 「실서비스 서버」 표시는 /auth/me 에 안 와서 거를 수 없다 — 대신 기본값을 기준 서버(보통 stg)로 둔다. 실서비스를 고르면 서버가 BAD_ENV 로 막는다
  const 기본서버 = api모드 && 문서.기준서버 !== null && envs.some((it) => it.env === 문서.기준서버) ? 문서.기준서버 : (envs[0]?.env ?? null);
  // 고른 값이 지금 서비스의 목록에 있을 때만 쓴다 — 띠에서 서비스를 바꿔도 옛 서비스에서 고른 서버를 보내지 않게 (2026-09-26 검사)
  const 서버 = envs.some((it) => it.env === 고른서버) ? 고른서버 : 기본서버;
  const 판 = 문서.버전들?.some((v) => v.version === 고른판) === true ? 고른판 : (문서.버전들?.[0]?.version ?? null);
  // 웹은 크롤러, Android 앱은 appium-cli, 게임은 창 훑기가 훑는다 (도메인/작성 §7 AUTHOR · §3.6 「앱 · 게임 역방향」)
  const 대조칸 = !api모드 && 줄.대조 !== null;
  const 방법값: 방법 = 대조칸 ? (고른방법 ?? 'prd') : 'prd';
  const 대조 = 대조칸 && !펀QA && 방법값 !== 'prd';
  // 「화면을 훑어서」 · fun QA 는 자료 없이 간다 — 앞 단계에서 넣어 둔 파일이 있어도 싣지 않는다
  const 자료없음 = 방법값 === 'screen' || 펀QA;
  // Android 앱 · 모바일 게임만 작성에 쓸 디바이스를 고른다. PC 게임은 VISION PC 한 대 · fun QA 는 나눠 돌릴 케이스가 없다 (§3.6 "★ 멀티 디바이스")
  const 디바이스고름 = 대조칸 && 줄.대조 === 'app' && pc === undefined && !펀QA;
  const 보낼파일 = 자료없음 ? [] : 파일들;
  const 주소들 = (api모드 || 자료없음 ? '' : 피그마)
    .split('\n')
    .map((it) => it.trim())
    .filter((it) => it !== '');
  const 주소 = 시작주소.trim();

  const 단계들: 단계[] = [
    'guide',
    ...(대조칸 ? (['method'] as const) : []),
    ...(펀QA ? (['pick'] as const) : []),
    ...(자료없음 ? [] : (['material'] as const)),
    // 방법을 고르기 전에도 대상 서버 칸을 보여 둔다 — 고르는 순간 단계 수가 바뀌면 막대가 흔들린다. 「기획서로」를 고르면 빠진다
    ...(대조칸 && 고른방법 !== 'prd' && !펀QA ? (['server'] as const) : []),
    ...(디바이스고름 ? (['device'] as const) : []),
    'confirm',
  ];
  const 지금 = Math.min(칸, 단계들.length - 1);
  const 단계 = 단계들[지금]!;

  const 거절 = 거절묶음(보낼파일);
  // API 요청은 만들 때 서버가 API 문서 자료 한 행을 먼저 붙인다 — 그 한 칸도 상한에 센다 (도메인/작성 §7 「자료」)
  const 너무많다 = 보낼파일.length + 주소들.length + (api모드 ? 1 : 0) > 자료상한;
  const 토큰없는주소 = !피그마토큰 && 주소들.length > 0; // 칸은 잠그지 않고 적었을 때만 알린다 — 늘 뜨던 빨간 글이 피그마 없는 게임에 오류로 읽혔다 (GAME-F2-17)

  /** 그 단계에서 「다음」을 막는 까닭. 서버가 거절할 것을 그 칸이 있는 단계에서 먼저 짚는다 */
  function 막는이유(s: 단계): string | null {
    switch (s) {
      case 'guide':
        // API 애플리케이션인지 알아야 다음 단계가 정해진다 — 모른 채 넘기면 단계 띠가 바뀌며 엉뚱한 단계에 선다
        if (문서.대기) return t('불러오는 중입니다');
        return 가이드.바뀜 && 빈가이드 === false ? t('수정 중인 가이드를 저장하거나 취소하세요') : null;
      case 'method':
        return 고른방법 === null && !펀QA ? t('작성 방식을 선택하세요') : null;
      case 'pick': return 펀QA고름.맵들.length === 0 || 펀QA고름.인원들.length === 0 ? t('맵과 인원을 하나 이상 선택해야 다음으로 넘어갈 수 있습니다') : null;
      case 'material':
        if (문서.대기) return t('불러오는 중입니다');
        if (거절.size > 0 || 너무많다 || 토큰없는주소) return t('첨부한 자료를 확인하세요');
        if (api모드) return 판 === null || 서버 === null ? t('API 문서 버전과 대상 서버를 선택하세요') : null;
        return 보낼파일.length === 0 && 주소들.length === 0 ? t('PRD 파일 또는 피그마 주소를 1건 이상 입력하세요') : null;
      case 'server':
        return 서버 === null ? t('대상 서버를 선택하세요') : null;
      case 'device':
        return 디바이스들.length > 디바이스상한 ? t('디바이스는 {수}대까지 선택할 수 있습니다', { 수: 디바이스상한 }) : null;
      case 'confirm':
        return pc?.빌드 === null ? t(빌드없음말) : null;
    }
  }
  const 막힘 = 막는이유(단계);
  const 못보낸다 = 단계들.some((s) => 막는이유(s) !== null);

  const 사유 = (err: unknown) => 요청오류말(err, 운영자, 줄.대조 === 'app', t, 언어);

  async function 보낸다() {
    if (못보낸다 || 보내는중) return;
    set보내는중(true);
    set오류(null);
    let id: number;
    try {
      // 대조가 아니면 역방향 칸을 아예 싣지 않는다 — 서버는 대조 아닌 요청의 env·startUrl 을 거절한다
      const 역방향 =
        대조 && 서버 !== null ? { compare: true as const, env: 서버, ...(주소 === '' || 줄.대조 !== 'web' ? {} : { startUrl: 주소 }) } : {};
      ({ id } = await api.createAuthoringRequest(
        service,
        펀QA
          ? { kind: 'AUTHOR', params: { funQa: true, maps: 펀QA고름.맵들, players: 펀QA고름.인원들 } }
          : api모드 && 판 !== null && 서버 !== null
            ? { kind: 'AUTHOR', figma: [], apiDoc: 판, env: 서버 }
            : { kind: 'AUTHOR', figma: 주소들, ...역방향, ...(pc === undefined ? {} : { gamePads: 패드들 }), ...(디바이스고름 && 디바이스들.length > 0 ? { params: { devices: 디바이스들.map((d) => d.serial) } } : {}) },
      ));
    } catch (err) {
      set오류(사유(err));
      set보내는중(false);
      return;
    }
    // 여기서부터 실패하면 DRAFT 가 남는다. 이어 올리기는 안 만들었다 — 새로 넣으라고만 한다 (§7 「자료」)
    let 올리는: File | null = null;
    try {
      for (const 파일 of 보낼파일) {
        올리는 = 파일;
        await api.uploadAuthoringAsset(service, id, 파일);
      }
      올리는 = null;
      await api.submitAuthoringRequest(service, id);
    } catch (err) {
      const 어디 = 올리는 === null ? 사유(err) : `${올리는.name} — ${사유(err)}`;
      // 자료를 못 올린 요청은 삭제한다 — 남겨 두면 목록에 「자료 업로드 중」으로 영영 남는다 (점검 11.6).
      // 줄에 세우기(올리는 === null)에서 난 실패는 삭제하지 않는다 — 응답만 끊기고 서버는 세웠을 수 있다(코드 검토).
      // 서버 막기(AUTHORING_OPEN)는 안 세웠다고 확실히 답한 것이라 삭제한다 (도메인/작성 §3.6 「서버 막기」).
      // 삭제도 실패하면 그 줄을 손으로 삭제하라고 덧붙인다 — 삼키면 왜 줄이 남았는지 모른다
      const 안섰다 = 올리는 !== null || (err instanceof ApiError && err.code === 'AUTHORING_OPEN');
      const 남은줄 = !안섰다
        ? ''
        : await api.discardAuthoring(service, id).then(
            () => '',
            () => ` ${t('목록에 남은 요청은 삭제하세요')}`,
          );
      set오류(`${t('요청을 접수하지 못했습니다. 다시 요청하세요')} (${어디})${남은줄}`);
      set보내는중(false);
      return;
    }
    set파일들([]);
    set피그마('');
    set시작주소('');
    set보내는중(false);
    on넣었다(id);
  }

  const 앞으로 = () => {
    set오류(null);
    set칸(지금 + 1);
  };
  const 닫기 = () => {
    if (!보내는중) onClose();
  };
  const 한번에 = 빈가이드 === true;

  const 자료 = 자료없음 ? undefined : { 파일들: 보낼파일.map((f) => f.name), 피그마수: 주소들.length };
  const 요약서버 = (대조 || api모드) && 서버 !== null ? (대조 && 줄.대조 === 'web' && 주소 !== '' ? `${서버} · ${주소}` : 서버) : null;
  const { 요약, 할일 } = 확인요약({ 가이드버전: 가이드.now?.version ?? 0, 가이드이름: t(줄.가이드), 패드: pc === undefined || 펀QA ? undefined : 패드들, funQa: 펀QA, 펀QA줄: 펀QA ? 펀QA요약줄(펀QA고름, t) : undefined, 대조칸: 대조칸 && !펀QA, 방법값, API판: api모드 ? 판 : undefined, 자료, 서버: 요약서버, 디바이스: 디바이스고름 ? 디바이스들.map((d) => d.이름) : undefined, t });
  // 확인 단계에서 시작이 꺼졌으면 앞 단계의 까닭을 보인다 — 말없이 꺼져 있으면 무엇을 고칠지 모른다
  const 첫막힘 = 단계들.map(막는이유).find((이유) => 이유 !== null) ?? null;

  const 버튼 =
    단계 === 'guide' && 한번에 ? (
      <>
        {/* 적은 글이 있으면 「나중에 쓰기」를 끈다 — 눌렀다면 저장 안 된 글이 말없이 사라진다. 비우면 다시 켜진다.
            API 문서를 읽는 동안은 둘 다 끈다 — 다음 단계가 정해지지 않았다 (위 막는이유 'guide') */}
        <button className="btn ghost wiz-new-left" type="button" onClick={닫기}>
          {t('취소')}
        </button>
        <span className="wiz-new-why">{t(가이드까닭(문서.대기, 가이드.바뀜))}</span>
        <button className="btn ghost" type="button" disabled={가이드.busy || 가이드.바뀜 || 문서.대기} onClick={앞으로}>
          {t('건너뛰기')}
        </button>
        <가이드저장다음 바뀜={가이드.바뀜} busy={가이드.busy} 대기={문서.대기} on저장={() => void 가이드.저장(구획들).then((ok) => ok && 앞으로())} />
      </>
    ) : (
      <>
        {(단계 === 'confirm' ? 첫막힘 : 막힘) === null ? null : <span className="wiz-new-why">{단계 === 'confirm' ? 첫막힘 : 막힘}</span>}
        <button className="btn ghost" type="button" disabled={보내는중} onClick={지금 === 0 ? 닫기 : () => set칸(지금 - 1)}>
          {지금 === 0 ? t('취소') : t('이전')}
        </button>
        {단계 === 'confirm' ? (
          <작성시작 못보낸다={못보낸다} 보내는중={보내는중} on보낸다={() => void 보낸다()} />
        ) : (
          <button className="btn" type="button" disabled={막힘 !== null} onClick={앞으로}>
            {t('다음')}
          </button>
        )}
      </>
    );

  return (
    <Modal 제목={t('새 작성')} onClose={닫기} 바깥눌러닫기={false} 버튼={버튼}>
      <div className="wiz-new">
        <단계띠 단계들={단계들} 지금={지금} />
        {단계 === 'guide' ? (
          <>
            <단계머리
              제목={t(한번에 ? '애플리케이션 정보 입력' : '가이드 확인')}
              설명={t('AI 가 케이스를 작성할 때 참고하는 정보입니다. 기대 결과의 근거로는 쓰지 않습니다')}
            />
            {/* 가이드 위에 둔다 — 가이드 세 칸 아래면 스크롤해야 보여 체크를 지나친다 */}
            {pc === undefined ? null : <패드칸 pc={pc} 고른={패드들} on고름={set패드들} disabled={보내는중} />}
            {가이드.오류 !== null ? <Failed error={가이드.오류} /> : 가이드.now === null ? <Loading /> : <GuideBody service={service} 가이드={가이드} 쓰나 예={줄.가이드예} 한번에={한번에} />}
          </>
        ) : 단계 === 'method' ? (
          <방법칸 고른={고른방법} on고름={set고른방법} 화면읽기={줄.화면읽기} 종류={앱종류 === 'GAME' ? { funQa: 펀QA, on고름: set고른펀QA, 가능: 펀QA고름.가능 } : undefined} />
        ) : 단계 === 'pick' ? (
          <맵인원칸 선택={펀QA고름} />
        ) : 단계 === 'material' ? (
          <>
            <단계머리 제목={t(api모드 ? 'API 문서 · 자료 선택' : 'PRD · 디자인 첨부')} 설명={t('여러 파일을 함께 첨부할 수 있습니다')} />
            {문서.버전들 === null ? null : (
              <ApiDocFields 버전들={문서.버전들} 판={판} on판={set고른판} envs={envs} 서버={서버} on서버={set고른서버} 운영자={운영자} disabled={보내는중} />
            )}
            {문서.오류 === null ? null : <span className="error-text">{문서.오류}</span>}
            <파일칸 파일들={파일들} set파일들={set파일들} disabled={보내는중} />
            {api모드 ? null : (
              <label className="authoring-field">
                <span>{t('피그마 주소')}</span>
                <textarea className="mono" placeholder={t('한 줄에 하나씩')} value={피그마} rows={3} onChange={(e) => set피그마(e.target.value)} />
              </label>
            )}
            {토큰없는주소 ? <span className="error-text">{피그마거절말('NO_TOKEN', 운영자, t)}</span> : null}
            {[...거절].map(([이유, 이름들]) => (
              <span key={이유} className="error-text">
                {t(이유)} — {이름들.join(' · ')}
              </span>
            ))}
            {너무많다 ? <span className="error-text">{t('한 요청에 첨부할 수 있는 자료 수를 넘었습니다')}</span> : null}
          </>
        ) : 단계 === 'server' ? (
          <서버칸 envs={envs} 서버={서버} on서버={set고른서버} 웹={줄.대조 === 'web'} 화면만={방법값 === 'screen'} 시작주소={시작주소} on시작주소={set시작주소} 운영자={운영자} />
        ) : 단계 === 'device' ? (
          <디바이스단계 고른={디바이스들} on고름={set디바이스들} disabled={보내는중} />
        ) : (
          <확인칸 줄들={요약} 할일={할일} />
        )}
        {오류 === null ? null : <span className="error-text">{오류}</span>}
      </div>
      {/* 고른 방법이 보낼 값만 센다 — 「화면을 훑어서」로 바꾼 뒤의 파일처럼 안 보낼 값으로 묻지 않는다 */}
      <떠나기상자 막나={보낼파일.length > 0 || 주소들.length > 0 || (대조 && 줄.대조 === 'web' && 주소 !== '') || 가이드.바뀜} />
    </Modal>
  );
}
