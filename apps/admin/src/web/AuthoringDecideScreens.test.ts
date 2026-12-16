import { describe, expect, it } from 'vitest';

import { 화면이름, 화면자리 } from './AuthoringDecideScreens.js';

describe('결정 필요 › 테스트가 확인하지 않은 화면의 이름', () => {
  it('기록된 이름이 있으면 그 이름이 먼저다', () => {
    expect(화면이름('app:.MainActivity/4dcba8de408e', '홈')).toBe('홈');
    expect(화면자리('app:.MainActivity/4dcba8de408e', '홈')).toBe('MainActivity');
  });

  it('이름이 없고 주소 끝이 기계 번호면 이름 없는 화면이다', () => {
    expect(화면이름('app:.MainActivity/1f4afe58a600', '')).toBeNull();
    expect(
      화면이름('app:com.android.permissioncontroller.permission.ui.GrantPermissionsActivity/com.android.permissioncontroller:id/content_container', ''),
    ).toBeNull();
    expect(화면자리('app:com.android.permissioncontroller.permission.ui.GrantPermissionsActivity/x', '')).toBe('GrantPermissionsActivity');
  });

  it('이름이 없어도 주소 끝이 사람 말이면 그것을 쓴다', () => {
    expect(화면이름('app:.SettingsActivity/notifications', '')).toBe('notifications');
  });

  it('웹 화면은 이름이 없으면 주소 그대로이고, 이름이 있으면 주소를 아래 줄에 남긴다', () => {
    expect(화면이름('/settings/profile', '')).toBe('/settings/profile');
    expect(화면자리('/settings/profile', '')).toBe('');
    expect(화면자리('/settings/profile', '프로필 설정')).toBe('/settings/profile');
  });
});
