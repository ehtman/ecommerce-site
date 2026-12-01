# Git workflow

This repo uses the same **stacked branches** model as the backend repo. The full explanation (merge forward, why no rebase, tags) is in [`shopease-learning/docs/guides/git-workflow.md`](../../../shopease-learning/docs/guides/git-workflow.md). Short version for the client:

```mermaid
gitGraph
  commit id: "11 scaffold … docs"
  branch 12-account
  checkout 12-account
  commit id: "12 api/pages/tests/docs"
  branch 13-catalog
  checkout 13-catalog
  commit id: "13 …"
```

- `main` = step 11 (foundation + auth).
- Each new branch is created **from the previous step's branch**: `git checkout 12-account && git checkout -b 13-catalog`.
- Study a step: `git diff 12-account..13-catalog --stat`, `git log --oneline 12-account..13-catalog`.

## Fixing a bug in an earlier step ("merge forward")

```bash
git checkout 12-account          # fix it where it was born
# ...fix + npm test...
git commit -m "fix(account): ..."
git checkout 13-catalog && git merge 12-account     # carry it forward, one step at a time
git checkout 14-cart-wishlist && git merge 13-catalog
```

Use `git merge`, never `git rebase`, on these shared stacked branches (rebasing rewrites commit ids and splits the stack apart).

## Commit messages

Light **Conventional Commits**: `type(scope): summary`

| type       | for                                  | example                                            |
| ---------- | ------------------------------------ | -------------------------------------------------- |
| `feat`     | new feature                          | `feat(auth): login and register pages`             |
| `fix`      | bug fix                              | `fix(guards): wait for fetchMe before redirecting` |
| `test`     | tests only                           | `test(pages): register page validation and 409`    |
| `docs`     | documentation                        | `docs: module 11 guide`                            |
| `chore`    | tooling, config                      | `chore: eslint flat config and husky hook`         |
| `style`    | CSS / design tokens                  | `style: tailwind v4 design tokens`                 |
| `refactor` | code change without behaviour change | `refactor(api): extract session handler`           |

## The pre-commit hook

Every `git commit` runs `npx lint-staged` (ESLint + Prettier on the staged files) and then `npm test`. A red test cancels the commit. That's on purpose; don't bypass it with `--no-verify`.

## Before your first push: commit author

All commits were made locally with this computer's git identity, and each message ends with a `Co-Authored-By: Claude …` trailer. If you want a different author, or want to remove the trailers, rewrite the history **before the first push**. Follow the backend guide [`changing-commit-author.md`](../../../shopease-learning/docs/guides/changing-commit-author.md); for this repo just replace the folder name:

```bash
cd ..                                            # the folder that contains the repo
git clone --mirror shopease-learning-client shopease-learning-client-backup.git   # backup first
cd shopease-learning-client
git config user.name  "NEW NAME"
git config user.email "new@email"
git filter-repo --mailmap ../authors.mailmap --force              # rewrites ALL branches
npm test                                                          # code unchanged, still green
git remote add origin https://github.com/NEW-USERNAME/shopease-learning-client.git
git push --all origin
```

After pushing, the GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, format check, tests with coverage and the build on every branch.
