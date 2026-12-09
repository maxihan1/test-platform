// 자식 프로세스의 stdout 조각을 모아 완성된 진행 줄만 내놓는다. 청크 경계는 줄 경계와 무관하다 (SPEC §5.2)

import { PROGRESS_MARKER, type StepProgress } from '@platform/kit';

export interface ProgressCollector<T = StepProgress> {
  push(chunk: string): T[];
}

// 표시자를 받는 것은 프로시저 판정 줄(CASE_MARKER)도 실행 중에 같은 방식으로 모으려고다 (도메인/러너 §5.2 진행)
export function createProgressCollector<T = StepProgress>(marker: string = PROGRESS_MARKER): ProgressCollector<T> {
  let pending = '';

  return {
    push(chunk) {
      pending += chunk;
      const lines = pending.split(/\r?\n/);
      // 개행이 아직 안 온 마지막 조각은 다음 청크와 이어 붙여야 한다
      pending = lines.pop() ?? '';

      const found: T[] = [];
      for (const line of lines) {
        if (!line.startsWith(marker)) continue;
        try {
          found.push(JSON.parse(line.slice(marker.length)) as T);
        } catch {
          // 진행 표시가 깨졌다고 실행까지 죽이지 않는다. 판정은 결과 줄이 하고 이건 곁다리다
        }
      }
      return found;
    },
  };
}
