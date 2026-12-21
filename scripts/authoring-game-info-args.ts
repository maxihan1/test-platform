// 웨이브 넘기기 명령의 인자 읽기 — authoring-game-info 가 300줄을 넘어 떼어 냈다 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 ③)

const 기본단계 = 10;
export const 최대단계 = 100;
const 기본대기초 = 3;
export const 최대대기초 = 60;
const 볼것상한 = 5;

export interface 부름 {
  주소: string;
  메서드: string;
  /** 글자로 보낸다 — SDK 가 메서드 칸 타입으로 바꾼다. 없으면 인자 없는 메서드 */
  인자?: string[];
}
export interface 자리 {
  주소: string;
  칸: string;
}
export interface 깃발들 {
  자료: string;
  곳: string;
  부름들: 부름[];
  /** 지금 웨이브 수를 읽는 자리 — 끝 웨이브에 닿았나를 본다 */
  웨이브: 자리;
  /** 단계마다 같이 읽어 남길 값 — 0 이하가 되면 진 판으로 보고 그친다. 지킬 것 체력처럼 0 이면 지는 값만 준다 */
  볼것: (자리 & { 이름: string })[];
  단계: number;
  대기초: number;
}

export const 부름글 = (x: 부름): string => `${x.주소}|${x.메서드}${x.인자 === undefined ? '' : `|${x.인자.join(',')}`}`;

// 메서드 이름은 글자로 시작한다 — 「1.5」 같은 인자가 메서드로 읽히지 않게
const 메서드형태 = /^[\p{L}_$][\p{L}\p{N}_$]*(?:\.[\p{L}_$][\p{L}\p{N}_$]*)+$/u;

/**
 * `--call '<주소>|<컴포넌트.메서드>[|<인자1>,<인자2>]'` — 주소 안에 `|` 가 있을 수 있어 뒤에서부터 가른다.
 * `|` 가 둘 이상이면 세 조각(주소 | 메서드 | 인자)을 먼저 본다 — 인자가 `Boss.Final` 처럼 메서드 형태여도 인자로 읽는다.
 * 세 조각이 아니면 맨 끝이 메서드 형태인 인자 없는 호출이다(보스를 불러내는 `CheatSpawnFinalBoss(1)` 같은 것은 앞 형태)
 */
export function 부름읽기(글: string): 부름 | null {
  const 끝자리 = 글.lastIndexOf('|');
  if (끝자리 < 1) return null;
  const 끝 = 글.slice(끝자리 + 1).trim();
  const 앞자리 = 글.lastIndexOf('|', 끝자리 - 1);
  if (앞자리 >= 1) {
    const 주소 = 글.slice(0, 앞자리).trim();
    const 메서드 = 글.slice(앞자리 + 1, 끝자리).trim();
    if (주소 !== '' && 메서드형태.test(메서드)) {
      const 인자 = 끝 === '' ? [] : 끝.split(',').map((x) => x.trim().replace(/^(["'])(.*)\1$/, '$2'));
      return { 주소, 메서드, ...(인자.length === 0 ? {} : { 인자 }) };
    }
  }
  const 주소 = 글.slice(0, 끝자리).trim();
  return 메서드형태.test(끝) && 주소 !== '' ? { 주소, 메서드: 끝 } : null;
}

/** `'<주소>|<컴포넌트.칸>'` — 주소 안에 `|` 가 있을 수 있어 뒤에서 가른다. 칸은 점 경로(`Spawner.CurWave.Value`) */
export function 자리읽기(글: string): 자리 | null {
  const 끝자리 = 글.lastIndexOf('|');
  const 주소 = 글.slice(0, Math.max(끝자리, 0)).trim();
  const 칸 = 글.slice(끝자리 + 1).trim();
  return 끝자리 >= 1 && 주소 !== '' && 메서드형태.test(칸) ? { 주소, 칸 } : null;
}

/** 인자를 읽는다 — 틀리면 이유 글 */
export function 깃발읽기(인자: readonly string[]): 깃발들 | string {
  const 남음: string[] = [];
  const 부름들: 부름[] = [];
  const 볼것: 깃발들['볼것'] = [];
  let 웨이브: 자리 | null = null;
  let 단계 = 기본단계;
  let 대기초 = 기본대기초;
  for (let i = 0; i < 인자.length; i += 1) {
    const x = 인자[i]!;
    const 값 = 인자[i + 1];
    if (x === '--call') {
      const 부 = 값 === undefined ? null : 부름읽기(값);
      if (부 === null) return '--call 은 \'<주소>|<컴포넌트.메서드>\' 나 \'<주소>|<컴포넌트.메서드>|<인자1>,<인자2>\' 로 준다';
      부름들.push(부);
      i += 1;
    } else if (x === '--wave') {
      웨이브 = 값 === undefined ? null : 자리읽기(값);
      if (웨이브 === null) return "--wave 는 '<주소>|<컴포넌트.칸>' 로 준다 — 지금 웨이브 수를 읽는 자리";
      i += 1;
    } else if (x === '--watch') {
      const 가름 = 값?.indexOf('=') ?? -1;
      const 이름 = 값?.slice(0, Math.max(가름, 0)).trim() ?? '';
      const 자리 = 값 === undefined || 이름 === '' || 볼것.some((v) => v.이름 === 이름) ? null : 자리읽기(값.slice(가름 + 1));
      if (자리 === null) return "--watch 는 '<이름>=<주소>|<컴포넌트.칸>' 로 준다(이름은 겹치지 않게 · 0 이하면 진 판으로 보고 그치니 0 이면 지는 값만) — 예: '지킬것=/Base|BaseHP.HP.Value'";
      볼것.push({ 이름, ...자리 });
      i += 1;
    } else if (x === '--steps' || x === '--wait') {
      if (값 === undefined || !/^\d+$/.test(값)) return `${x} 는 자연수로 준다`;
      if (x === '--steps') 단계 = Number(값);
      else 대기초 = Number(값);
      i += 1;
    } else 남음.push(x);
  }
  const [자료, 곳, ...남은] = 남음;
  if (자료 === undefined || 곳 === undefined || 남은.length > 0) return '자료 폴더와 곳 열쇠를 준다';
  if (부름들.length === 0) return '--call 을 하나 이상 준다';
  if (웨이브 === null) return '--wave 를 준다 — 끝 웨이브에 닿았나를 이 값으로 본다';
  if (볼것.length > 볼것상한) return `--watch 는 ${볼것상한}개까지`;
  if (단계 < 1 || 단계 > 최대단계) return `--steps 는 1 부터 ${최대단계} 까지`;
  if (대기초 < 1 || 대기초 > 최대대기초) return `--wait 는 1 부터 ${최대대기초} 까지`;
  return { 자료, 곳, 부름들, 웨이브, 볼것, 단계, 대기초 };
}

/** 길어야 ms 까지만 기다린다 — 일이 끝났으면 참. 시계를 남기지 않는다 */
export async function 길어야(일: Promise<unknown>, ms: number): Promise<boolean> {
  let 시계: NodeJS.Timeout | undefined;
  const 됨 = await Promise.race([일.then(() => true), new Promise<boolean>((다음) => (시계 = setTimeout(() => 다음(false), Math.max(0, ms))))]);
  clearTimeout(시계);
  return 됨;
}
