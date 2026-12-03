# Git pull troubleshooting: git update-ref

`git pull` fetches refs from a remote, then integrates the configured upstream into the current branch. A fetch can fail on a remote-tracking ref for a different branch before Git reaches integration. Run the checks from the repository or submodule that printed the error. [Git pull](https://git-scm.com/docs/git-pull) · [Git fetch](https://git-scm.com/docs/git-fetch)

## Start with these checks

```sh
git status --short --branch
git remote -v
git rev-parse --absolute-git-dir
git branch -vv
```

In a submodule, `.git` may be a file pointing to metadata under the parent repository. The resolved Git directory tells you where Git actually stores refs and lock files. If there is no merge or rebase in progress and a fast-forward is what you want, try `git pull --ff-only`. [Git status](https://git-scm.com/docs/git-status) · [Git rev-parse](https://git-scm.com/docs/git-rev-parse)

## Fetch and ref errors

| Error | Root cause | Resolution |
| --- | --- | --- |
| `cannot lock ref … is at X but expected Y` | The ref value Git read while applying the update differs from the value it planned to replace. A concurrent fetch or a casing collision can cause this. | Let any active Git operation finish, pause IDE auto-fetch, and retry once. If it repeats, compare the exact local and remote ref names and hashes using the commands below. |
| `cannot lock ref … .lock: File exists` | A Git process holds the lock, or an interrupted process left it behind. | Let active operations finish. If you confirm the lock is stale and no Git process is using that repository, remove only the specific `.lock` file named in the error, then retry. |
| `cannot create … because … exists` | One ref name is a path prefix of another, such as `origin/release` and `origin/release/v2`. | Check both names on the remote. If the blocking tracking ref is obsolete, preview pruning with `git remote prune --dry-run origin`, review the listed refs, then run `git fetch --prune origin`. If both names are still in use, check the fetch refspec and coordinate a branch rename or refspec correction. |
| `Permission denied` or `Operation not permitted` opening `FETCH_HEAD` or a ref | The process lacks write access to the local Git directory. | Resolve the Git directory with `git rev-parse --absolute-git-dir` and check ownership, permissions, or sandbox access for that path. Use an account or environment with the expected write access. |
| `Permission denied (publickey)`, `Authentication failed`, or `Repository not found` | The remote URL, credentials, or repository access may be wrong. | Check `git remote -v`. For GitHub SSH, test with `ssh -T git@github.com` and verify the account shown has repository access. For HTTPS, check the credentials configured for the remote host. |

To inspect a recurring ref mismatch, substitute the remote and affected branch path. Compare spelling and casing as well as commit hashes.

```sh
git for-each-ref --format='%(objectname) %(refname)' refs/remotes/origin |
  awk 'tolower($2) ~ /\/feature\/example-cache-refresh$/'
git ls-remote --heads origin |
  awk 'tolower($2) ~ /\/feature\/example-cache-refresh$/'
```

[Git fetch and pruning](https://git-scm.com/docs/git-fetch) · [Git remote](https://git-scm.com/docs/git-remote) · [Git ls-remote](https://git-scm.com/docs/git-ls-remote) · [GitHub SSH troubleshooting](https://docs.github.com/en/authentication/troubleshooting-ssh/error-permission-denied-publickey)

## Upstream and integration errors

| Error | Root cause | Resolution |
| --- | --- | --- |
| `There is no tracking information` | The current local branch has no upstream. | After confirming the intended remote branch, run `git fetch origin` and `git branch --set-upstream-to=origin/<branch>`, substituting the branch name. |
| The configured upstream ref was never fetched | The upstream branch was deleted, renamed, or excluded by the fetch refspec. | Check `git ls-remote --heads origin` and `git config --get-all remote.origin.fetch`. If the branch moved, fetch its replacement and set it as the upstream. If the refspec excludes the intended branch, review and correct it first. |
| `Need to specify how to reconcile divergent branches` or `Not possible to fast-forward` | The local and upstream branches have diverged. | After fetching, inspect both sides with `git log --oneline --left-right 'HEAD...@{upstream}'`. Use `git pull --rebase` to replay unpublished local commits if your workflow calls for it. Use `git pull --no-rebase` if your workflow calls for a merge and both histories should be preserved. |
| Local changes would be overwritten | Incoming changes overlap with tracked edits or untracked files. | Commit the work if it is ready, or save it with `git stash push -u`. Pull, then use `git stash apply`. Verify the restored changes before dropping the stash entry. |
| Merge or rebase conflicts | Git needs help combining edits or replaying a commit. | Check `git status`, resolve the affected files, stage them with `git add`, and run the matching `git merge --continue` or `git rebase --continue`. To stop the operation, use the matching `git merge --abort` or `git rebase --abort`. |

[Git branch](https://git-scm.com/docs/git-branch) · [Git stash](https://git-scm.com/docs/git-stash) · [Git merge](https://git-scm.com/docs/git-merge) · [Git rebase](https://git-scm.com/docs/git-rebase)

## Worked example — Ref casing on macOS

The branch names and commit hashes in this example are fictional.

A pull on `release/example` fails to update `origin/feature/example-cache-refresh`. Git expects the old commit `1111111111` but reads `2222222222`. The local ref store holds the old value under the lowercase name in `packed-refs` and the new value in a loose ref under `Feature/`. On a case-insensitive filesystem, looking up the lowercase loose path reaches the same file. The server advertises the lowercase branch and a separate live branch under `Feature/maintenance/`.

Deleting the stale uppercase ref can make the next pull succeed once. The live ref can keep the loose `Feature/` directory in place, and fetch can recreate the stale uppercase spelling. Packing the live ref preserves its exact name and lets Git remove the loose directory when the stale ref is deleted again.

Substitute the exact refs and full commit hash from your own inspection before running this example. The final argument to `update-ref -d` requires the ref to point to the inspected commit before Git deletes it.

```sh
git pack-refs --include refs/remotes/origin/Feature/maintenance/example-cleanup &&
git update-ref -d refs/remotes/origin/Feature/example-cache-refresh 2222222222222222222222222222222222222222 &&
git pull --ff-only
```

After the repair, expect one tracking ref for `example-cache-refresh` under lowercase `feature/`, plus the live `Feature/maintenance/` ref. Repeat the pull and check the current branch against its upstream.

Check exact spelling on the server before deleting any local tracking ref. If the server has branches that differ only by case, coordinate consistent naming or use a checkout on a case-sensitive volume. Packing the live ref repairs local storage. Mixed-case prefixes on the remote can still cause similar trouble when new loose refs are written. [Git pack-refs](https://git-scm.com/docs/git-pack-refs) · [Git update-ref](https://git-scm.com/docs/git-update-ref)

## Verify the result

```sh
git status --short --branch
git rev-list --left-right --count 'HEAD...@{upstream}'
```

The counts show commits unique to your local branch and to its upstream, in that order. `0 0` means the tips match. A successful merge or rebase can leave local commits ahead of upstream. For a ref repair, repeat the local and remote ref checks and confirm the intended tracking names and hashes.
