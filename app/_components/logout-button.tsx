// 작성: 2026-12-10 15:55 KST
// 로그아웃 단추(공고 2.6.2항 표지 logout)
import { signOut } from '@/app/actions/auth';

export function LogoutButton() {
  return (
    <form action={signOut}>
      <button data-testid="logout" type="submit">
        로그아웃
      </button>
    </form>
  );
}
