// 나누기 계획이 한 묶음으로 뭉쳤을 때 묶음을 잇는 데이터를 알리는 계획 검사 경고 줄을 만든다 (작성 §3.6 "★ 멀티 디바이스" "검증" 1)

import { type 계획줄, type 나누기계획, 묶기 } from '../apps/admin/src/catalog/devicePlan.js';
import { 계획틀림이름인가 } from './authoring-phone-plan.js';

const 가장큰 = (줄들: readonly 계획줄[]): string[] => 묶기(줄들).reduce<string[]>((큰, m) => (m.ids.length > 큰.length ? m.ids : 큰), []);
const 빼기 = (줄들: readonly 계획줄[], 이름: string): 계획줄[] => 줄들.map((u) => ({ ...u, reads: u.reads.filter((x) => x !== 이름), writes: u.writes.filter((x) => x !== 이름) }));

/**
 * 가장 큰 묶음이 계획 줄의 절반을 넘으면, 그 묶음에서 쓰는 데이터 가운데 빼면 가장 큰 묶음이 작아지는 이름을 많이 작아지는 순서로 다섯까지 알린다.
 * 그런 이름이 없어도(seed 줄로만 이어졌거나 여러 이름이 같은 줄들을 잇는 때) 첫 줄과 seed 줄은 알린다. 가장 뭉친 계획에서 경고가 사라지지 않게다. 한 줄짜리 묶음은 나눌 것이 없어 알리지 않는다.
 * MDA 는 184줄 중 148줄이 한 묶음이라 디바이스 두 대를 선택해도 대부분 한 대로 실행했다. 바꾼번호들은 이번 작성이 쓰거나 수정한 줄이고 null 이면(바뀐 파일을 못 읽었으면) 그 줄은 적지 않는다
 */
export function 뭉침말(계획: 나누기계획, 바꾼번호들: readonly string[] | null): string[] {
  const 큰 = 가장큰(계획.units);
  if (큰.length <= 1 || 큰.length * 2 <= 계획.units.length) return [];
  const 안 = 계획.units.filter((u) => 큰.includes(u.id));
  const 후보 = [...new Set(안.flatMap((u) => u.writes))]
    .map((이름) => ({ 이름, 뺀: 가장큰(빼기(계획.units, 이름)).length, 쓴: 계획.units.filter((u) => u.writes.includes(이름)).map((u) => u.id) }))
    .filter((x) => x.뺀 < 큰.length)
    .sort((a, b) => a.뺀 - b.뺀)
    .slice(0, 5);
  const 바꾼 = 바꾼번호들 === null ? null : new Set(바꾼번호들);
  const 꼬리 = (x: (typeof 후보)[number]) => {
    if (계획틀림이름인가(x.이름)) return ' · 계획 틀림 이름이라 작성이 빼지 않는다';
    if (바꾼 === null) return '';
    const 들 = x.쓴.filter((id) => 바꾼.has(id));
    if (들.length === 0) return ' · 이번에 쓰거나 수정한 줄은 쓰지 않는다';
    return 들.length === x.쓴.length ? ` · 쓰는 줄이 모두 이번에 쓰거나 수정한 줄(${들.join(' · ')})이다` : ` · 이번에 쓰거나 수정한 줄 가운데 쓰는 줄 ${들.join(' · ')} · 다른 줄도 써서 이 줄만 옮겨서는 묶음이 그대로다`;
  };
  const 다룸 = (이름: string) => 계획.units.filter((u) => u.reads.includes(이름) || u.writes.includes(이름)).length;
  const 시드 = 안.filter((u) => u.seed).length;
  // 한 줄이라도 쓰면 그 데이터를 다루는 줄이 모두 한 묶음이라(묶기) 쓰는 줄이 모두 이번 줄일 때만 이 작성이 묶음을 줄일 수 있다
  const 고칠것 = 후보.length > 0 && (바꾼 === null || 후보.some((x) => !계획틀림이름인가(x.이름) && x.쓴.every((id) => 바꾼.has(id))));
  return [
    `가장 큰 묶음이 계획 ${계획.units.length}줄 가운데 ${큰.length}줄이다. 디바이스를 여러 대 선택해도 이 묶음은 한 대에서 차례로 실행한다. ${후보.length === 0 ? '데이터 하나를 빼서 이 묶음이 작아지지는 않는다' : '빼면 이 묶음이 작아지는 데이터는 이렇다'}`,
    ...후보.map((x) => `"${x.이름}" 다루는 줄 ${다룸(x.이름)} · 쓰는 줄 ${x.쓴.length} · 빼면 가장 큰 묶음 ${x.뺀}줄${꼬리(x)}`),
    ...(시드 === 0 ? [] : [`seed: true 인 줄 ${시드}줄도 이 묶음에 있다. seed 줄은 묶기 규칙대로 모두 한 묶음이다`]),
    고칠것
      ? '쓰는 줄이 모두 이번에 쓰거나 수정한 줄인 데이터만 이 작성이 묶음을 줄일 수 있다. 그 줄이 그 데이터를 정말 변경하는지 본다. 읽기만 하면 writes 에서 reads 로 옮긴다. 확실하지 않으면 그대로 둔다'
      : '이번에 쓰거나 수정한 줄만 옮겨서 작아지는 데이터가 없다. 이 작성에서 수정할 것은 없다',
  ];
}
