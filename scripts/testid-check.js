// 작성: 2026-12-12 01:37 KST
// 공고 2.6.11항 표지 점검 코드(12/4판 PDF의 표지 목록·계산과 같음). 콘솔에 찍고 같은 글을 돌려주게만 바꿈(과제 14-4, Playwright MCP로 배포 화면마다 실행)
(() => {
  const ALL = ['login-email', 'login-password', 'login-submit', 'login-github', 'logout', 'contest-title',
    'contest-starts',
    'contest-ends', 'contest-save', 'contest-new', 'question-body', 'question-choice-1',
    'question-choice-2', 'question-choice-3',
    'question-choice-4', 'question-correct', 'question-save', 'source-text', 'source-save', 'ai-draft',
    'question-criterion',
    'question-evidence', 'question-evidence-source', 'question-approve', 'contest-link', 'start-attempt',
    'attempt-question',
    'answer-choice', 'leave-count', 'submit-answers', 'result', 'my-answers', 'my-score', 'my-answer-row',
    'my-choice',
    'correct-choice', 'my-answers-link', 'leaderboard-row', 'rank', 'name', 'score', 'elapsed',
    'leaderboard-link', 'build-sha', 'submitter'];
  const here = [...new Set([...document.querySelectorAll('[data-testid]')]
    .map((e) => e.getAttribute('data-testid')))];
  const ok = ALL.filter((t) => here.includes(t));
  const bad = here.filter((t) => !ALL.includes(t));
  const text = `① 이 화면에 있는 공고 표지 ${ok.length}개: ${ok.join(', ') || '없음'}\n`
    + `② 공고에 없는 이름(오타 의심) ${bad.length}개: ${bad.join(', ') || '없음'}`;
  console.log(text);
  return text;
})();
