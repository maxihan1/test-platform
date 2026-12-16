// fun QA 4인 실제 플레이 — 1P 키보드 판손이 그대로 k 번 고양이를 패드로 몰게 game 을 감싼다(고양이 주소에 [k] · 키보드 키 → k+1 번 패드)(FQS-F4-03)
import type { Game } from 'control-cli';

/** 키보드 키 → 패드 버튼. 방향키는 여기 없고 왼 스틱으로 모은다 */
export type 키표 = Record<string, string>;
const 방향: Record<string, [number, number]> = { UpArrow: [0, 1], DownArrow: [0, -1], RightArrow: [1, 0], LeftArrow: [-1, 0] };

/** 방향키 묶음의 스틱 값 — 대각선은 길이 1 로 */
export function 스틱값(누른: Iterable<string>): [number, number] {
  let [x, y] = [0, 0];
  for (const k of 누른) { const d = 방향[k]; if (d !== undefined) [x, y] = [x + d[0], y + d[1]]; }
  const 길이 = Math.hypot(x, y);
  return 길이 === 0 ? [0, 0] : [x / 길이, y / 길이];
}

/** 'UpArrow+RightArrow' · 'X' 처럼 + 로 이은 키 이름을 방향키와 패드 버튼으로 나눈다. 표에 없는 키는 던진다(조용히 안 누르면 판손이 된 줄 안다). 표에서 빈 글자인 키는 일부러 안 누른다(웨이브 사이 확인은 한 고양이만) */
export function 키나누기(이름: string, 표: 키표): { 방향키: string[]; 버튼: string[] } {
  const 방향키: string[] = [];
  const 버튼: string[] = [];
  for (const k of 이름.split('+')) {
    if (방향[k] !== undefined) 방향키.push(k);
    else if (표[k] !== undefined) { if (표[k] !== '') 버튼.push(표[k]!); }
    else throw new Error(`패드로 옮길 키가 표에 없다: ${k}`);
  }
  return { 방향키, 버튼 };
}

/** 고양이 하나 것인 주소 — 맨 위 고양이 주소에 [k] 를 붙이고, 심기 미리보기는 그 고양이 아래에서만 찾는다 */
export function 내주소(주소: string, k: number): string {
  const 나 = `/Player(Clone)[${k}]`;
  if (주소.startsWith('//') && 주소.includes('_Preview')) return `${나}${주소}`;
  return 주소.replace(/^\/Player\(Clone\)(?!\[)/, 나);
}

const 쉼 = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function 패드게임(game: Game, k: number, 표: 키표): Game {
  const 패드 = k + 1;
  const 눌린 = new Set<string>();
  let 앞스틱: [number, number] = [0, 0];
  const 스틱맞추기 = async (세기 = 1): Promise<void> => {
    const [x, y] = 스틱값(눌린).map((v) => v * 세기) as [number, number];
    if (x !== 앞스틱[0]) await (x === 0 ? game.keyUp('Pad.LX', { pad: 패드 }) : game.keyDown('Pad.LX', { pad: 패드, power: x }));
    if (y !== 앞스틱[1]) await (y === 0 ? game.keyUp('Pad.LY', { pad: 패드 }) : game.keyDown('Pad.LY', { pad: 패드, power: y }));
    앞스틱 = [x, y];
  };
  const 덮음: Record<string, unknown> = {
    key: async (이름: string, o: { duration?: number } = {}) => {
      const { 방향키, 버튼 } = 키나누기(이름, 표);
      if (방향키.length === 0) {
        for (const b of 버튼) await game.key(b, { pad: 패드, duration: o.duration ?? 0.1 });
        return;
      }
      // 방향키를 잠깐 누르기 — 원래 누르던 방향에 더했다가 그만큼 뒤 원래대로.
      // 스틱을 밀고 떼는 데 HTTP 왕복이 들어 짧은 톡이 키보드보다 길게 움직인다 — 0.15초보다 짧은 톡은 그만큼 약하게 민다(미리보기 맞추기가 지나치지 않게)
      for (const d of 방향키) 눌린.add(d);
      await 스틱맞추기(Math.min(1, Math.max(0.2, (o.duration ?? 0.1) / 0.15)));
      for (const b of 버튼) await game.keyDown(b, { pad: 패드 });
      await 쉼((o.duration ?? 0.1) * 1000);
      for (const b of 버튼) await game.keyUp(b, { pad: 패드 });
      for (const d of 방향키) 눌린.delete(d);
      await 스틱맞추기();
    },
    keyDown: async (이름: string) => {
      const { 방향키, 버튼 } = 키나누기(이름, 표);
      for (const d of 방향키) 눌린.add(d);
      if (방향키.length > 0) await 스틱맞추기();
      for (const b of 버튼) await game.keyDown(b, { pad: 패드 });
    },
    keyUp: async (이름: string) => {
      const { 방향키, 버튼 } = 키나누기(이름, 표);
      for (const d of 방향키) 눌린.delete(d);
      if (방향키.length > 0) await 스틱맞추기();
      for (const b of 버튼) await game.keyUp(b, { pad: 패드 });
    },
  };
  return new Proxy(game, {
    get(대상, 이름, 받는) {
      if (typeof 이름 === 'string' && 이름 in 덮음) return 덮음[이름];
      const v = Reflect.get(대상, 이름, 받는);
      if (typeof v !== 'function') return v;
      return (...인자: unknown[]) => v.apply(대상, 인자.map((a, i) => (i === 0 && typeof a === 'string' ? 내주소(a, k) : a)));
    },
  });
}
