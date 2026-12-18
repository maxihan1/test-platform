// [PRD 관리 › 기능 그래프]의 움직임 — 자리 계산(prdGraphForce.ts)을 장면마다 한 걸음씩 실행해 마디 · 선 · 화면 맞춤을 SVG 에 바로 적는다
// 화면(PrdGraph.tsx)은 무엇을 그릴지만 정하고 자리 속성은 여기서만 쥔다 — React 가 장면마다 천 건을 다시 그리면 끊긴다

import { useEffect, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

import { 끝까지, 다시온도, 더푸는걸음, 멈춤온도, 식히기, 점맞추기, 처음온도, 테두리, 한걸음, type 점 } from './prdGraphForce.js';
import { 라벨틈, 반지름, type 덩이, type 덩이줄, type 마디종류, type 보이는마디 } from './prdGraphView.js';

interface 봄 {
  x: number;
  y: number;
  k: number;
}

// 떠 있는 범례가 위쪽을 가린다 — 맞출 때 위를 더 띄운다
const 여백 = { 옆: 36, 위: 64, 아래: 36 };
const 봄제한 = (k: number): number => Math.min(3, Math.max(0.05, k));
// 방금 펼친 묶음에 맞출 때 이보다 작게 줄이지 않는다 — 11px 라벨이 8px 아래로 내려가면 못 읽는다
const 읽히는배 = 0.75;
const 움직임줄임 = (): boolean => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const 자리글 = (x: number, y: number): string => `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
const 봄글 = (v: 봄): string => `translate(${v.x.toFixed(1)} ${v.y.toFixed(1)}) scale(${v.k.toFixed(4)})`;
// 펼치면 딸린 줄이 묶음 자리에서 뻗어 나온다 — 약 0.4초, 끝으로 갈수록 느려진다
const 자라는걸음 = 1 / 24;
const 느리게 = (g: number): number => 1 - Math.pow(1 - g, 3);

/** 자리를 바로 적을 요소 하나. 줄이 null 이면 기능 묶음이고, 아니면 그 묶음에 딸린 요구사항 · 케이스다 */
interface 요소 {
  p: 점;
  종류: 마디종류;
  마디: SVGGElement;
  라벨: Element | null;
  선: SVGLineElement | null;
  줄: 덩이줄 | null;
  부모줄: 덩이줄 | null;
  라벨쪽: number;
}

/**
 * `준비` — 요구사항 표가 와서 svg 가 그려졌나. `묶음폭` — 기능 묶음마다 라벨 폭(차례는 요구사항 표 그대로). `덩이들` — 펼친 묶음마다 딸린 줄의 자리.
 * 돌려주는 `그림판` · `뿌리` 를 svg 와 그 안의 g 에 단다
 */
export function use그래프움직임({ 준비, 마디들, 묶음폭, 덩이들 }: { 준비: boolean; 마디들: 보이는마디[]; 묶음폭: { id: string; 라벨폭: number }[]; 덩이들: ReadonlyMap<string, 덩이> }) {
  const 그림판 = useRef<SVGSVGElement>(null);
  const 뿌리 = useRef<SVGGElement>(null);
  const 점들 = useRef<Map<string, 점>>(new Map());
  const 놓인덩이 = useRef(덩이들);
  // 묶음마다 딸린 줄이 얼마나 뻗었나(0~1)
  const 자람 = useRef<Map<string, number>>(new Map());
  const 서명 = useRef('');
  const 온도 = useRef(0);
  const 남은걸음 = useRef(0);
  // 방금 펼친 묶음 — 화면을 그 묶음에 맞춘다. 접었거나 모두 펼쳤으면 null 이라 전체에 맞춘다
  const 초점 = useRef<string | null>(null);
  const 본 = useRef<봄>({ x: 0, y: 0, k: 1 });
  // 사람이 끌거나 확대하면 끈다 — 손댄 화면을 그림이 도로 끌어가지 않는다. 펼치거나 접으면 다시 켠다
  const 따라가기 = useRef(true);
  const 장면 = useRef(0);
  const 끌기 = useRef<{ x: number; y: number; 끌었나: boolean } | null>(null);
  const 요소들 = useRef<요소[]>([]);

  // jsdom 은 크기를 0 으로 준다 — 그때는 흔한 화면 크기로 정한다
  const 크기 = (): [number, number] => [그림판.current?.clientWidth || 1000, 그림판.current?.clientHeight || 620];
  const 맞춤 = (): 봄 => {
    const [폭, 높이] = 크기();
    // 그 묶음이 아직 펼쳐져 있을 때만 초점이다 — 애플리케이션을 옮겨 묶음이 없어졌으면 전체에 맞춘다
    const 본것 = 초점.current !== null && 놓인덩이.current.has(초점.current) ? 초점.current : null;
    // 방금 펼친 묶음이 있으면 그 묶음과 접힌 묶음들만 담는다 — 먼저 펼쳐 둔 묶음까지 다 담으면 펼칠 때마다 글자가 못 읽게 작아진다. 그래도 넘치면 읽히는 크기에서 멈춘다
    const b = 테두리(본것 === null ? 점들.current : new Map([...점들.current].filter(([id, p]) => id === 본것 || p.덩이폭 === 0)));
    const 맞는배 = Math.min(1, (폭 - 여백.옆 * 2) / Math.max(1, b.x1 - b.x0), (높이 - 여백.위 - 여백.아래) / Math.max(1, b.y1 - b.y0));
    const k = 봄제한(본것 === null ? 맞는배 : Math.max(읽히는배, 맞는배));
    return { k, x: 폭 / 2 - (k * (b.x0 + b.x1)) / 2, y: (높이 + 여백.위 - 여백.아래) / 2 - (k * (b.y0 + b.y1)) / 2 };
  };
  const 봄그리기 = (v: 봄) => {
    본.current = v;
    뿌리.current?.setAttribute('transform', 봄글(v));
  };
  // 자리는 React 를 거치지 않고 바로 적는다 — 다 펼치면 마디가 천 건이 넘어 장면마다 다시 그리면 끊긴다. JSX 는 자리 속성을 아예 안 쥔다
  const 요소모으기 = () => {
    const 선들 = new Map([...(뿌리.current?.querySelectorAll<SVGLineElement>('.pg-edge[data-id]') ?? [])].map((선) => [선.dataset.id, 선]));
    const 부모 = new Map(마디들.map((m) => [m.id, m]));
    요소들.current = [...(뿌리.current?.querySelectorAll<SVGGElement>('.pg-node[data-id]') ?? [])].flatMap((마디): 요소[] => {
      const m = 부모.get(마디.dataset.id ?? '');
      if (m === undefined || m.부모 === null) return [];
      // 요구사항은 묶음에, 케이스는 요구사항을 거쳐 묶음에 딸린다
      const 묶음id = m.종류 === 'feature' ? m.id : m.종류 === 'req' ? m.부모 : (부모.get(m.부모)?.부모 ?? '');
      const p = 점들.current.get(묶음id);
      const 줄 = m.종류 === 'feature' ? null : (덩이들.get(묶음id)?.줄.get(m.id) ?? null);
      if (p === undefined || (m.종류 !== 'feature' && 줄 === null)) return [];
      const 부모줄 = m.종류 === 'case' ? (덩이들.get(묶음id)?.줄.get(m.부모) ?? null) : null;
      return [{ p, 종류: m.종류, 마디, 라벨: 마디.querySelector('.pg-label'), 선: 선들.get(m.id) ?? null, 줄, 부모줄, 라벨쪽: 0 }];
    });
  };
  const 자리그리기 = () => {
    for (const 것 of 요소들.current) {
      const { p, 줄, 부모줄, 선 } = 것;
      const 바깥 = p.왼쪽 ? -1 : 1;
      const g = 줄 === null ? 0 : 느리게(자람.current.get(p.id) ?? 1);
      const [x, y] = 줄 === null ? [p.x, p.y] : [p.x + 바깥 * 줄.x * g, p.y + 줄.y * g];
      것.마디.setAttribute('transform', 자리글(x, y));
      // 딸린 줄은 바깥쪽에 선다. 펼친 묶음은 그 자리를 내주고 제 라벨을 안쪽에 둔다
      const 라벨쪽 = 줄 === null && 놓인덩이.current.has(p.id) ? -바깥 : 바깥;
      if (것.라벨 !== null && 것.라벨쪽 !== 라벨쪽) {
        것.라벨쪽 = 라벨쪽;
        것.라벨.setAttribute('x', String(라벨쪽 * (반지름[것.종류] + 라벨틈)));
        것.라벨.setAttribute('text-anchor', 라벨쪽 < 0 ? 'end' : 'start');
      }
      if (선 === null) continue;
      const [부모x, 부모y] = 줄 === null ? [0, 0] : 부모줄 === null ? [p.x, p.y] : [p.x + 바깥 * 부모줄.x * g, p.y + 부모줄.y * g];
      선.setAttribute('x1', 부모x.toFixed(1));
      선.setAttribute('y1', 부모y.toFixed(1));
      선.setAttribute('x2', x.toFixed(1));
      선.setAttribute('y2', y.toFixed(1));
    }
  };
  /** 딸린 줄을 한 걸음 더 뻗는다. 다 뻗었으면 false */
  const 자라기 = (걸음: number): boolean => {
    let 더 = false;
    for (const id of 놓인덩이.current.keys()) {
      const g = Math.min(1, (자람.current.get(id) ?? 0) + 걸음);
      자람.current.set(id, g);
      더 = 더 || g < 1;
    }
    return 더;
  };
  const 실행 = () => {
    if (움직임줄임()) {
      자라기(1);
      끝까지(점들.current, 온도.current);
      온도.current = 0;
      자리그리기();
      if (따라가기.current) 봄그리기(맞춤());
      return;
    }
    if (장면.current !== 0) return;
    const 걸음 = () => {
      장면.current = 0;
      let 더 = 자라기(자라는걸음);
      if (온도.current >= 멈춤온도) {
        한걸음(점들.current, 온도.current);
        온도.current = 식히기(온도.current);
        남은걸음.current = 더푸는걸음;
        더 = true;
      } else if (남은걸음.current > 0) {
        // 다 식었는데 아직 겹친 네모가 있으면 떨어질 때까지 더 간다. 한 장면에 네 걸음씩 — 여럿을 펼쳤으면 갈 길이 멀다
        for (let 번 = 0; 번 < 4 && 남은걸음.current > 0; 번 += 1) 남은걸음.current = 한걸음(점들.current, 0) ? 남은걸음.current - 1 : 0;
        더 = true;
      }
      자리그리기();
      if (따라가기.current) {
        // 묶음이 퍼지는 동안 화면이 조금씩 따라간다 — 다 퍼진 뒤 한 번에 옮기면 그림이 튄다
        const [지금, 끝] = [본.current, 맞춤()];
        const 남음 = Math.abs(끝.x - 지금.x) + Math.abs(끝.y - 지금.y) + Math.abs(끝.k - 지금.k) * 500;
        봄그리기(남음 < 0.5 ? 끝 : { x: 지금.x + (끝.x - 지금.x) * 0.16, y: 지금.y + (끝.y - 지금.y) * 0.16, k: 지금.k + (끝.k - 지금.k) * 0.16 });
        더 = 더 || 남음 >= 0.5;
      }
      if (더) 장면.current = requestAnimationFrame(걸음);
    };
    장면.current = requestAnimationFrame(걸음);
  };

  // 그리기 전에 점을 맞춘다 — 뒤에 하면 새 마디가 한 장면 동안 왼쪽 위 구석에 찍혔다 옮겨 간다
  useLayoutEffect(() => {
    if (!준비) return;
    const 처음 = 점들.current.size === 0;
    점들.current = 점맞추기(점들.current, 묶음폭);
    놓인덩이.current = 덩이들;
    // [왼쪽, 오른쪽]에 이미 펼쳐 둔 줄의 높이 — 방금 펼친 묶음은 덜 찬 쪽으로 보낸다. 한쪽에만 쌓이면 그림이 세로로 길어진다
    const 찬높이 = [0, 0];
    for (const p of 점들.current.values()) if (p.덩이폭 > 0 && 덩이들.has(p.id)) 찬높이[p.왼쪽 ? 0 : 1]! += p.덩이높이;
    // 네모는 펼치자마자 다 큰 크기다 — 딸린 줄이 뻗는 동안 이웃 묶음이 먼저 자리를 내준다
    for (const p of 점들.current.values()) {
      const 덩이 = 덩이들.get(p.id);
      if (덩이 === undefined) 자람.current.delete(p.id);
      else if (p.덩이폭 === 0) {
        // 두 쪽이 같으면 지금 선 쪽에 둔다 — 가운데를 가로질러 가지 않는다
        if (찬높이[0] !== 찬높이[1]) p.왼쪽 = 찬높이[0]! < 찬높이[1]!;
        찬높이[p.왼쪽 ? 0 : 1]! += 덩이.높이;
      }
      p.덩이폭 = 덩이?.폭 ?? 0;
      p.덩이높이 = 덩이?.높이 ?? 0;
    }
    요소모으기();
    자리그리기();
    // 마지막 결과가 늦게 와 판정 색만 변경될 때는 다시 흔들지 않는다 — 자리에 드는 값이 변경됐을 때만 다시 움직인다
    const 지금서명 = [...점들.current.values()].map((p) => `${p.id}:${String(p.라벨폭)}:${String(덩이들.get(p.id)?.폭 ?? 0)}:${String(덩이들.get(p.id)?.높이 ?? 0)}`).join('|');
    if (지금서명 === 서명.current) return;
    서명.current = 지금서명;
    온도.current = 처음 ? 처음온도 : Math.max(온도.current, 다시온도);
    따라가기.current = true;
    if (처음) 봄그리기(맞춤());
    실행();
    // 실행 · 맞춤은 ref 만 읽어 장면마다 같은 일을 한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [마디들, 덩이들, 묶음폭, 준비]);

  useEffect(
    () => () => {
      cancelAnimationFrame(장면.current);
      // 개발 모드는 effect 를 한 번 더 실행한다 — 다시 붙었을 때 움직임이 이어지게 비워 둔다
      장면.current = 0;
      서명.current = '';
    },
    [],
  );

  // 휠은 확대다. React 의 onWheel 은 passive 라 페이지 스크롤을 못 막는다
  useEffect(() => {
    const el = 그림판.current;
    if (el === null) return undefined;
    const 굴림 = (e: WheelEvent) => {
      e.preventDefault();
      const 상자 = el.getBoundingClientRect();
      확대(Math.exp(-e.deltaY * 0.0015), e.clientX - 상자.left, e.clientY - 상자.top);
    };
    el.addEventListener('wheel', 굴림, { passive: false });
    return () => el.removeEventListener('wheel', 굴림);
    // 처음에는 Loading 이라 svg 가 없다 — 요구사항 표가 온 뒤에 건다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [준비]);

  function 확대(배: number, cx = 크기()[0] / 2, cy = 크기()[1] / 2) {
    따라가기.current = false;
    const v = 본.current;
    const k = 봄제한(v.k * 배);
    봄그리기({ k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k });
  }

  const 다시맞추기 = () => {
    초점.current = null;
    따라가기.current = true;
    실행();
  };
  // 포인터를 svg 에 붙잡아 두면 누름이 마디가 아니라 svg 에 떨어진다 — 붙잡지 않고 끈 거리만 센다
  const 누름 = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button === 0) 끌기.current = { x: e.clientX, y: e.clientY, 끌었나: false };
  };
  const 움직임 = (e: PointerEvent<SVGSVGElement>) => {
    const 앞 = 끌기.current;
    if (앞 === null || e.buttons === 0) return;
    const [dx, dy] = [e.clientX - 앞.x, e.clientY - 앞.y];
    if (!앞.끌었나 && Math.hypot(dx, dy) < 4) return;
    끌기.current = { x: e.clientX, y: e.clientY, 끌었나: true };
    따라가기.current = false;
    봄그리기({ ...본.current, x: 본.current.x + dx, y: 본.current.y + dy });
  };
  // 끌다가 마디 위에서 손을 떼면 그 마디가 눌린다 — 끈 뒤의 누름은 삼킨다
  const 끈뒤누름막기 = (e: MouseEvent) => {
    if (끌기.current?.끌었나 !== true) return;
    e.preventDefault();
    e.stopPropagation();
    끌기.current = null;
  };
  /** 방금 펼친 묶음의 키를 알린다. 접었거나 모두 펼쳤으면 null — 다음 맞춤이 전체를 담는다 */
  const 초점두기 = (id: string | null) => {
    초점.current = id;
  };
  return { 그림판, 뿌리, 확대, 다시맞추기, 초점두기, 누름, 움직임, 끈뒤누름막기 };
}
