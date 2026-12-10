// 작성: 2026-12-11 00:31 KST
// 보안 리뷰 2 지적 1·2번 시험
// 1번: 깃허브 로그인 뒤 돌아올 주소를 요청 헤더가 아니라 정해 둔 값으로 만듦
// 2번: /login 주소로는 글 대신 코드값만 받고, 화면 글은 서버가 정해 둔 문구로 바꿈
import { describe, expect, it } from 'vitest';
import { siteUrl } from '@/lib/site-url';
import { loginErrorMessage } from '@/lib/login-error';

describe('siteUrl', () => {
  it('SITE_URL이 있으면 그 값을 씀(끝의 / 는 뗌)', () => {
    expect(siteUrl({ SITE_URL: 'https://quiz.example.com/' })).toBe('https://quiz.example.com');
  });

  it('SITE_URL이 없고 Vercel이면 Vercel이 정한 운영 주소에 https를 붙임', () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'quiz.vercel.app' })).toBe('https://quiz.vercel.app');
  });

  it('둘 다 없으면(로컬 개발) http://localhost:3000', () => {
    expect(siteUrl({})).toBe('http://localhost:3000');
  });

  // 보안 리뷰 3(E19) A: 실제 접속 주소를 SITE_URL로 적으면 Vercel 값보다 먼저 씀
  it('SITE_URL과 Vercel 운영 주소가 둘 다 있으면 SITE_URL을 씀', () => {
    expect(siteUrl({ SITE_URL: 'https://quiz.example.com', VERCEL_PROJECT_PRODUCTION_URL: 'quiz.vercel.app' })).toBe(
      'https://quiz.example.com',
    );
  });

  // 보안 리뷰 3(E19) B: SITE_URL 값 검사, 운영에서 값이 없으면 localhost로 보내지 않음
  it('SITE_URL의 앞뒤 공백과 경로는 떼고 주소(origin)만 씀', () => {
    expect(siteUrl({ SITE_URL: ' https://quiz.example.com/app/ ' })).toBe('https://quiz.example.com');
  });

  it('SITE_URL에 https:// 가 없으면 오류', () => {
    expect(() => siteUrl({ SITE_URL: 'quiz.example.com' })).toThrow(/SITE_URL/);
    expect(() => siteUrl({ SITE_URL: 'localhost:3000' })).toThrow(/SITE_URL/);
  });

  it('운영(NODE_ENV=production)에서 SITE_URL도 Vercel 값도 없으면 오류', () => {
    expect(() => siteUrl({ NODE_ENV: 'production' })).toThrow(/SITE_URL/);
  });
});

describe('loginErrorMessage', () => {
  it('정해 둔 코드는 「실패」로 시작하는 정해 둔 문구로 바꿈', () => {
    expect(loginErrorMessage('github-start')).toBe('실패: 깃허브 로그인을 시작하지 못함');
    expect(loginErrorMessage('github-callback')).toBe('실패: 깃허브 로그인을 마치지 못함');
  });

  it('주소에 넣은 아무 글은 화면에 보이지 않음', () => {
    expect(loginErrorMessage('실패: 보안 점검 중, 비밀번호를 보내세요')).toBeUndefined();
    expect(loginErrorMessage(undefined)).toBeUndefined();
    expect(loginErrorMessage(['github-start'])).toBeUndefined();
  });

  it('객체 속성 이름(toString 등)으로 문구를 꺼내지 못함', () => {
    expect(loginErrorMessage('toString')).toBeUndefined();
    expect(loginErrorMessage('__proto__')).toBeUndefined();
    expect(loginErrorMessage('constructor')).toBeUndefined();
  });
});
