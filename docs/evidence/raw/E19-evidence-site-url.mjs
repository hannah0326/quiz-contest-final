// 작성: 2026-12-11 00:45 KST (E19 재현 스크립트, 원래 위치는 세션 임시 폴더)
// 보안 리뷰 3 A·B·C 재현(고치기 전 판의 lib/site-url.ts, lib/login-error.ts를 그대로 불러 실행)
import { siteUrl } from 'file:///C:/Users/shinh/Study_07/lib/site-url.ts';
import { readFileSync } from 'node:fs';
const show = (label, env) => {
  let out; try { out = siteUrl(env); } catch (e) { out = 'ERROR ' + e.message; }
  console.log(label.padEnd(44), '=>', JSON.stringify(out));
};
console.log('--- A: 미리보기 배포에서 로그인하면 운영 주소로 돌아감');
show('A preview (VERCEL_URL=quiz-git-feat.vercel.app)', { VERCEL_ENV: 'preview', VERCEL_URL: 'quiz-git-feat.vercel.app', VERCEL_PROJECT_PRODUCTION_URL: 'quiz-contest.vercel.app' });
console.log('--- B: SITE_URL 검사 없음, 운영에서 값이 없으면 localhost');
show('B1 SITE_URL 스킴 없음', { SITE_URL: 'quiz-contest.vercel.app' });
show('B2 SITE_URL 앞뒤 공백', { SITE_URL: ' https://quiz-contest.vercel.app ' });
show('B3 운영(NODE_ENV=production) 값 없음', { NODE_ENV: 'production' });
console.log('--- C: 코드 타입과 문구 표가 따로 선언됨(lib/login-error.ts)');
readFileSync('C:/Users/shinh/Study_07/lib/login-error.ts', 'utf8').split('\n').forEach((l, i) => { if (/MESSAGES =|LoginErrorCode =/.test(l)) console.log(`${i + 1}: ${l}`); });
