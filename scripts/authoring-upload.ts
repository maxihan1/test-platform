// 자식이 끝난 사본을 올리는 껍데기 — 판정 → 커밋 → 다시 판정 → 파일 모양 → push → 초안 PR. 판단은 authoring-chain · authoring-status · authoring-copy 에 있다
// authoring-run.ts 가 300줄을 넘어 뗐다 (2026-09-24)

import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import type { 집은것 } from './authoring-rules.js';
import { 비밀번호들 } from './authoring-accounts.js';
import { PR만들기인자, PR찾기인자, PR본문고치기인자, 덮어쓸수없는이유, 한줄, 비밀섞였나, push실패, 커밋메시지, PR제목, 커밋뒤거부사유, 커밋수인자, 올린파일인자, 푸시거부사유, 푸시인자 } from './authoring-chain.js';
import { 바뀐파일들, 지운말, 치울새파일들 } from './authoring-status.js';
import { 끝검사 } from './authoring-gate3.js';
import { 디바이스실행셈 } from './authoring-device-runs.js';
import { 기준목록이름 } from './authoring-base-list.js';
import { 폰끝검사 } from './authoring-run3-game.js';
import { type 계정, type 사본, 사본환경, 파일거부사유 } from './authoring-copy.js';
import { 바뀐틀읽기, 산출물글상한, 산출물읽기, 화면만다덮음 } from './authoring-upload-reverse.js';
import { 저장본올리기 } from './authoring-screens-keep-io.js';
import { 기준화면지도, 다덮음사유, 바뀐화면줄 } from './authoring-covered.js';
import type { 원장 } from './authoring-ledger.js';
import { type 기준결정, tcId들 } from './authoring-ledger-check.js';
import { tcId별글, 다시쓸남음사유, 원장판정, 케이스없음사유 } from './authoring-ledger-verdict.js';
import { 설계막힘사유, 영역올리기판정 } from './authoring-upload-design.js';
import { 다시쓰기요청읽기, 삭제요청읽기 } from './authoring-apply-proc.js';
import { 케이스글들 } from './authoring-ledger-io.js';
import { type 셈재료, 커버리지싣는손 } from './authoring-coverage.js';
import { 거두며스캔, 보류목록, 보류싣는손 } from './authoring-held.js';
import { type 케이스재료, 바뀜풀기, 변경상태인자, 케이스싣는손 } from './authoring-cases.js';
import { 모양보기, 트리실제 } from './authoring-child.js';
import { type 자료, 자료출처, 화면만인가 } from './authoring-assets.js';
import { type 보고손, type 판정기, 다시하며, 친다 } from './authoring-io.js';
import { type 표시준비물, 표시올리기, 표시준비 } from './authoring-marking.js';
import { 거절로 } from './authoring-progress.js';
import { PR본문 } from './authoring-pr-body.js';
import { 돌려보기못읽음줄, 돌려보기싣는손, 받아들임거부사유, 세지않을보류, 숫자줄만들기, 연차수 } from './authoring-accept.js';
import { type 돌려보기결과, 돌려보기읽기 } from './authoring-trials.js';
import { 가림표케이스, 계정섞였나, 글모두, 사유거르기, 올리기전검사, 보낼차이, type 차이, 차이정리 } from './authoring-reverse.js';

/** 역방향일 때 올리기가 더 쓰는 것 (도메인/작성 §3.6 「★ 역방향」) */
export interface 역방향올리기 {
  주소기지: string;
  토큰: string;
  /** 자식 uid. 맥이면 null */
  자식: 계정 | null;
  /** 사람이 넣은 입력 자료 — 표시할 원본이다 (§3.6 표시) */
  입력자료: 자료[];
}

/** 자식이 거둬진 뒤에 부른다 — 살아 있는 자식이 있으면 아래 검사 뒤에 파일을 바꿔치기한다 */
export async function 올리기(
  자리: 사본,
  것: 집은것,
  서비스: string,
  판정: 판정기,
  기준: string,
  자식출력: string,
  원손: 보고손,
  역: 역방향올리기 | undefined,
  /** 게임은 끝 검사가 앱 경고 대신 폰 돌려 보기 줄을 싣는다 (도메인/게임 §3.10 「작성 — 한 바퀴」 6). 팜토큰은 서버가 앱 화면 응답으로 넘겨 자식 환경에 든 것이다. 뺄케이스는 테스트 수정 묶음이 PR 에서 빼 복원한 케이스와 맡지 않았고 이번에 한 번도 Pass 하지 못한 케이스라 받아들이는 기준에서 세지 않는다 (도메인/BTS §3.12 "테스트 수정 묶음" 6). 테스트수정은 묶음 작성이라 끝 검사가 최종 확인 · 3번 실행 경고를 싣지 않는다(같은 절 4). 디바이스는 디바이스를 쓰는 작성이라 받아들임 기준이 디바이스 실행 0건 · held 없이 안 돈 디바이스 케이스를 본다(작성-원장.md "디바이스에서 실행하지 못한 케이스") */
  원장재료: { 값: 원장 | { 없음: string }; 폴더: string; 자식: 계정 | null; 기준: 기준결정; 게임?: boolean; 디바이스?: boolean; 팜토큰?: string; 팜토큰들?: ReadonlySet<string>; 뺄케이스?: ReadonlySet<string>; 테스트수정?: boolean },
  단계표 = '',
  /** 표준 기획서 옮기기의 판 · 대조 줄 — 껍데기가 PR 을 만들기 전에 올리고 넘긴다 (§3.6 「★ 표준 기획서」 「옮기기」) */
  옮긴줄: string[] = [],
): Promise<void> {
  // 셈은 원장 대조 뒤에 선다 — 그 전의 끝내기에는 안 싣는다. 보류가 바깥이라 셈이 result.held 를 보고 보류를 센다 (§3.6 「★ 원장」)
  let 셈: 셈재료 | null = null;
  // 만든 케이스(result.cases)는 보류 스캔이 읽은 명세와 커밋 뒤에 서는 바뀐 파일 표로 센다 — 같은 스캔을 두 번 돌리지 않는다
  let 명세들: unknown[] | null = null;
  let 케이스자료: 케이스재료 | null = null;
  // 돌려 보기 기록을 센 것. 스캔 뒤에 서서 그 뒤의 DONE · 업로드 거절 끝내기에 result.trials 로 실린다 (작성-통로-에이전트 "result.trials")
  let 시도: 돌려보기결과 | null = null;
  const 손 = 돌려보기싣는손(
    보류싣는손(
      케이스싣는손(커버리지싣는손(원손, () => 셈), () => ({ 명세들, 재료: 케이스자료 })),
      () => 명세들,
    ),
    () => 시도,
  );
  const 깃 = 사본환경(자리);
  // 거절 이유는 화면과 이어받는 자식의 프롬프트로 간다 — 자식이 정한 파일 이름에 계정 원문이 섞일 수 있어 모두 거른다
  // 비밀번호는 일반 회원 · 역할 계정 전부다 — 반영 행도 역할 계정을 받는다 (§3.6 「★ 역할별 계정」)
  const 비밀 = 비밀번호들(것);
  const 거절 = (이유: string) => 거절로(사유거르기(이유, 비밀));
  const 트리에서 = (명령: string, 인자: string[]) => 친다(명령, 인자, 자리.트리, undefined, 120_000, { env: 깃 });

  await 손.단계('올리는 중');
  const 스캔 = await 거두며스캔(자리, 원장재료.자식, 원장재료.폴더); // 자식 코드를 실행한다 — 커밋 · 모든 검사보다 먼저 돌리고 다시 거둬 스캔이 바꾼 파일도 아래 검사를 다 거친다 (작성 §3.6 「케이스 0건」)
  // 못 읽으면 기준 4 · 5 를 건너뛴다. 건너뛴 것을 PR 머리에 적어 사람이 안다
  const 읽은시도 = 돌려보기읽기(자리.임시, 자리.트리);
  시도 = '이유' in 읽은시도 ? null : 읽은시도;
  // 자식이 tests · docs 밖에 새로 남긴 파일은 지우고 올린다 — 그 하나로 케이스 전부를 거절하지 않는다 (작성 §3.6 마무리)
  const 새것 = 트리에서('git', ['status', '--porcelain', '-z', '-uall']);
  const 지운것 = 새것.ok ? 치울새파일들(새것.낸것) : [];
  try {
    for (const f of 지운것) rmSync(join(자리.트리, f), { force: true });
  } catch (e) {
    await 손.끝내기(거절(`케이스 밖 새 파일을 못 지웠다: ${e instanceof Error ? e.message : String(e)}`));
    return;
  }
  const 알림 = 지운말(지운것);
  const 지운줄 = 알림 === null ? [] : [사유거르기(알림, 비밀)];
  if (지운줄.length > 0) console.log(`[작성] ${것.id}번 — ${지운줄[0]}`);
  // 역방향이면 이번에 본 화면 기록을 서버 저장본(DB · 저장소 밖)에 올린다 — 다음 작성은 바뀐 화면만 훑는다 (§3.6 「★ 역방향」 · PRD-F6-01). 게임은 창 기록을 게임올리기가 따로 올린다 (도메인/게임 §3.10 「창 훑기」).
  // 재사용 수 · 가장 오래된 날은 PR 본문 머리에도 싣는다 — 자식이 옮겨 적기를 빠뜨려도 사람이 본다
  const 저장 = 역 === undefined || 원장재료.게임 === true ? null : await 저장본올리기({ 주소기지: 역.주소기지, 토큰: 역.토큰, 번호: 것.id }, 자리.자료, 비밀);
  if (저장 !== null && '거절' in 저장) {
    await 손.끝내기(거절(저장.거절));
    return;
  }
  const 저장줄 = 저장 === null ? [] : [저장.줄];
  if (저장줄.length > 0) console.log(`[작성] ${것.id}번 — ${저장줄[0]}`);
  const 상태 = 트리에서('git', ['-c', 'core.quotePath=false', 'status', '--porcelain', '-uall']);
  if (!상태.ok) {
    await 손.끝내기(거절(`바뀐 파일을 못 읽었다: ${상태.이유}`));
    return;
  }
  const 파일들 = 바뀐파일들(상태.낸것);
  // 판정 규칙은 cases-only.mjs 가 정본이다. 켤 때 메모리에 고정한 버전을 쓴다 — 자식이 파일을 바꿔도 그대로다
  const 테스트만 = (목록: string[]) => 판정(목록, 기준, 자리.트리, 깃);
  const 거부 = 푸시거부사유(테스트만(파일들), 파일들);
  if (거부 !== null) {
    // 화면만인데 크롤러가 찾은 화면이 모두 PRD 에 있으면 올릴 것이 없는 게 맞다 — 올리기 거절(중단)이 아니라 이어서 작성할 것이 없는 실패다 (PRD-F6-03)
    const 다덮음 = 파일들.length === 0 && 역 !== undefined && 화면만인가(것, 역.입력자료) ? 화면만다덮음(자리.자료, 원장재료.게임 === true) : null;
    await 손.끝내기(다덮음 === null ? 거절(거부) : { status: 'FAILED', error: 다덮음사유(다덮음) });
    return;
  }

  for (const [인자, 설명] of [
    [['add', '--', ...파일들], '담기'],
    [['commit', '-m', 커밋메시지(자료출처(것), 서비스)], '커밋'],
  ] as const) {
    const r = 트리에서('git', [...인자]);
    if (!r.ok) {
      await 손.끝내기(거절(`${설명}가 실패했다: ${r.이유}`));
      return;
    }
  }

  // push 는 HEAD 라 자식이 몰래 만든 커밋까지 올라간다. 커밋한 뒤 진짜 main 과의 차이 전체를 다시 본다
  const 올린것 = 트리에서('git', 올린파일인자(기준));
  const 커밋수 = 트리에서('git', 커밋수인자(기준));
  const 전체 = 올린것.낸것.split('\n').filter((f) => f !== '');
  const 뒤거부 =
    올린것.ok && 커밋수.ok
      ? 커밋뒤거부사유(테스트만(전체), 전체, Number(커밋수.낸것.trim()))
      : '커밋한 뒤 차이를 못 읽었다';
  if (뒤거부 !== null) {
    await 손.끝내기(거절(뒤거부));
    return;
  }

  // 읽기 전에 모양을 본다 — 읽기는 링크를 따라가서, 자식이 /proc/1/environ 을 링크해 두면 토큰이 PR 본문에 실린다
  const 표 = join('docs', 'cases', `${서비스}.md`);
  const 모양거부 = 파일거부사유(
    [...new Set([...전체, 표])].map((f) => 모양보기(자리.트리, f)),
    트리실제(자리),
  );
  if (모양거부 !== null) {
    await 손.끝내기(거절(모양거부));
    return;
  }
  const 읽기 = (f: string) => (모양보기(자리.트리, f).종류 === '파일' ? readFileSync(join(자리.트리, f), 'utf8') : '');
  // 원장 대조 — 메모리의 원장 · 올릴 트리의 표와 케이스로 본다. 빠져도 거절하지 않고 셈과 PR 본문 머리에 남긴다 — 케이스 0건만 예외다 (§3.6 「★ 원장」, 2026-09-30 게이트 1)
  const 추적 = 트리에서('git', ['ls-files', '-z', '--', `tests/${원장재료.폴더}`]);
  if (!추적.ok) return void (await 손.끝내기(거절(`원장 대조용 케이스 목록을 못 읽었다: ${추적.이유}`)));
  const 글들 = 케이스글들(추적.낸것.split('\0'), 원장재료.폴더, 읽기);
  const 얼린 = 읽기(join('docs', 'cases', `${서비스}.design.json`));
  const 원장결과 = 원장판정(원장재료.값, 읽기(표), tcId들(글들), 원장재료.기준, tcId별글(글들), 얼린 === '' ? null : 얼린);
  // 여기부터의 끝내기(DONE · 올리기 거절)에 셈이 실린다
  const 원장값 = 원장재료.값;
  // 삭제 작성의 셈은 기준 버전으로 센 것이라 싣지 않는다 — 실으면 대시보드 커버리지가 아직 반영 안 된 요구를 뺀 숫자로 덮인다 (§3.6 「★ 테스트 프로시저 작성」 「삭제 작성 행」)
  셈 = 삭제요청읽기(것) !== undefined || 다시쓰기요청읽기(것) !== undefined ? null : '없음' in 원장값 ? { 없음: 원장값.없음 } : '대조' in 원장결과 ? { 대조: 원장결과.대조, 원장: 원장값 } : null;
  // 케이스 0건 · 넘긴 케이스 남음 · 바뀐 파일 목록 · 보류 스캔을 못 읽음은 push 전에 거절로 닫는다 — DONE 이면 PR 이 서고 작업 폴더가 지워진다 (§3.6 「★ 원장」 「케이스 0건」 · #15285)
  const 영건 = 케이스없음사유(원장결과, 글들.length) ?? 다시쓸남음사유(원장결과);
  if (영건 !== null) return void (await 손.끝내기(거절(영건)));
  // 설계 칸 빠짐 · 설계 형식 오류 · 커버리지 · 기법 어긋남은 올리지 않는다 — 경고만 달면 그대로 병합됐다 (§3.6 「AI 구조화 설계」 「올리기 판정」)
  const 설계막힘 = 설계막힘사유(원장결과);
  if (설계막힘 !== null) return void (await 손.끝내기(거절(설계막힘)));
  const 영역 = 영역올리기판정({ 영역번호: 원장재료.기준.칸재료?.영역번호 === true, 트리: 자리.트리, 서비스, 자료: 자리.자료, 기존: 것.caseAreas ?? [], 기준설계: 원장재료.기준.기준설계 ?? null });
  if (영역.막힘 !== null) return void (await 손.끝내기(거절(영역.막힘)));
  const 바뀜표 = 트리에서('git', 변경상태인자(기준));
  if (!바뀜표.ok) return void (await 손.끝내기(거절(`바뀐 파일 목록을 못 읽었다: ${바뀜표.이유}`)));
  if ('사유' in 스캔) return void (await 손.끝내기(거절(스캔.사유)));
  명세들 = 스캔;
  const 시도못읽음줄 = '이유' in 읽은시도 ? [돌려보기못읽음줄(읽은시도.이유)] : [];
  const 디바이스 = 원장재료.디바이스 === true && 원장재료.테스트수정 !== true ? 디바이스실행셈(자리.임시, 자리.트리, 원장재료.폴더, 전체, 원장재료.게임 === true ? '게임' : '앱') : null;
  const 받아들임 = 받아들임거부사유(시도, 자식출력, tcId들(글들), 세지않을보류(보류목록(스캔).map((b) => b.tcId), 연차수(자리.임시), 원장재료.뺄케이스), 디바이스);
  if (받아들임 !== null) return void (await 손.끝내기(거절(받아들임)));
  케이스자료 = { 바뀜: 바뀜풀기(바뀜표.낸것), 표글: 읽기(표), 접두사: 서비스, 읽기 };
  // 저장본이 바뀐 화면을 쓰는 기준 케이스와 그중 이번에 고친 것 — 자식 요약이 아니라 에이전트가 기준 SHA 로 센다 (§3.6 「바뀐 화면 — 닿는 케이스만 다시 본다」)
  // 바뀐 화면이 없으면 지도를 다시 세지 않는다. 못 셌으면 줄로 알린다 — 「바뀐 화면 없음」과 갈리게
  const 바뀐틀 = 역 === undefined ? null : 바뀐틀읽기(자리.자료, 원장재료.게임 === true);
  const 화면지도 = 바뀐틀 === null || 바뀐틀.size === 0 ? null : 기준화면지도({ 깃: (인자) => 트리에서('git', 인자), 기준, 서비스, 폴더: 원장재료.폴더 });
  const 바뀐줄 = 화면지도 === null || 바뀐틀 === null ? null : '이유' in 화면지도 ? `⚠️ 바뀐 화면 케이스를 못 셌다 — ${화면지도.이유}` : 바뀐화면줄(바뀐틀, 화면지도.케이스, new Set(전체));
  const 본문글 = PR본문({
    표경로: 표,
    표: 읽기(표),
    // 결과 요약은 자식이 마지막에 찍는다 (tpx-author 「결과 요약」). 셈은 자식 말이 아니라 에이전트가 센 것을 머리에 둔다
    // 폰 줄은 원장 줄보다 앞에 둔다 — 폰에서 안 돈 수가 20번째 줄에 묻혔다(#15744 · 457건 중 403건)
    요약: [...영역.줄, ...시도못읽음줄.map((줄) => 사유거르기(줄, 비밀)), ...폰끝검사(자리.임시, 자리.트리, 원장재료.폴더, 전체, 원장재료.게임 === true ? '게임' : '앱', 원장재료.테스트수정 === true, join(자리.자료, 기준목록이름)).map((줄) => 사유거르기(줄, 비밀)), 원장결과.머리글, 숫자줄만들기({ 깃: (인자) => 트리에서('git', 인자), 기준, 폴더: 원장재료.폴더, 바뀐: 전체, 읽기, 시도 }), ...옮긴줄, ...지운줄, ...저장줄, ...(바뀐줄 === null ? [] : [사유거르기(바뀐줄, 비밀)]), ...끝검사(자리.임시, 자리.트리, 원장재료.폴더, 전체, 원장재료.테스트수정 === true).map((줄) => 사유거르기(줄, 비밀)), '', ...자식출력.trim().split('\n').slice(-40)].join('\n'),
    단계: 단계표,
  });
  // 사유에 토큰을 싣지 않는다 — 사유는 화면과 서버 기록에 남는다
  // 팜 토큰도 자식 환경에 있다(PLATFORM_APPIUM_TOKEN — 서버가 준 대신 PAT, 없으면 이 컨테이너 것 · 러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」). 저장소가 공개라 올라가면 그대로 공개된다
  const 올릴글 = [본문글, ...전체.map(읽기)];
  const 섞인것 = 비밀섞였나(올릴글, 것.figmaToken) ? '피그마 토큰' : [원장재료.팜토큰, process.env.PLATFORM_APPIUM_TOKEN, ...(원장재료.팜토큰들 ?? [])].some((t) => 비밀섞였나(올릴글, t)) ? 'Device VISION 토큰' : null;
  if (섞인것 !== null) {
    await 손.끝내기(거절(`올릴 파일이나 PR 본문에 ${섞인것}이 들어 있다 — 올리지 않는다`));
    return;
  }
  // 역방향 — push 전에 올릴 글 전부(케이스·PR 본문·차이)에서 테스트 계정 비밀번호를 찾는다 (§3.6 「남는 한계」).
  // 반영 행도 계정을 받아 자식이 케이스에 적을 수 있다 — 비밀번호를 받았으면 늘 본다. 차이 파일은 대조만 쓴다 (§3.6 「★ 역할별 계정」)
  let 역결과: { diffs: 차이[]; 표시: 표시준비물 | null; 남길말: string[] } | null = null;
  if (비밀.length > 0) {
    const 차이파일 = 것.target === undefined ? { 몸: null } : 산출물읽기(자리, 'diffs.json', 산출물글상한);
    if ('사유' in 차이파일) {
      await 손.끝내기(거절(차이파일.사유));
      return;
    }
    const 차이글 = 차이파일.몸?.toString('utf8') ?? null;
    // 먼저 가린 원문이 케이스에 가림표로 남았으면 이어가는 자식이 비밀값 자리로 고치게 거절한다 (2026-09-29 검사)
    const 가림남음 = 가림표케이스(전체.map((f) => ({ 경로: f, 글: 읽기(f) })));
    if (가림남음 !== null) return void (await 손.끝내기(거절(가림남음)));
    const 샘 = 올리기전검사({ 케이스: 전체.map(읽기), PR본문: 본문글, 차이: 차이글 }, 비밀);
    // 날 글자만 보면 JSON 이스케이프가 따옴표·역슬래시 든 비밀번호를 가린다 — 서버로 갈 푼 값에서도 찾는다 (finish 전 검사)
    const 정리 = 차이정리(차이글);
    const diffs = 'diffs' in 정리 ? 정리.diffs : [];
    // 원본 표시도 여기서 만들어 검사한다 — 올릴 사본에서 새는 것을 PR 뒤에 알면 명세대로 올리기 거절로 못 끝낸다.
    // 원본 파일은 자료를 가진 요청에서 받는다 — 재실행은 원본 요청이다(자기 번호로 받으면 404)
    const 표시 = 역 === undefined ? null : await 표시준비(역, 자료출처(것), 서비스, 역.입력자료, 것.figmaToken, diffs, 비밀);
    const 샌것 = 표시 !== null && '누설' in 표시;
    if (샘 !== null || 계정섞였나(글모두(diffs), 비밀) || 샌것) {
      await 손.끝내기(거절('올릴 것에 테스트 계정 비밀번호가 들어 있다 — 올리지 않는다'));
      return;
    }
    역결과 = {
      diffs,
      표시: 표시 !== null && !('누설' in 표시) ? 표시 : null,
      남길말: '사유' in 정리 ? [정리.사유] : [],
    };
  }

  // 훅은 안 돈다(사본환경) — 트리의 훅은 자식이 쓴 것이다. 같은 검사(타입·K 규칙)는 CI 의 가벼운 길이 한다
  // 요청 하나에 브랜치 하나(author-<뿌리>) — 사람이 올린 커밋이 머리에 있으면 덮어쓰지 않는다 (§7 「실행 기록」)
  const 올림 = await 다시하며('push', () => {
    const 남의것 = 덮어쓸수없는이유(트리에서, 자료출처(것));
    if (남의것 !== null) return 남의것;
    const r = 트리에서('git', 푸시인자(자료출처(것)));
    return r.ok ? { 값: true } : push실패(r);
  });
  if ('이유' in 올림) {
    await 손.끝내기(거절(사유거르기(`push 가 실패했다: ${올림.이유}`, 비밀)));
    return;
  }

  // 재시도 전에 먼저 찾는다 — 만들기가 GitHub 에선 됐는데 답만 잃었으면 또 만들면 PR 이 둘이 된다
  const PR = await 다시하며('PR 만들기', () => {
    const 있나 = 트리에서('gh', PR찾기인자(자료출처(것)));
    const 있는것 = 있나.ok ? (JSON.parse(있나.낸것 || '[]') as { url: string }[])[0]?.url : undefined;
    if (있는것 !== undefined) {
      if (!트리에서('gh', PR본문고치기인자(있는것, 본문글)).ok) console.error(`[작성] ${것.id}번 PR 본문을 못 고쳤다 — 옛 본문이 남는다`);
      return { 값: 있는것 };
    }
    const r = 트리에서('gh', PR만들기인자(자료출처(것), PR제목(자료출처(것), 서비스, 것.params), 본문글));
    const 주소 = r.낸것.trim().split('\n').pop() ?? '';
    return r.ok && 주소.startsWith('https://') ? { 값: 주소 } : { 이유: r.이유 || 'PR 주소가 안 찍혔다' };
  });
  if ('이유' in PR) {
    await 손.끝내기(거절(사유거르기(`PR 을 못 만들었다: ${PR.이유}`, 비밀)));
    return;
  }
  if (역결과 === null || 역 === undefined) {
    await 손.끝내기({ status: 'DONE', prUrl: PR.값 });
    return;
  }

  // 케이스 PR 은 섰다. 여기부터의 실패는 요청을 실패시키지 않고 이유만 남긴다 (2026-09-26 게이트 1).
  // **던지는 것도 잡는다** — 안 잡으면 `닫으며` 가 FAILED 로 닫아 PR 주소와 차이 목록을 잃는다 (2026-09-26 검사)
  const 남길말 = [...역결과.남길말];
  const 거절이면던진다 = (err: unknown) => {
    // 거절(401·403)은 다시 던진다 — 줄 돌기가 그걸 보고 멈춘다. 끝내기도 같은 거절을 받는다
    if (err instanceof Error && err.message.includes('서버가 거절했다')) throw err;
  };
  let 표시된 = 역결과.diffs;
  try {
    if (역결과.표시 !== null) {
      await 손.단계('원본에 차이를 표시하는 중');
      표시된 = await 표시올리기(역, 것.id, 서비스, 역결과.표시, 것.figmaToken, 역결과.diffs, 비밀);
    }
  } catch (err) {
    거절이면던진다(err);
    const 사유 = `원본에 표시하다 멈췄다: ${한줄(err)}`;
    남길말.push(사유);
    표시된 = 역결과.diffs.map((d) => ({ ...d, marked: false, markError: 사유거르기(사유, 비밀) }));
  }
  await 손.끝내기({
    status: 'DONE',
    prUrl: PR.값,
    result: { diffs: 보낼차이(표시된) },
    ...(남길말.length === 0 ? {} : { error: 사유거르기(남길말.join(' · '), 비밀) }),
  });
}
