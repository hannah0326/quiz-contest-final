// 작성: 2026-12-12 03:25 KST
// 화면마다 보이는 <main>은 하나(E40): 모든 화면을 감싸는 app/layout.tsx의 <main className="site-main">만 두고,
// 화면 파일(app/**/page.tsx 등)은 <main>을 또 두지 않음
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return p.endsWith('.tsx') ? [p] : [];
  });
}

describe('<main> 겹침 없음', () => {
  it('app/layout.tsx에만 <main>이 1개 있음', () => {
    const layout = readFileSync(join('app', 'layout.tsx'), 'utf8');
    expect(layout.match(/<main[\s>]/g)?.length).toBe(1);
  });
  it('다른 화면 파일에는 <main>이 없음', () => {
    const withMain = tsxFiles('app')
      .filter((p) => p !== join('app', 'layout.tsx'))
      .filter((p) => /<main[\s>]/.test(readFileSync(p, 'utf8')));
    expect(withMain).toEqual([]);
  });
});
