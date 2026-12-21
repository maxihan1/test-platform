// 케이스 품질을 숫자로 센다 — 작성을 나눠 맡긴 뒤 품질이 떨어졌는지 사람 손 없이 비교하려고 (SPEC 도메인/작성 §3.6)

import { CSS개수, 공용부품인가 } from '../apps/admin/src/catalog/cssLocator.js';
import { 프로시저값읽기 } from './authoring-proc-pieces.js';

export interface 파일글 {
  경로: string;
  글: string;
}

export interface 품질 {
  케이스: number;
  /** 케이스가 든 프로시저 파일 수 — 케이스 수 옆에 같이 적는다 */
  프로시저: number;
  /** 케이스마다 `verify(` 수의 평균 — 프로시저 안 케이스는 그 케이스 구간의 것만 */
  판정평균: number;
  /** 준비가 있는 케이스 가운데 `blocker: true` 판정이 하나라도 있는 비율 — 준비 단계마다 화면이 맞는지 확인했나 */
  전제확인비율: number;
  /** 전제가 없거나 비회원 · 로그아웃 상태뿐이라 확인할 준비가 없는 케이스 — 비율에서 뺀다 (2026-10-04) */
  준비없음: number;
  /** 공용 부품(components · helpers) 밖에서 CSS · XPath 로 찾은 locator 수 — 역할 · 라벨보다 쉽게 깨진다 */
  밖CSS: number;
  /** 둘 이상의 파일(케이스 · 도우미)에 같은 이름으로 만든 맨 위 함수 — 묶음마다 따로 만든 흔적(MKT 11208 은 가입 · 탈퇴 도우미가 55개 파일 ·
   * PR #442 는 보조 넷의 임시 도우미를 helpers 파일 넷으로 옮겨 상점사기 등이 두 파일에 있었다 — GAME-F2-16) */
  겹친도우미: string[];
}

const 케이스파일 = /\.spec\.ts$/;
// 준비할 것이 없는 상태 문구 — 단어 포함이 아니라 문구 그대로 비교한다(「홈 화면이 열려 있다 · 비회원이다」는 준비가 있다)
const 준비없는상태 = new Set(['비회원이다', '로그아웃 상태다']);
// 따옴표 단위로 읽는다 — 글 안의 `]` · 다른 따옴표에 잘리지 않게. 목록이 아닌 전제(상수 참조)는 모르니 준비가 있는 것으로 본다
const 문자열 = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/y;
const 전제목록 = (글: string): string[] => {
  const 자리 = /precondition:\s*/.exec(글);
  if (자리 === null) return [];
  let i = 자리.index + 자리[0].length;
  if (글[i] !== '[') return ['?'];
  const 목록: string[] = [];
  for (i++; i < 글.length; ) {
    if (/[\s,]/.test(글[i]!)) { i++; continue; }
    if (글[i] === ']') break;
    문자열.lastIndex = i;
    const m = 문자열.exec(글);
    if (m === null) return ['?'];
    목록.push((m[1] ?? m[2] ?? m[3] ?? '').trim());
    i = 문자열.lastIndex;
  }
  return 목록;
};
// 맨 위(들여 쓰지 않은) 정의만 — 클래스 메서드는 안 센다. 형 인자(`읽기<T extends A<B>>(` · `= <T>(`)도 받는다
const 도우미 = /^(?:export\s+)?(?:async\s+function\s+|function\s+|const\s+)([\p{L}_$][\p{L}\p{N}_$]*)\s*(?:<.*?>\s*)?(?:\(|=\s*(?:async\s*)?(?:<.*?>\s*)?\()/gmu;
// 옮기지 않은 임시 도우미는 따로 ⚠️ 한 줄이 짚는다(남은임시도우미) — 옮기는 공용 도우미와 겹친 것으로 또 세지 않는다
const 임시도우미 = /(^|\/)(components|helpers)\/draft-[^/]*\.ts$/;

/** 케이스 하나를 세는 재료 — 프로시저 안 케이스는 판정은 케이스 구간, 전제 확인은 그 케이스의 준비 구간까지, 전제는 프로시저 것과 케이스 것을 같이 본다 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기」) */
interface 셀케이스 {
  판정글: string;
  준비글: string;
  전제: string[];
}

export function 품질숫자(파일들: 파일글[]): 품질 {
  let 프로시저 = 0;
  const 케이스들 = 파일들
    .filter((f) => 케이스파일.test(f.경로))
    .flatMap((f): 셀케이스[] => {
      // 글자를 먼저 봐 옛 형태 파일은 구문 분석을 안 한다
      const 프 = /\bdefineProcedure\s*\(/.test(f.글) ? 프로시저값읽기(f.글) : null;
      if (프 === null) return [{ 판정글: f.글, 준비글: f.글, 전제: 전제목록(f.글) }];
      프로시저 += 1;
      return 프.조각.map((c) => ({ 판정글: c.프로시저?.구간글 ?? c.글, 준비글: c.글, 전제: [...프.전제, ...전제목록(c.글)] }));
    });
  const 판정수 = 케이스들.reduce((n, c) => n + (c.판정글.match(/\bverify\(/g)?.length ?? 0), 0);
  const 준비있음 = 케이스들.filter((c) => c.전제.some((p) => !준비없는상태.has(p)));
  const 전제 = 준비있음.filter((c) => /blocker:\s*true/.test(c.준비글)).length;
  const 밖CSS = 파일들
    .filter((f) => !공용부품인가(f.경로))
    .reduce((n, f) => n + CSS개수(f.글), 0);

  const 이름파일수 = new Map<string, number>();
  for (const f of 파일들.filter((f) => !임시도우미.test(f.경로))) for (const 이름 of new Set([...f.글.matchAll(도우미)].map((m) => m[1]!))) 이름파일수.set(이름, (이름파일수.get(이름) ?? 0) + 1);
  const 겹친도우미 = [...이름파일수].filter(([, n]) => n >= 2).map(([이름]) => 이름).sort();

  const n = 케이스들.length;
  const 분모 = 준비있음.length;
  return { 케이스: n, 프로시저, 판정평균: n === 0 ? 0 : 판정수 / n, 전제확인비율: 분모 === 0 ? 0 : 전제 / 분모, 준비없음: n - 분모, 밖CSS, 겹친도우미 };
}

/** PR 본문 「작성 요약」 머리에 싣는 한 줄. 도우미 이름은 앞 다섯까지 */
export function 품질줄(q: 품질): string {
  const 이름 = q.겹친도우미.length === 0 ? '' : `(${q.겹친도우미.slice(0, 5).join(' · ')}${q.겹친도우미.length > 5 ? ' …' : ''})`;
  return (
    `품질 숫자: 케이스 ${q.케이스}${q.프로시저 > 0 ? `(프로시저 ${q.프로시저}개)` : ''} · 판정 평균 ${q.판정평균.toFixed(1)} · 전제 확인 ${Math.round(q.전제확인비율 * 100)}%(준비 없는 케이스 ${q.준비없음} 제외) · ` +
    `공용 부품 밖 CSS·XPath ${q.밖CSS} · 여러 파일에 따로 만든 도우미 ${q.겹친도우미.length}개${이름}`
  );
}
