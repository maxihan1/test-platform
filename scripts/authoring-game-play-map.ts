// 맵 걷기 명령. authoring-game-play.ts 가 --map <맵 키> 로 부르면, 도우미 함수가 돌려준 손으로 갈 수 있는 칸을 이어 걷고 칸 상태를 자료 폴더에 계속 남긴다 (도메인/탐색적테스트 §3.18 "맵 점검")
import { type 맵걷기끝, type 맵걷기손, 가운데, 맵걷기, 맵칸셈, 이상묶기 } from '@platform/kit/gameplay';

import { 맵상태열기 } from './authoring-xt-map.js';

/** 시간 한도보다 이만큼 먼저 스스로 멈춘다. 한 구간을 걷는 데 길면 이만큼 걸린다 */
const 여유_ms = 40_000;
/** 강제로 꺼져도 이만큼만 잃는다. 에이전트의 신호(30초)보다 짧다 */
const 남기는간격_ms = 2_000;

export interface 맵걷기준비 {
  /** 도우미 함수를 감싼다. 돌려준 손으로 걷는다 */
  함수: (도우미: (game: unknown) => unknown) => (game: unknown) => Promise<unknown>;
  /** 마지막 상태를 남기고 답에 찍을 줄을 돌려준다. 함수가 끊겼어도 부른다 */
  남기기: () => string[];
}

export function 맵걷기준비(자료: string, 곳: string, 한도_ms: number): 맵걷기준비 | string {
  const 연 = 맵상태열기(자료, 곳);
  if (typeof 연 === 'string') return 연;
  const { 상태, 남기기 } = 연;
  const 앞걸음 = 맵칸셈(상태.칸).걸음;
  let 결과: 맵걷기끝 | undefined;
  return {
    함수: (도우미) => async (game) => {
      const 마감 = Date.now() + 한도_ms - Math.min(여유_ms, 한도_ms / 3);
      const 손 = (await 도우미(game)) as Partial<맵걷기손> | null | undefined;
      const 없는 = (['자리', '장면', '걷기', '밀기'] as const).filter((k) => typeof 손?.[k] !== 'function');
      if (없는.length > 0) throw new Error(`--map 으로 부르는 함수는 맵 걷기 손을 돌려줘야 한다. 없는 것: ${없는.join(' · ')} (지침 explore-test.md 8절)`);
      남기기();
      const 시계 = setInterval(남기기, 남기는간격_ms);
      try {
        결과 = await 맵걷기(손 as 맵걷기손, 상태, () => Date.now() >= 마감, async () => (await (game as { timeScale?: () => Promise<number> }).timeScale?.().catch(() => 1)) === 0);
      } finally {
        clearInterval(시계);
      }
      return 결과.끝;
    },
    남기기: () => {
      남기기();
      const 셈 = 맵칸셈(상태.칸);
      const { 들, 빠진 } = 이상묶기(상태);
      const 다음 = 결과 === undefined
        ? '도중에 끊겼다. 여기까지 걸은 칸은 남았다. 캐릭터가 맵에 있는지 보고(없으면 다시 들어가) 같은 명령을 다시 부른다'
        : 결과.끝 === '이어서' ? '아직 완료되지 않았다. 같은 명령을 바로 다시 부른다'
        : 결과.끝 === '다시 입장' ? `${결과.왜}. 맵에 다시 들어가 같은 명령을 다시 부른다. 걸은 칸은 건너뛴다`
        : 결과.끝 === '게임 멈춤' ? `${결과.왜}. 열린 창을 닫거나 시간 배율을 1 로 두고 같은 명령을 다시 부른다`
        : `맵을 다 걸었다. ${들.length === 0 ? '이상한 자리가 없다' : '이제 이상한 자리마다 직접 다시 가 본다(지침 8절)'}`;
      return [
        `맵 걷기 ${곳}. 갈 수 있는 칸 ${String(셈.갈수있는)} · 걸은 칸 ${String(셈.걸음)}(이번에 ${String(셈.걸음 - 앞걸음)}) · 남은 칸 ${String(셈.남음)} · 닿지 못한 칸 ${String(셈.못닿음)}`,
        ...(들.length === 0 ? [] : [`이상한 자리 ${String(들.length + 빠진)}곳${빠진 === 0 ? '' : `(큰 것부터 ${String(들.length)}곳만 적었다. 나머지 ${String(빠진)}곳은 적지 않았다)`}`]),
        ...들.map((x) => `  ${x.종류} · 좌표 [${x.자리.join(', ')}]${x.종류 === '끼임' && x.칸 >= 0 ? ` · 칸 가운데 [${가운데(상태, x.칸).join(', ')}]` : ''}${x.칸수 > 1 ? ` · 이웃한 ${String(x.칸수)}칸` : ''} · ${x.글}`),
        ...(결과?.알림 ?? []),
        다음,
      ];
    },
  };
}
