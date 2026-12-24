// 작성 에이전트. **화면이 세운 대기줄을 집어** 작업방에서 `claude -p` 로 tpx-author 를 돌리고, 맥이 직접 초안 PR 을 낸다.
// 껍데기(한 건 처리·머지·공용 손)는 authoring-run.ts · authoring-merge.ts · authoring-io.ts 에 있다. 이 파일은 순수 함수와 켜기·줄 돌기다.
// **기본은 서버의 `author` 컨테이너가 돌린다** (2026-09-23, apps/authoring/ · SPEC 도메인/작성 §3.6).
// 맥에서 같은 스크립트를 돌리는 길은 개발용 대체다 — 처음엔 서버에 Claude·GitHub 토큰을 안 심으려고 맥에서 돌렸다.
//
// **스스로 병합을 판단하지 않는다.** 사람이 화면에서 머지를 누르면 그것이 줄에 서고,
// 맥은 그 요청을 집어 초안을 풀고 CI 가 Pass 일 때 병합할 뿐이다 (docs/spec/도메인/작성.md §3.6).
// 사람 게이트는 사라진 것이 아니라 **자리를 옮겼다.**
//
// ★ 2026-09-22 — **기획서 경로를 인자로 받던 진입 방식을 없앴다** (docs/SETUP.md §8).
// 그 길은 admin 을 아예 안 불러 **로그인을 지나지 않았다** — §3.5 가 러너 포트를 닫으며
// 막은 뒷길과 같은 성질이다. 이제 들어오는 길은 화면뿐이고, 맥은 계정의 토큰으로 집어 간다.
//
// **비밀번호 대신 에이전트 토큰을 든다** (2026-09-23) — 켤 때마다 치던 비밀번호가 허들이었다.
// 토큰은 계정에 묶인 두 번째 열쇠이고 맥이 부르는 통로만 연다 (authoring-token.ts · SPEC 도메인/인증 §7).

import { existsSync, readFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { type 설정, type 설정자리, admin주소, 기다렸다다시인가, 선행검사, 주소안전한가, 집은것인가 } from './authoring-rules.js';
import { 보관훑기 } from './authoring-keeping.js';
import { 계정들, 동시상한, 바탕거부사유, 챗봇상한, 펀QA담당읽기, 호스트환경 } from './authoring-copy.js';
import { 남은챗봇폴더치우기, 도는질문수, 챗봇자리돌기 } from './authoring-chat.js';
import { 거절처리, 멈춤, 보고손만들기, 부른다, 자리들, 친다, 판정기만들기 } from './authoring-io.js';
import { 모델설정, 버전뽑기, 업데이트인자, 업데이트할까, 점검통과 } from './authoring-model.js';
import { 멈춘것닫기 } from './authoring-closing.js';
import { 성능일돌기 } from './authoring-perf.js';
import { 수정한건처리 } from './authoring-bugfix.js';
import { 수정일인가 } from './authoring-bugfix-prompt.js';
import { 초안한건처리 } from './authoring-draft.js';
import { 초안일인가 } from './authoring-draft-prompt.js';
import { 노트한건처리 } from './authoring-note.js';
import { 닫을PR처리, 수정PR상태처리 } from './authoring-pr-close.js';
import { 노트일인가 } from './authoring-note-prompt.js';
import { type 판, 한건처리 } from './authoring-run.js';
import { 탐색일인가, 탐색한건처리 } from './authoring-xt-run.js';
import { 도는일들, 반영줄들, 자리놓을까 } from './authoring-lanes.js';
import { type 서비스설정, 건설정, 나풀기, 새줄보기, 토큰고르기, 토큰모양인가, 토큰묻기, 토큰읽기, 토큰자리, 토큰저장 } from './authoring-token.js';

// ── 껍데기 ────────────────────────────────────────────────────────────
// 여기부터는 I/O 다. 판단은 전부 위의 순수 함수에 있고 검사도 거기 붙어 있다.
// `scripts/run-scheduled.ts` 와 같은 모양이다.

/**
 * CLI 가 읽는 설정 파일을 **전부** 읽는다. 없거나 깨졌으면 건너뛴다 —
 * 못 읽는 파일 때문에 멈추면 쓸 수가 없고, 환경변수 쪽이 따로 막는다.
 */
function 설정들읽기(): 설정자리[] {
  const 자리들: [string, string][] = [
    ['사용자', join(homedir(), '.claude', 'settings.json')],
    ['사용자 local', join(homedir(), '.claude', 'settings.local.json')],
    ['프로젝트', join('.claude', 'settings.json')],
    ['프로젝트 local', join('.claude', 'settings.local.json')],
  ];

  const 모은것: 설정자리[] = [];
  for (const [어디, 경로] of 자리들) {
    if (!existsSync(경로)) continue;
    try {
      모은것.push({ 어디, 값: JSON.parse(readFileSync(경로, 'utf8')) as 설정 });
    } catch {
      // 깨진 설정은 건너뛴다
    }
  }
  return 모은것;
}

const 쉬는시간 = 5000;

/** 동시 상한 · 자리 계정 · 최신화 판을 켤 때 한 번 본다. root 인데 자식 uid 가 비면 여기서 멈춘다 */
export function 켤때검사(env: NodeJS.ProcessEnv) {
  const 상한 = 동시상한(env);
  if (typeof 상한 !== 'number') return 상한;
  const 몫 = 펀QA담당읽기(env);
  if (typeof 몫 !== 'string') return 몫;
  // Scout 는 fun QA 를 뺀 에이전트가 맡는다 — 두 곳에서 받으면 메모리 상한 밖의 claude 가 더 뜬다
  const 챗봇 = 몫 === 'only' ? 0 : 챗봇상한(env);
  if (typeof 챗봇 !== 'number') return 챗봇;
  const 계정 = 계정들(env, 상한, process.getuid?.() ?? -1, 챗봇);
  if (계정 !== null && '이유' in 계정) return 계정;
  if (env.AUTHORING_CLAUDE_AUTOUPDATE === '1' && 업데이트인자(env.AUTHORING_CLAUDE_VERSION) === null) {
    return { 이유: `AUTHORING_CLAUDE_VERSION(${env.AUTHORING_CLAUDE_VERSION}) 은 stable · latest · x.y.z 중 하나다` };
  }
  return { 상한, 챗봇, 계정, 몫 };
}

/**
 * 대기줄을 돌린다. **사람이 켜서 터미널에 띄워 두는 프로그램**이다 (숨은 데몬이 아니다) —
 * 한도를 얼마나 쓰는지와 지금 무엇을 하는지가 눈에 보여야 한다.
 */
async function 돈다(): Promise<number> {
  const 막힘 = 선행검사({ env: process.env, 설정들: 설정들읽기() });
  if (막힘 !== null) {
    console.error(`[거부] ${막힘}`);
    return 1;
  }

  const 주소 = admin주소(process.env);
  const 안전하지않음 = 주소안전한가(주소);
  if (안전하지않음 !== null) {
    console.error(`[거부] ${안전하지않음}`);
    return 1;
  }

  // 켤 때 한 번 읽는다 — 틀린 값으로 매 건 claude 를 띄워 실패시키느니 여기서 멈춘다
  const 모델 = 모델설정(process.env);
  if ('이유' in 모델) {
    console.error(`[거부] ${모델.이유}`);
    return 1;
  }
  console.log(`[작성] 모델 ${모델.model} · effort ${모델.effort} · 예비 ${모델.fallback ?? '없음'}`);
  const 켜기 = 켤때검사(process.env);
  if ('이유' in 켜기) {
    console.error(`[거부] ${켜기.이유}`);
    return 1;
  }
  if (process.env.AUTHORING_CLAUDE_AUTOUPDATE === '1') 클로드최신화(process.env.AUTHORING_CLAUDE_VERSION);

  // 서버 컨테이너는 .env 의 토큰, 맥은 처음 한 번 묻고 홈 아래 파일에 둔다 (SPEC 도메인/인증 §7). 계정 이름은 서버가 알려 준다
  const 자리 = 토큰자리(homedir());
  let 토큰: string;
  let 어디: '환경' | '파일' | '입력';
  let 나: string;
  let 서비스들: string[];
  let 설정표: Record<string, 서비스설정>;
  try {
    const 고른것 = 토큰고르기(process.env, 토큰읽기(자리));
    토큰 = 고른것?.토큰 ?? (await 토큰묻기());
    어디 = 고른것?.어디 ?? '입력';
    if (!토큰모양인가(토큰)) throw new Error('에이전트 토큰 모양이 아니다 (tpa_ 로 시작한다). 설정 화면에서 복사한 값을 넣어라.');
    const 답 = await 부른다(주소, 토큰, '/auth/me');
    const 풀린것 = 나풀기(답.몸);
    if (typeof 풀린것 === 'string') throw new Error(풀린것);
    ({ username: 나, 서비스들, 설정표 } = 풀린것);
    // 서버가 받아 준 뒤에만 저장한다 — 틀린 값을 파일에 남기면 다음에 켤 때도 같은 자리에서 막힌다
    if (어디 === '입력') 토큰저장(자리, 토큰);
  } catch (err) {
    // 거절돼도 파일을 지우지 않는다 — 주소를 잘못 준 것만으로 멀쩡한 토큰이 사라지면 안 된다
    console.error(`[거부] ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
  console.log(`[작성] ${주소} 에 ${나} 로 붙었다. 토큰은 ${어디 === '환경' ? 'AUTHORING_AGENT_TOKEN' : 자리} 에서 왔다.`);

  if (서비스들.length === 0) {
    console.error('[거부] 이 계정에 배정된 서비스가 없다. 설정 화면에서 배정해라.');
    return 1;
  }

  // 맥이 꺼져 끊긴 요청은 아무도 안 끝낸다. 집기 전에 내 것만 닫는다 (게이트 1 결정)
  try {
    await 멈춘것닫기(주소, 토큰, 서비스들, 나, 켜기.몫);
  } catch (err) {
    console.error(`[멈춤] ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }

  // 자식이 돌기 전에 읽어 둔다 — 맥에서는 자식이 이 파일을 쓸 수 있다
  const 판정 = 판정기만들기(join(process.cwd(), '.claude', 'scripts', 'cases-only.mjs'));
  const 원천 = process.cwd();
  const 원격 = 친다('git', ['remote', 'get-url', 'origin'], 원천);
  if (!원격.ok) {
    console.error(`[거부] 서버 저장소의 origin 주소를 못 읽었다: ${원격.이유}`);
    return 1;
  }
  const 바탕 = process.env.AUTHORING_WORK_DIR || join(tmpdir(), 'authoring-work');
  const 바탕거부 = 바탕거부사유(바탕, 켜기.계정 !== null);
  if (바탕거부 !== null) {
    console.error(`[거부] ${바탕거부}`);
    return 1;
  }
  // 챗봇 자리 폴더는 AUTHORING_WORK_DIR 아래에만 생긴다(폴더만들기). 비었으면 맥 대체 실행이라 공용 임시를 훑지 않는다
  if (process.env.AUTHORING_WORK_DIR) 남은챗봇폴더치우기(바탕);
  // 멈춘것닫기 뒤에 — 꺼지며 끊긴 건이 STOPPED 로 닫혀야 그 폴더를 남긴다. 7일·폐기로 풀린 것은 한 시간마다 치운다 (작성 §7 「이어하기」)
  const 훑기 = () => 보관훑기(바탕, 주소, 토큰, 켜기.계정?.자식[0] ?? null);
  await 훑기();
  setInterval(() => void 훑기().catch((err: unknown) => console.error(`[정리] 보관 훑기 실패: ${String(err)}`)), 3_600_000).unref();
  const 판: 판 = {
    판정,
    모델,
    바탕,
    게임바탕: process.env.AUTHORING_GAME_SHARED_DIR || 바탕,
    원천,
    원격주소: 원격.낸것.trim(),
    계정: 켜기.계정,
    호스트로:
      켜기.계정 === null
        ? {}
        : {
            ...켜기.계정.호스트,
            env: 호스트환경(process.env),
          },
  };

  const 자동최신화 = process.env.AUTHORING_CLAUDE_AUTOUPDATE === '1';
  // 켤 때 이미 올렸으면 그 시각부터 센다 — 아니면 첫 줄이 곧바로 한 번 더 올려 10분까지 모든 줄이 선다
  let 마지막최신화: number | null = 자동최신화 ? Date.now() : null;
  const 표 = 자리들(켜기.상한);
  const 쉬기 = () => new Promise((resolve) => setTimeout(resolve, 쉬는시간));
  const 닫기본때 = new Map<string, number>();
  const 집기조건 = 켜기.몫 === '' ? '' : `&funQa=${켜기.몫}`;

  const 일들 = 도는일들(async (err, 서비스) => {
    const 글 = err instanceof Error ? err.message : String(err);
    // 거절이면 그 애플리케이션만의 일인지 가린다. 토큰 · 계정 문제면 여기서 전체가 중단된다
    if (글.includes('서버가 거절했다')) {
      if ((await 거절처리(주소, 토큰, 서비스, 글)) === '전체') return;
      남긴줄.add(서비스);
    }
    console.error(`[작성] ${서비스} 건 처리 중 오류: ${글}`);
  });
  /** 지금 줄이 열려 있는 애플리케이션 · 지금 처리 중인 요청 번호 */
  const 도는줄 = new Set(서비스들);
  const 도는건 = new Set<number>();
  /** 거절로 빠져 RUNNING 이 남은 건이 있는 애플리케이션 — 다시 집을 수 있게 되면 닫는다. 줄이 닫혔다 열리기 전에 되돌린 경우도 여기서 닫힌다 */
  const 남긴줄 = new Set<string>();
  const 반영줄 = 반영줄들(60_000, () => 멈춤.이유 !== null);

  /**
   * 서비스 하나의 줄. **자리를 먼저 잡고 나서 가져간다** — 가져간 채 자리를 기다리면 단계 글 없이 30분이 지나 「응답 없음」으로 보인다.
   * 작성·재실행·고치기는 같은 서비스도 나란히 돈다(동시 상한이 막는다). 반영은 서비스마다 차례로 돈다 — 보류 값을 적는 반영만 자리를 계속 쓴다
   * (작성 §3.6 「★ 반영 때 겹침 검사」)
   */
  const 줄돌기 = async (서비스: string): Promise<void> => {
    let 앞거절 = false;
    while (멈춤.이유 === null) {
      // 도는 claude(Scout 자식 포함)가 없을 때만 판을 바꾼다. 동기라 도는 동안 다른 줄도 안 집는다 — 그것이 잠금이다
      if (자동최신화 && 업데이트할까(Date.now(), 마지막최신화, 표.도는수() + 도는질문수())) {
        클로드최신화(process.env.AUTHORING_CLAUDE_VERSION);
        마지막최신화 = Date.now();
      }
      const 자리번호 = await 표.잡기();
      // 자리를 기다리는 동안 다른 줄이 거절을 받았으면 손을 뗀다. 그 행은 다음에 켤 때 멈춘 것으로 닫힌다
      if (멈춤.이유 !== null) {
        표.놓기(자리번호);
        return;
      }
      let 집었나 = false;
      let 자리넘김 = false;
      try {
        const 답 = await 부른다(주소, 토큰, `/authoring/requests/claim?service=${encodeURIComponent(서비스)}${집기조건}`, {
          method: 'POST',
        });
        앞거절 = false;
        // **「204 가 아니면 집은 것」으로 가르지 않는다.** 500 의 오류 본문이
        // 집은 한 건으로 통과하면 빈 기획서로 claude 를 끝없이 돌린다
        if (집은것인가(답.status, 답.몸)) {
          const 것 = 답.몸;
          집었나 = true;
          const 놓나 = 자리놓을까(것);
          console.log(`[작성] ${서비스} 의 ${것.id}번을 집었다 (${것.kind}${놓나 ? '' : ` · 자리 ${자리번호}`}).`);
          const 처리 = async (쓸자리: number) => {
            // 노트 고치기는 테스트 저장소도 PR 도 없다 — 서비스 설정도 안 읽는다
            if (노트일인가(것)) {
              await 노트한건처리(주소, 토큰, 서비스, 것, 판, 쓸자리);
              console.log(`[작성] ${것.id}번을 끝냈다.`);
              return;
            }
            // PRD 초안도 테스트 저장소 · PR 이 없다 — 애플리케이션 종류만 보고 웹이면 화면을 연다 (도메인/BTS 「PRD 초안 → 결정 필요」)
            if (초안일인가(것)) {
              await 초안한건처리(주소, 토큰, 서비스, 것, 판, 쓸자리, 설정표[서비스]);
              console.log(`[작성] ${것.id}번을 끝냈다.`);
              return;
            }
            // 수정 AI 는 대상 코드 저장소를 따로 받는다 — 테스트 저장소 · 서비스 설정을 안 쓴다 (도메인/BTS 「수정 AI」)
            if (수정일인가(것)) {
              await 수정한건처리(주소, 토큰, 서비스, 것, 판, 쓸자리);
              console.log(`[작성] ${것.id}번을 끝냈다.`);
              return;
            }
            // 탐색은 케이스도 PR 도 없다. 목표마다 PC 에서 플레이하고 기록만 보낸다 (도메인/탐색적테스트 §3.18)
            if (탐색일인가(것)) {
              await 탐색한건처리(주소, 토큰, 서비스, 것, 판, 쓸자리, 설정표[서비스]);
              console.log(`[작성] ${것.id}번을 끝냈다.`);
              return;
            }
            // 훑지 않을 경로는 건마다 me 를 다시 읽는다 — 설정을 바꾸면 다음 건부터 먹는다. 못 읽으면 켤 때 것 (도메인/인증 §7 · #153)
            await 한건처리(주소, 토큰, 서비스, 것, 판, 쓸자리, 건설정(await 부른다(주소, 토큰, '/auth/me').then((답) => 답.몸, () => null), 서비스, 설정표[서비스]));
            console.log(`[작성] ${것.id}번을 끝냈다.`);
          };
          자리넘김 = true;
          도는건.add(것.id);
          const 걸기 = (일: Promise<unknown>) => 일들.더하기(일.finally(() => 도는건.delete(것.id)), 서비스);
          if (것.kind === 'MERGE') {
            // 반영은 보류가 있든 없든 서비스마다 한 줄이다 — 같은 main 으로 비교하는 둘이 함께 통과하면 안 된다.
            // 보류 값을 적는 반영은 케이스를 돌리므로 줄 차례가 온 뒤 자리를 다시 잡는다
            표.놓기(자리번호);
            const 손 = 보고손만들기(주소, 토큰, 서비스, 것.id);
            걸기(
              반영줄.걸기(서비스, () => 손.단계('앞 반영을 기다리는 중'), async () => {
                if (놓나) return 처리(-1);
                const 시계 = setInterval(() => void 손.단계('자리를 기다리는 중').catch(() => undefined), 60_000);
                const 내자리 = await 표.잡기().finally(() => clearInterval(시계));
                try {
                  await 처리(내자리);
                } finally {
                  표.놓기(내자리);
                }
              }),
            );
          } else {
            걸기(처리(자리번호).finally(() => 표.놓기(자리번호)));
          }
        } else if (기다렸다다시인가(답.status)) {
          console.error(`[기다림] ${서비스} 집기가 ${답.status} 를 냈다. 잠시 뒤 다시 묻는다.`);
        }
        if (남긴줄.has(서비스)) {
          await 멈춘것닫기(주소, 토큰, [서비스], 나, 켜기.몫, 도는건);
          남긴줄.delete(서비스);
        }
      } catch (err) {
        const 글 = err instanceof Error ? err.message : String(err);
        // **거절만 끝낸다.** 애플리케이션 하나만 빠진 거절이면 이 줄만 닫고, 토큰 · 계정 문제면 전체를 중단한다
        const 거절 = 글.includes('서버가 거절했다');
        const 범위 = 거절 ? await 거절처리(주소, 토큰, 서비스, 글, 앞거절) : '모름';
        앞거절 = 거절;
        if (범위 !== '모름') {
          if (!자리넘김) 표.놓기(자리번호);
          if (범위 === '줄') {
            console.error(`[작성] ${서비스} 가 맡은 목록에서 빠져 이 줄만 닫는다 (비활성 · 배정 해제 · 작성 권한 해제).`);
            // 다시 맡으면 새줄보기가 1분 안에 다시 연다
            도는줄.delete(서비스);
          }
          return;
        }
        // 연결이 끊긴 것은 서버가 다시 뜨는 중일 수 있다. **여기서 죽으면
        // 사람이 와서 다시 켤 때까지 아무도 못 되살린다**
        console.error(`[기다림] ${서비스}: ${글}`);
      }
      if (!자리넘김) 표.놓기(자리번호);
      // 거둔 롤백 되돌림 PR 을 1분에 한 번 닫고 수정 AI PR 의 병합 · 닫힘을 적는다 — 줄이 늘 바빠도 돌게, 쉴 때마다 묻지는 않게. 깨져도 줄은 돈다(거절도 에이전트를 세우지 않는다)
      if (켜기.몫 !== 'only' && Date.now() - (닫기본때.get(서비스) ?? 0) >= 60_000) {
        닫기본때.set(서비스, Date.now());
        await 닫을PR처리(서비스, (길, 옵션) => 부른다(주소, 토큰, 길, 옵션), (인자) => 친다('gh', 인자, 원천)).catch((err: unknown) => console.error(`[작성] ${서비스} 닫을 PR: ${String(err)}`));
        await 수정PR상태처리(서비스, (길, 옵션) => 부른다(주소, 토큰, 길, 옵션), (인자) => 친다('gh', 인자, 원천)).catch((err: unknown) => console.error(`[작성] ${서비스} 수정 PR 상태: ${String(err)}`));
      }
      if (!집었나) await 쉬기();
    }
  };

  console.log(`[작성] 줄을 본다: ${서비스들.join(' · ')} · 동시에 ${켜기.상한}건 · Scout 자리 ${켜기.챗봇}${{ '': '', only: ' · fun QA 측정과 탐색만', none: ' · fun QA 측정과 탐색 빼고' }[켜기.몫]} — 멈추려면 Ctrl+C.`);
  새줄보기(
    () => 부른다(주소, 토큰, '/auth/me').then((답) => 답.몸),
    도는줄,
    (서비스, 설정) => {
      설정표[서비스] = 설정;
      console.log(`[작성] 새로 맡은 ${서비스} 줄을 본다.`);
      // 켤 때처럼 내 것으로 멈춘 채인 요청부터 닫는다 — 배정이 빠졌다 돌아온 애플리케이션에 남았을 수 있다
      const 줄 = 멈춘것닫기(주소, 토큰, [서비스], 나, 켜기.몫, 도는건).then(() => 줄돌기(서비스));
      일들.더하기(줄, 서비스);
      return 줄;
    },
    () => 멈춤.이유 !== null,
  );
  // Scout 자리는 작성 자리 · 성능 AI 일과 따로 돈다. 프로젝트를 가리지 않고 가져간다 (도메인/챗봇 §3.14 결정 17)
  const 챗봇자리들 = Array.from({ length: 켜기.챗봇 }, (_, j) => 챗봇자리돌기(주소, 토큰, j, 켜기.계정?.챗봇[j] ?? null));
  await Promise.all([...서비스들.map(줄돌기), ...(켜기.몫 === 'only' ? [] : [성능일돌기(주소, 토큰)]), ...챗봇자리들]);
  await 일들.다기다리기();
  console.error(`[멈춤] ${멈춤.이유}`);
  return 1;
}

/**
 * Claude CLI 를 받아 올리고 점검한다. 설치는 됐는데 우리가 쓰는 깃발이 사라진 판이면 **직전 판으로 되돌린다** —
 * 격리의 한 축인 `--disallowedTools` 가 조용히 풀리면 안 된다 (2026-09-24 계획 검토). 실패해도 에이전트는 돈다
 */
function 클로드최신화(판값: string | undefined): void {
  const 인자 = 업데이트인자(판값);
  if (인자 === null) return;
  const 전 = 버전뽑기(친다('claude', ['--version'], '/').낸것);
  const 받기 = 친다('npm', 인자, '/', undefined, 600_000);
  if (!받기.ok) {
    console.error(`[최신화] 못 받았다 — ${전 ?? '현재 버전'} 그대로 돈다: ${받기.이유}`);
    return;
  }
  const 후 = 버전뽑기(친다('claude', ['--version'], '/').낸것);
  const 도움말 = 친다('claude', ['--help'], '/');
  if (후 !== null && 도움말.ok && 점검통과(도움말.낸것)) {
    console.log(`[최신화] Claude CLI ${전 ?? '?'} → ${후}`);
    return;
  }
  console.error(`[최신화] ${후 ?? '새 버전'} 이 점검을 못 넘었다 — ${전 ?? '?'} 로 되돌린다`);
  if (전 !== null) 친다('npm', ['install', '-g', `@anthropic-ai/claude-code@${전}`], '/', undefined, 600_000);
}

// 검사가 이 파일을 import 할 때는 껍데기가 돌면 안 된다.
// 파일 이름으로 가르지 않는다 — 작업방 이름이 `authoring-agent` 라 그 방식은 조용히 틀린다
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void 돈다().then((코드) => process.exit(코드));
}
