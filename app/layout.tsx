// 작성: 2026-12-09 04:18 KST
// 모든 화면의 공통 틀. 아래쪽에 커밋 번호(build-sha)와 제출자(submitter)를 보여 줌(공고 2.6.9항)
import type { Metadata } from 'next';
import { shortSha } from '@/lib/footer';
import './globals.css';

export const metadata: Metadata = {
  title: '퀴즈 대회',
  description: '공정한 온라인 퀴즈 대회',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body>
        <main>{children}</main>
        <footer className="site-footer">
          <span data-testid="build-sha">{shortSha(process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA)}</span>
          {' '}
          <span data-testid="submitter">{process.env.NEXT_PUBLIC_SUBMITTER}</span>
        </footer>
      </body>
    </html>
  );
}
