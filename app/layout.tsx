// 작성: 2026-12-09 04:18 KST
// 모든 화면의 공통 틀(2026-12-12 디자인: 위쪽 띠와 제목 글꼴 더함). 아래쪽에 커밋 번호(build-sha)와 제출자(submitter)를 보여 줌(공고 2.6.9항)
import type { Metadata } from 'next';
import { Jua } from 'next/font/google';
import Link from 'next/link';
import { shortSha } from '@/lib/footer';
import './globals.css';

// 제목용 둥근 글꼴(과제 14 디자인). 한글 글꼴이라 미리 받기(preload)는 끔
const jua = Jua({ weight: '400', preload: false, display: 'swap', variable: '--font-fun' });

export const metadata: Metadata = {
  title: '퀴즈 대회',
  description: '공정한 온라인 퀴즈 대회',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={jua.variable}>
      <body>
        <header className="site-header">
          <Link href="/" className="site-logo">
            🏆 퀴즈 대회
          </Link>
        </header>
        <main className="site-main">{children}</main>
        <footer className="site-footer">
          <span data-testid="build-sha">{shortSha(process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA)}</span>
          {' '}
          <span data-testid="submitter">{process.env.NEXT_PUBLIC_SUBMITTER}</span>
        </footer>
      </body>
    </html>
  );
}
