// 새 작성 막힘이 진행 중인 fun QA 측정 때문인지 가리는 함수를 본다
import { describe, expect, it } from 'vitest';

import { ApiError } from './api.js';
import { 측정막힘 } from './authoringNewText.js';

describe('측정막힘', () => {
  it('막은 번호가 전부 진행 중인 측정이면 그 번호들이고, 하나라도 다른 작성이거나 다른 오류면 null 이다', () => {
    expect(측정막힘(new ApiError(409, 'AUTHORING_OPEN', '16200'), [16200, 16190])).toEqual([16200]);
    expect(측정막힘(new ApiError(409, 'AUTHORING_OPEN', '16200,6101'), [16200])).toBeNull();
    expect(측정막힘(new ApiError(409, 'AUTHORING_OPEN', '6101'), [])).toBeNull();
    expect(측정막힘(new ApiError(500, 'boom', '16200'), [16200])).toBeNull();
  });
});
