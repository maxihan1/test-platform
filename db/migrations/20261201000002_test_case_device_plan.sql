-- 카탈로그의 멀티 디바이스 칸 — 케이스 선언의 devices 와 폴더 device-plan.json 의 나누기 계획 (docs/spec/공통/4-데이터모델.md 「멀티 디바이스 칸」 · 도메인/작성 §3.6 「★ 멀티 디바이스」)

-- migrate:up

-- 스캐너가 채우고 다시 스캔하면 덮어쓴다. 멀티 디바이스 케이스만 2 이고 그 밖은 NULL
ALTER TABLE test_case ADD COLUMN devices SMALLINT CHECK (devices IS NULL OR devices = 2);
-- 계획의 「읽는 데이터」 · 「바꾸는 데이터」 · seed. 프로시저 안 케이스는 그 프로시저 줄 값을 같이 든다. 계획이 없으면 셋 다 NULL
ALTER TABLE test_case ADD COLUMN plan_reads TEXT[];
ALTER TABLE test_case ADD COLUMN plan_writes TEXT[];
ALTER TABLE test_case ADD COLUMN plan_seed BOOLEAN;
ALTER TABLE test_case ADD CONSTRAINT test_case_plan_check
  CHECK ((plan_reads IS NULL) = (plan_writes IS NULL) AND (plan_reads IS NULL) = (plan_seed IS NULL));

-- migrate:down

ALTER TABLE test_case DROP CONSTRAINT IF EXISTS test_case_plan_check;
ALTER TABLE test_case DROP COLUMN IF EXISTS plan_seed;
ALTER TABLE test_case DROP COLUMN IF EXISTS plan_writes;
ALTER TABLE test_case DROP COLUMN IF EXISTS plan_reads;
ALTER TABLE test_case DROP COLUMN IF EXISTS devices;
