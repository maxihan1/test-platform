// 탐색 한 번의 순서. 목표마다 PC 기다리기 → 탐색 → 마무리 → 재현 확인 → 비교를 하고, 무엇 때문에 종료했는지 정한다 (도메인/탐색적테스트 §3.18 "한 번의 흐름" · "종료하는 때")
// 판단만 한다. 작업 폴더 · claude · PC · 서버는 authoring-xt-run 이 손으로 넘긴다
import { type 목표, type 알려진것, type 자리, 마무리글, 비교글, 탐색글, 확인글 } from './authoring-xt-prompt.js';
import { type 맵, type 맵점검, 맵기록글 } from './authoring-xt-map.js';
import { type 의심, type 재현, type 줄, type 탐색기록, 모으기, 상한, 자르기, 재현판정, 확인모으기 } from './authoring-xt-record.js';

export type 끝이유 = 'AI' | 'NO_PROGRESS' | 'TIME' | 'STOPPED' | 'LIMIT' | 'NO_PC' | 'ERROR';
/** 탐색 전체를 종료하는 이유. 탐색 세션과 재현 확인 어느 쪽에서 생겨도 같다 */
type 전체끝 = 'STOPPED' | 'LIMIT' | 'NO_PC';
const 전체끝인가 = (x: 끝이유): x is 전체끝 => x === 'STOPPED' || x === 'LIMIT' || x === 'NO_PC';

export interface 세션결과 { 끝: Exclude<끝이유, 'NO_PC'>; /** PC 를 할당한 적이 있나 */ PC잡음: boolean; 왜: string }

/** 작업 폴더 하나와 그 안의 대화 하나. 탐색과 재현 확인은 서로의 폴더를 열 수 없다 */
export interface 세션 {
  자리: 자리;
  /** PC 를 할당해 플레이한다. 돌려줄 때는 이미 PC 를 반납했다 */
  플레이(글: string, 종류: '탐색' | '확인', 번호들: readonly number[]): Promise<세션결과>;
  /** 같은 대화를 PC 없이 잇는다. 5분까지다 */
  잇기(글: string, 단계: '마무리' | '비교', 번호들: readonly number[]): Promise<세션결과>;
  줄들(): 줄[];
  /** 맵 점검에서 지금까지 걸은 칸과, 이어 걸은 것이면 이전 점검의 칸. 걷지 않았거나 상태 파일이 망가졌으면 null */
  맵?(): { 지금: 맵점검; 이전: 맵 | null } | null;
  /** 더 쓰지 않는다. 다음 세션이 이 폴더와 대화를 열 수 없게 잠근다 */
  잠그기(): Promise<void>;
}

/** 서버로 보낼 목표 하나의 기록. PC 이름과 할당 여부는 보내는 쪽이 붙인다 */
export interface 목표기록 {
  status: 'EXPLORING' | 'CHECKING' | 'DONE' | 'SKIPPED';
  endReason?: 끝이유;
  tried: 탐색기록['tried']; notTried: 탐색기록['notTried']; questions: string[];
  /** 맵 점검만. 보내지 않으면 서버에 이전 값이 남는다 */
  map?: 맵;
  findings: (Omit<의심, '그림'> & { repro: 재현 })[];
}
export interface 보낼것 { 기록: 목표기록; 그림들: { 이름: string; 세션: 세션; 파일: string }[] }

export interface 흐름손 {
  서비스: string;
  /** 작업 폴더를 만든다. 만들지 못하면 던진다 */
  열기(종류: '탐색' | '확인', 앞의심들: readonly 알려진것[], g: 목표): Promise<세션>;
  /** 빈 PC 를 `남은_ms` 까지 기다린다. 없으면 거짓이다. 중단하면 바로 참이다(부르는 쪽이 중단부터 본다). `바로` 면 쉬지 않고 한 번 먼저 본다 */
  빈PC기다리기(남은_ms: number, 바로: boolean): Promise<boolean>;
  멈췄나(): boolean;
  /** 이 목표의 기록을 지금부터 이 함수로 만든다. 30초 신호마다 다시 부른다 */
  목표잡기(seq: number, 짓기: () => 보낼것): void;
  /** 지금 기록을 서버로 보낸다. 다음 목표로 가기 전에는 보내질 때까지 다시 해 본다 */
  보내기(끝까지?: boolean): Promise<void>;
  단계(글: string): Promise<void>;
  /** 완료된 목표의 작업 폴더를 삭제한다 */
  치우기(세션들: readonly 세션[]): void;
  지금(): number;
}

export const 빈PC한도_ms = 180 * 60_000;
/** PC 를 한 번도 할당하지 않고 끝난 세션이 이만큼 이어지면 PC 를 빼앗긴 것이 아니라 세션이 잘못된 것으로 본다. 끝없이 다시 시작하며 토큰을 쓰지 않게 한다 */
const 못잡은한도 = 3;

const 못한이유: Record<끝이유, string> = {
  AI: '재현 확인 세션이 해 보지 않고 종료했습니다', NO_PROGRESS: '재현 확인 세션이 해 보지 않고 종료했습니다', TIME: '60분 안에 해 보지 못했습니다', ERROR: '재현 확인 세션이 도중에 끊겼습니다',
  STOPPED: '탐색이 중단되어 확인하지 못했습니다', LIMIT: 'Claude 사용 한도에 걸려 확인하지 못했습니다', NO_PC: '빈 PC 가 없어 재현 확인을 시작하지 못했습니다',
};
const 빈기록 = { tried: [], notTried: [], questions: [], findings: [] };
const 이유글 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** 요청을 닫을 본문 */
export type 끝몸 = { status: 'DONE' } | { status: 'STOPPED'; stopReason: 'USER' | 'LIMIT' } | { status: 'FAILED'; error: string };
const 닫을몸 = (끝: 전체끝): 끝몸 =>
  끝 === 'NO_PC' ? { status: 'FAILED', error: `${String(빈PC한도_ms / 60_000)}분 동안 빈 PC 가 없어 탐색을 종료했습니다` } : { status: 'STOPPED', stopReason: 끝 === 'LIMIT' ? 'LIMIT' : 'USER' };

/** 빈 PC 를 기다렸다가 세션 하나를 플레이한다. 그사이 다른 실행이 PC 를 가져갔으면 다시 기다린다. 기다린 시간은 같이 센다 */
async function 플레이하기(손: 흐름손, 세션: 세션, 글: string, 종류: '탐색' | '확인', 번호들: readonly number[], 바로: boolean, 표지: (글: string) => string, 시작할때: () => void = () => undefined): Promise<{ 끝: 끝이유; 시작함: boolean; 왜: string }> {
  let 남은 = 빈PC한도_ms;
  let 처음 = 바로;
  for (let 못잡음 = 1; ; 못잡음 += 1) {
    await 손.단계(표지('빈 PC를 기다리는 중'));
    const 시작 = 손.지금();
    const 있다 = await 손.빈PC기다리기(남은, 처음);
    처음 = false;
    남은 -= 손.지금() - 시작;
    if (손.멈췄나()) return { 끝: 'STOPPED', 시작함: 못잡음 > 1, 왜: '' };
    if (!있다) return { 끝: 'NO_PC', 시작함: 못잡음 > 1, 왜: '' };
    시작할때();
    await 손.단계(표지(종류 === '탐색' ? '탐색 중' : '재현 확인 중'));
    const r = await 세션.플레이(글, 종류, 번호들);
    // "PC 가 없다"고만 적고 끝낸 세션도 플레이한 것이 아니다
    if (r.끝 !== 'AI' || r.PC잡음 || 세션.줄들().some((x) => x.t !== '못해본것' && x.t !== '질문')) return { ...r, 시작함: true };
    if (못잡음 >= 못잡은한도) return { 끝: 'ERROR', 시작함: true, 왜: `PC 를 할당하지 못한 세션이 ${String(못잡은한도)}번 이어졌습니다` };
  }
}

/** 목표 하나. 탐색 전체를 종료할 일이 생겼으면 `전체` 에 담는다 */
async function 목표하나(손: 흐름손, g: 목표, 표지: (글: string) => string, 바로: boolean, 앞의심들: 알려진것[]): Promise<{ 끝: 끝이유; 왜: string; 전체?: 전체끝 }> {
  let status: 목표기록['status'] = 'EXPLORING';
  let endReason: 끝이유 | undefined;
  let 탐색: 세션 | undefined;
  let 확인: 세션 | undefined;
  /** 재현 확인이 정해진 뒤의 못 한 이유. 그전에는 확인 전(WAITING)이다 */
  let 못함: string | undefined;

  const 의심들 = (): 의심[] => (탐색 === undefined ? [] : 모으기(탐색.줄들()).findings);
  const 짓기 = (): 보낼것 => {
    if (탐색 === undefined) return { 기록: { status, ...(endReason === undefined ? {} : { endReason }), ...빈기록 }, 그림들: [] };
    const 모은 = 모으기(탐색.줄들());
    const 확인줄 = 확인?.줄들() ?? [];
    const 그림들: 보낼것['그림들'] = [];
    const findings = 모은.findings.map(({ 그림, ...f }) => {
      const 머리 = `explore-${String(g.seq)}-${String(f.seq)}`;
      if (그림 !== null) 그림들.push({ 이름: `${머리}.png`, 세션: 탐색!, 파일: 그림 });
      const 본것 = 확인모으기(확인줄, f.seq);
      if (못함 === undefined) return { ...f, repro: { state: 'WAITING' as const, seen: 본것.map(({ text, same }) => ({ text, same })), why: null, video: null } };
      const r = 재현판정(본것, 못함);
      if (r.그림 !== null) 그림들.push({ 이름: `${머리}-r.png`, 세션: 확인!, 파일: r.그림 });
      return { ...f, repro: r.재현 };
    });
    const 걸은 = 탐색.맵?.() ?? null;
    // 걷지 못한 칸은 세션이 종료된 뒤에 적는다. 걷는 도중에는 곧 걸을 칸이다
    const 글 = 걸은 === null ? null : 맵기록글(걸은.지금, 걸은.이전, endReason === undefined ? null : endReason === 'TIME' ? '60분 안에 다 걷지 못했습니다' : '탐색이 종료될 때까지 걷지 못했습니다', endReason !== 'AI', findings.flatMap((f) => (f.pos === null ? [] : [f.pos])));
    return {
      기록: {
        status, ...(endReason === undefined ? {} : { endReason }),
        tried: [...(글 === null ? [] : [글.시도]), ...모은.tried].slice(0, 상한.시도), notTried: [...(글?.못해본것 ?? []), ...모은.notTried].slice(0, 상한.못해본것),
        questions: 모은.questions, ...(걸은 === null ? {} : { map: 걸은.지금.map }), findings,
      },
      그림들,
    };
  };
  const 마치기 = async (끝: 끝이유, 왜: string, 전체?: 전체끝) => {
    endReason = 끝;
    // 확인할 의심이 없으면 이 이유는 쓰이지 않는다
    못함 ??= 못한이유[전체 ?? 'ERROR'];
    // 아래에서 폴더를 삭제한 뒤에도 신호가 이 함수를 부른다. 마지막 기록으로 굳혀 빈 기록이 나가지 않게 한다
    const 마지막 = 짓기();
    손.목표잡기(g.seq, () => 마지막);
    await 손.보내기(true);
    앞의심들.push(...마지막.기록.findings.map((f) => ({ title: f.title, repro: f.repro.state, verdict: null, issueKey: null })));
    손.치우기([탐색, 확인].filter((x): x is 세션 => x !== undefined));
    return { 끝, 왜, ...(전체 === undefined ? {} : { 전체 }) };
  };

  try {
    await 손.단계(표지('작업 폴더를 만드는 중'));
    탐색 = await 손.열기('탐색', 앞의심들, g);
  } catch (e) {
    status = 'SKIPPED';
    return 마치기('ERROR', 이유글(e));
  }
  const 시작한세션 = 탐색;
  // 기다리는 동안에는 보내지 않는다. 보내면 서버가 이 목표를 시작한 것으로 적는다. 세션이 시작되면 신호가 보낸다
  const r = await 플레이하기(손, 시작한세션, 탐색글(손.서비스, g, 시작한세션.자리), '탐색', [], 바로, 표지, () => 손.목표잡기(g.seq, 짓기));
  if (!r.시작함) status = 'SKIPPED';
  endReason = r.끝;
  if (전체끝인가(r.끝)) {
    if (r.시작함) status = 'DONE';
    return 마치기(r.끝, r.왜, r.끝);
  }
  await 손.보내기();

  // 끊긴 세션도 대화가 남아 있으면 못 해 본 것을 적게 한다. 5분을 넘기면 있는 기록으로 간다
  let 마무리: 끝이유 = 'AI';
  if (r.끝 !== 'ERROR' || 시작한세션.줄들().length > 0) {
    await 손.단계(표지('못 해 본 것을 적는 중'));
    마무리 = (await 시작한세션.잇기(마무리글(), '마무리', [])).끝;
  }
  await 시작한세션.잠그기();
  const 맡을것 = 의심들();
  if (전체끝인가(마무리)) {
    status = 'DONE';
    return 마치기(r.끝, r.왜, 마무리);
  }
  if (맡을것.length === 0) {
    status = 'DONE';
    return 마치기(r.끝, r.왜);
  }

  status = 'CHECKING';
  await 손.보내기();
  const 번호들 = 맡을것.map((x) => x.seq);
  let c: { 끝: 끝이유; 왜: string };
  try {
    await 손.단계(표지('재현 확인을 준비하는 중'));
    확인 = await 손.열기('확인', [], g);
    c = await 플레이하기(손, 확인, 확인글(손.서비스, 맡을것, 확인.자리), '확인', 번호들, false, 표지);
  } catch (e) {
    c = { 끝: 'ERROR', 왜: 이유글(e) };
  }
  let 전체 = 전체끝인가(c.끝) ? c.끝 : undefined;
  // 한도에 걸렸거나 중단했으면 대화를 더 이을 수 없다
  if (전체 === undefined && 확인 !== undefined) {
    const 본줄들 = 확인.줄들();
    const 비교할 = 맡을것.map((x) => ({ seq: x.seq, actual: x.actual, 본것: 확인모으기(본줄들, x.seq).map((y) => y.text) })).filter((x) => x.본것.length > 0);
    if (비교할.length > 0) {
      await 손.단계(표지('탐색 때 본 것과 비교하는 중'));
      const 비 = await 확인.잇기(비교글(비교할), '비교', 비교할.map((x) => x.seq));
      if (전체끝인가(비.끝)) 전체 = 비.끝;
    }
  }
  await 확인?.잠그기();
  못함 = c.끝 === 'ERROR' && c.왜 !== '' ? 자르기(`재현 확인을 하지 못했습니다: ${c.왜}`, 상한.글) : 못한이유[c.끝];
  status = 'DONE';
  return 마치기(r.끝, r.왜, 전체);
}

/** 목표를 위에서부터 하나씩 실행하고 요청을 닫을 본문을 돌려준다 */
export async function 탐색흐름(목표들: readonly 목표[], 손: 흐름손): Promise<끝몸> {
  const 앞의심들: 알려진것[] = [];
  let 이어진오류 = 0;
  let 오류수 = 0;
  for (const [i, g] of 목표들.entries()) {
    const r = await 목표하나(손, g, (글) => `목표 ${String(i + 1)}/${String(목표들.length)} · ${글}`, i === 0, 앞의심들);
    if (r.전체 !== undefined) {
      // 서버는 빈 PC 가 없었다는 것을 모른다. 시작하지 못한 목표마다 이유를 적는다. 중단과 한도는 서버가 채운다
      if (r.전체 === 'NO_PC') for (const 남은 of 목표들.slice(i + 1)) {
        손.목표잡기(남은.seq, () => ({ 기록: { status: 'SKIPPED', endReason: 'NO_PC', ...빈기록 }, 그림들: [] }));
        await 손.보내기(true);
      }
      return 닫을몸(r.전체);
    }
    이어진오류 = r.끝 === 'ERROR' ? 이어진오류 + 1 : 0;
    오류수 += r.끝 === 'ERROR' ? 1 : 0;
    const 왜 = r.왜 === '' ? '' : `: ${r.왜}`;
    if (이어진오류 >= 2) return { status: 'FAILED', error: `목표 둘이 이어서 오류로 종료되어 탐색을 중단했습니다${왜}` };
    if (i === 목표들.length - 1 && 오류수 === 목표들.length) return { status: 'FAILED', error: `실행한 목표가 모두 오류로 종료되었습니다${왜}` };
    if (손.멈췄나()) return 닫을몸('STOPPED');
  }
  return { status: 'DONE' };
}
