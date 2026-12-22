// 한 건 처리 전체(집은 뒤 ~ 끝내기 전)의 30초 신호 — 서버는 stage_at 이 3분 묵으면 에이전트가 죽었다고 본다 (도메인/작성 §7 「중단 · 폐기 · 진척」)
// 자식이 도는 동안만 진척을 싣고(자식 밖은 PC 를 비켜 주고 기다릴 때만 — 작성 모니터링 대기 칸), 응답의 stop 으로 자식을 멈춘다. 자식 밖에서 받은 stop 은 띄우기 직전에 부르는 쪽이 본다

import { type 보고손, 전체중단 } from './authoring-io.js';
import type { 기록줄 } from './authoring-monitor.js';
import { type 진척, 멈추라했나 } from './authoring-progress.js';

/** AI 작업 기록을 쌓는 쪽 — authoring-monitor 의 모니터. `마감` 은 행을 닫기 직전에 마지막 줄(세션 중단)을 쌓는다 */
type 기록원 = { 꺼내기(): 기록줄[]; 되돌리기(줄들: 기록줄[]): void; 마감?(): void };

export function 박동손(손: 보고손, 간격 = 30_000) {
  let 글: string | null = null;
  let 재기: (() => 진척) | null = null;
  let 멈출: AbortController | null = null;
  let 멈추라 = false;
  let 줄닫힘 = false;
  let 앞거절 = false;
  let 떠있음: Promise<void> | null = null;
  // 자식이 없는 동안(게임 학습이 PC 를 비켜 줄 때)에도 신호는 가므로 기록은 자식 밖에서도 싣는다
  let 기록: 기록원 | null = null;
  // 자식 밖에서 실을 진척 — 기다리는 동안만 준다(PC 비켜 주기). 없으면 서버가 childRunning 만 내린다
  let 밖재기: (() => 진척 | undefined) | null = null;
  // 기록을 실은 신호가 잇달아 실패한 수 — 줄 하나가 늘 500 을 부르면 그 뒤 기록 · 진척이 다 막히니 3번이면 버린다
  let 기록실패 = 0;

  const 응답보기 = (답: unknown) => {
    if (멈추라했나(답)) 멈추라 = true;
    return 답;
  };

  /** 서버가 받았으면 끝. BAD_LOG 는 다시 보내도 같아 버리고, 그 밖의 실패는 다음 신호에 다시 싣는다 — 3번 잇달아 실패하면 버린다 (작성 §7 「작성 모니터링」) */
  const 기록마무리 = (줄들: 기록줄[], 답: unknown) => {
    if (줄들.length === 0) return;
    const r = 답 as { status?: unknown; 몸?: { error?: unknown } } | null;
    if (r?.status === 200) return void (기록실패 = 0);
    if (r?.status === 400 && r.몸?.error === 'BAD_LOG') {
      기록실패 = 0;
      console.error(`[남김] 서버가 AI 작업 기록 ${String(줄들.length)}줄을 거절해 버린다`);
    } else if (++기록실패 >= 3) {
      기록실패 = 0;
      console.error(`[남김] AI 작업 기록 ${String(줄들.length)}줄을 3번 못 올려 버린다`);
    } else 기록?.되돌리기(줄들);
  };

  const 한번 = async (보낼글: string) => {
    const 줄들 = 기록?.꺼내기() ?? [];
    let 답: unknown = null;
    try {
      답 = 응답보기(await 손.단계(보낼글, 재기?.() ?? 밖재기?.(), 줄들));
      앞거절 = false;
      const status = (답 as { status?: unknown } | null)?.status;
      if (멈추라했나(답)) 멈출?.abort();
      else if (status === 409) {
        // 누가 행을 이미 닫았다 — 자식이 더 돌아도 받아 줄 곳이 없다
        console.error('[남김] 신호에 서버가 409 를 냈다 — 끝난 행이라 자식을 멈춘다');
        멈추라 = true; // 자식이 없는 사이(게임 학습이 비켜 준 PC 를 기다릴 때)에도 새 자식을 안 띄우게
        멈출?.abort();
      } else if (status !== 200) console.error(`[남김] 신호에 서버가 ${String(status)} 를 냈다`);
    } catch (err) {
      const 이유 = err instanceof Error ? err.message : String(err);
      if (이유.includes('서버가 거절했다')) {
        const 범위 = await (손.거절처리?.(이유, 앞거절) ?? 전체중단(이유));
        앞거절 = true;
        if (범위 === '모름') return void console.error(`[남김] 신호가 거절됐는데 이유를 못 정해 다음 신호에 다시 본다: ${이유}`);
        if (범위 === '줄') {
          console.error('[남김] 애플리케이션이 맡은 목록에서 빠져 이 건의 자식만 중단한다');
          줄닫힘 = true;
          멈추라 = true;
        }
        멈출?.abort();
      } else console.error(`[남김] 신호를 못 올렸다: ${이유}`);
    } finally {
      기록마무리(줄들, 답);
    }
  };

  // 서버가 느리면 틱이 쌓여 같은 신호를 겹쳐 보낸다
  const 틱 = () => {
    // 시계가 꺼졌으면 끝내기를 보냈거나 보내는 중이다
    if (시계 === null || 떠있음 !== null || 글 === null) return;
    떠있음 = 한번(글).finally(() => {
      떠있음 = null;
    });
  };
  let 시계: ReturnType<typeof setInterval> | null = setInterval(틱, 간격);

  const 멈추기 = async () => {
    if (시계 !== null) clearInterval(시계);
    시계 = null;
    await 떠있음;
  };

  const 감싼손: 보고손 = {
    단계: async (새글, 진척) => {
      글 = 새글;
      return 응답보기(await 손.단계(새글, 진척));
    },
    // 끝낸 뒤의 신호는 409 만 받는다 — 떠 있는 것을 기다리고 시계를 먼저 끈다
    끝내기: async (몸) => {
      await 멈추기();
      // 마지막 신호 뒤에 쌓인 기록(결과 요약 말 · 마지막 세션)을 행을 닫기 전에 다 싣는다. 한 번이라도 못 실으면 그만두고 끝내기는 보낸다
      기록?.마감?.();
      for (let 줄들 = 기록?.꺼내기() ?? []; 줄들.length > 0 && 글 !== null; 줄들 = 기록?.꺼내기() ?? []) {
        const 답 = await 손.단계(글, undefined, 줄들).catch((e: unknown) => (e instanceof Error ? e.message : String(e)));
        if ((답 as { status?: unknown } | null)?.status === 200) continue;
        console.error(`[남김] 마지막 AI 작업 기록을 못 올렸다: ${typeof 답 === 'string' ? 답 : String((답 as { status?: unknown } | null)?.status)}`);
        break;
      }
      // 사람이 [작성 중단]을 누른 것이 아니다 — 그사이 다시 활성이 되면 서버가 USER 를 거절해 실패로 닫히고 이어서 작성할 수 없다
      return 손.끝내기(줄닫힘 && 몸.stopReason === 'USER' ? { ...몸, stopReason: 'AGENT_RESTART' } : 몸);
    },
  };

  return {
    손: 감싼손,
    /** AI 작업 기록을 이 뒤 신호마다 싣는다 — 한 건 처리가 자식을 띄우기 전에 한 번 건다. `밖` 은 자식 밖 신호에 실을 진척(기다리는 동안만) */
    기록붙이기: (원: 기록원, 밖?: () => 진척 | undefined) => {
      기록 = 원;
      밖재기 = 밖 ?? null;
    },
    /** 마지막 신호 응답에 멈추라는 말이 있었나 — 자식을 띄우기 직전에 본다. 참이면 안 돌렸으니 사용량보고 없이 STOPPED USER */
    멈추라했다: () => 멈추라,
    /** 애플리케이션이 비활성 · 배정 해제로 빠져 자식을 멈췄나 — 이 건의 보고는 서버가 더 받지 않는다 */
    줄닫힘: () => 줄닫힘,
    /** 자식이 도는 동안 진척을 싣는다. 띄운 직후 한 번은 기다리지 않고 곧바로 보낸다 */
    async 자식동안<T>(진척재기: () => 진척, 돌리기: (신호: AbortSignal) => Promise<T>): Promise<T> {
      재기 = 진척재기;
      멈출 = new AbortController();
      try {
        const 돌림 = 돌리기(멈출.signal);
        void (떠있음 ?? Promise.resolve()).then(틱);
        return await 돌림;
      } finally {
        재기 = null;
        멈출 = null;
      }
    },
    멈추기,
  };
}

export type 박동 = ReturnType<typeof 박동손>;
