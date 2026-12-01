# Switching between modules (git branches)

Every learning step in this repo is a **git branch**. The branches are _stacked_: each one
contains everything from the branch before it plus ONE new module.

```
main (11 foundation + auth)
 └─ 12-account
     └─ 13-catalog
         └─ 14-cart-wishlist
             └─ 15-checkout-orders
                 └─ 16-reviews
                     └─ 17-admin   ← the complete frontend
```

| Branch               | What it adds                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `main`               | Project setup, API client, Redux store, routing + guards, login/register/verify/reset pages |
| `12-account`         | Profile page, change password, saved addresses                                              |
| `13-catalog`         | Home page, shop page (search, filters, sort, pagination), product page                      |
| `14-cart-wishlist`   | Cart and wishlist pages, add-to-cart buttons, navbar badges                                 |
| `15-checkout-orders` | 3-step checkout, coupons, COD / card payment redirect, my orders                            |
| `16-reviews`         | Product reviews: list, write, edit, delete, star rating input                               |
| `17-admin`           | The whole admin panel (dashboard charts, products, orders, customers, reports…)             |

## 1. See where you are and what exists

```bash
git branch            # all branches; the * marks the one you are on
git status            # are there unsaved (uncommitted) changes?
git log --oneline -10 # the last 10 commits on this branch
```

Ignore branches that start with `wip/`. Those were temporary build branches.

## 2. Switch to a module

```bash
git switch 13-catalog          # (older Git: git checkout 13-catalog)
npm install                    # ALWAYS after switching: each branch may use different packages
npm test                       # check that this step works on your machine
npm run dev                    # run the app (needs the backend running, see README)
```

**Why `npm install` every time?** `package.json` changes between branches (for example
`recharts` only exists from `17-admin`). Your `node_modules` folder is not part of git,
so it does not switch automatically.

Your `.env` file is not part of git either. It stays the same on every branch, which is what you want.

## 3. "Git won't let me switch!"

Git refuses to switch when you have unsaved edits that would be overwritten. Choose one:

```bash
git restore .                  # throw my edits away (careful: cannot be undone)
# or keep them on a branch of your own:
git switch -c my-experiments
git add -A && git commit -m "my notes"
```

## 4. See exactly what one module added

Because branches are stacked, the difference between two neighbours is ONE module:

```bash
git diff 13-catalog..14-cart-wishlist --stat     # which files changed
git diff 13-catalog..14-cart-wishlist            # every changed line
git log --oneline 13-catalog..14-cart-wishlist   # the commits, in build order
```

Read the commits from oldest to newest to watch the module being built step by step:
`git log --reverse --oneline 13-catalog..14-cart-wishlist`, then `git show <commit-id>` for each.

## 5. Look at two modules side by side

A _worktree_ is a second folder showing another branch, without switching your main folder:

```bash
git worktree add ../client-step-13 13-catalog    # a new folder with branch 13
# …open both folders in your editor…
git worktree remove ../client-step-13            # when you are done
```

## 6. Go back to the newest version

```bash
git switch 17-admin
npm install
```

## 7. Suggested study loop for each module

1. `git switch <branch>` → `npm install` → `npm test`
2. Read `docs/mind-maps/<NN>-*.md` (how to think about it)
3. Read `docs/modules/<NN>-*.md` (what was built)
4. `git log --reverse --oneline <previous>..<branch>` and read each commit with `git show`
5. Run the app and try the pages, then do the exercises at the end of the module guide

## Using VS Code instead of commands

Click the branch name in the bottom-left corner of VS Code and pick a branch from the list.
Then open a terminal (`Ctrl+\``) and run `npm install`.

## 9. Working with the branches on GitHub

### Put the repo on GitHub (once)

1. **First** change the commit author if you need to: see `changing-commit-author.md` (do it BEFORE pushing).
2. On github.com click **New repository**, give it a name, leave it EMPTY (no README), click **Create**.
3. Connect your local repo and upload **every** branch:

```bash
git remote add origin https://github.com/<your-user>/<repo-name>.git
git push -u origin --all        # uploads ALL branches (main, 02-…, 03-… …)
```

`git push` alone would upload only the branch you are on, so `--all` matters here.
Optional: skip the temporary `wip/*` branches by deleting them from GitHub afterwards
(`git push origin --delete wip/<name>`). Your local copies stay.

### Switch branches on the GitHub website

- On the repo page, click the **branch button** (it says `main`, top-left above the file list) and pick a branch.
  GitHub now shows the files of that module.
- **Compare two modules:** open `https://github.com/<your-user>/<repo-name>/compare/06-coupons...07-orders`
  (or click _branches_ → _Compare_). You see exactly what one module added, file by file.
- **Commits of a module:** pick the branch, then click **Commits** to read them in order.
- Make `main` the default branch (Settings → General → Default branch) so visitors start at step 1,
  or the last branch if you want visitors to see the finished app first.

### Get the branches on another computer

```bash
git clone https://github.com/<your-user>/<repo-name>.git
cd <repo-name>
git branch -a                   # shows remote branches as remotes/origin/07-orders etc.
git switch 07-orders            # Git creates the local branch from origin/07-orders automatically
```

You only need `git switch <name>`. You do NOT need to download each branch separately.

### Keep GitHub up to date after you change something

```bash
git switch 07-orders
# …edit, then commit…
git push                        # pushes this branch (it remembers origin after the first -u)
```

If you fix an early branch, merge it forward into the later branches (see `git-workflow.md`)
and push them all again with `git push --all`.
