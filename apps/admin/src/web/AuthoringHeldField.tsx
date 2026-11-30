// 보류 케이스 한 줄을 펼쳤을 때의 입력 칸 하나 — 칸 글자를 서버가 받는 값으로 바꾸는 규칙도 여기 있다 (AuthoringHeld.tsx 에서 300줄을 넘어 뗐다)

import type { AuthoringHeldField, AuthoringHeldValue } from './api.js';
import { use말 } from './i18n.js';

export const 칸이름 = (f: AuthoringHeldField): string => `${f.side}.${f.key}`;

/** 칸 글자를 서버가 받는 값으로. 빈 칸은 undefined, 숫자가 아니면 null */
export function 값으로(f: AuthoringHeldField, 글: string): AuthoringHeldValue | undefined | null {
  if (글.trim() === '') return undefined;
  if (f.type === 'number') return Number.isFinite(Number(글)) ? Number(글) : null;
  if (f.type === 'boolean') return 글 === 'true';
  return 글;
}

export function 입력칸({ f, 값, 바꿈, 벗어남 }: { f: AuthoringHeldField; 값: string; 바꿈: (v: string) => void; 벗어남: (v: string) => void }) {
  const t = use말();
  const id = `held-${칸이름(f)}`;
  // 고르기는 고르는 순간이 곧 벗어남이다 — blur 를 기다리면 고르고 딴 데를 누르기 전까지 저장이 안 된다
  const 고르기 = (보기: { v: string; 글: string }[]) => (
    <select id={id} value={값} onChange={(e) => { 바꿈(e.target.value); 벗어남(e.target.value); }}>
      <option value="">—</option>
      {보기.map((o) => (
        <option key={o.v} value={o.v}>
          {o.글}
        </option>
      ))}
    </select>
  );
  return (
    <div className="held-field">
      <span className="held-side">{f.side === 'params' ? t('넣을 값') : t('기대 결과')}</span>
      <label htmlFor={id}>{f.description}</label>
      {f.type === 'boolean' ? (
        고르기([{ v: 'true', 글: t('예') }, { v: 'false', 글: t('아니오') }])
      ) : f.type === 'enum' ? (
        고르기((f.options ?? []).map((o) => ({ v: o, 글: o })))
      ) : (
        <input
          id={id}
          value={값}
          inputMode={f.type === 'number' ? 'decimal' : undefined}
          placeholder={f.type === 'number' ? t('숫자') : t('글자')}
          onChange={(e) => 바꿈(e.target.value)}
          onBlur={(e) => 벗어남(e.target.value)}
        />
      )}
    </div>
  );
}

