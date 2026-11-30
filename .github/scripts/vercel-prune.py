#!/usr/bin/env python3
"""Delete a Vercel project's OLD deployments; never the one its site serves (or one that may become it).

Run it right after a deploy goes live. Vercel keeps every deploy forever and a Hobby team's deploy
storage (10 GB) is shared by all its sites, so old deploys fill it.

  vercel-prune <project> [<project> ...] [--team daveautomates] [--dry-run]
  vercel-prune --all [--team daveautomates] [--dry-run]

Token: $VERCEL_TOKEN, else the Vercel CLI login.

A deployment is deleted only if EVERY check below holds; any doubt keeps it:
  1. The project's live deploy is known: Vercel's production target exists and is READY, and every
     production domain of the project (redirects aside) points at that same deploy. If they disagree,
     or a domain can't be read, the whole project is skipped.
  2. The deployment is not the live deploy and no alias or domain anywhere on the team points to it.
  3. It was created BEFORE the live deploy (anything newer may be about to go live: a deploy still being
     promoted, another session's deploy, a staged one). After a rollback this keeps the newer ones too.
  4. It is finished (READY, ERROR or CANCELED), never building or queued.
  5. It is more than 30 minutes old.
Any API error stops the run before or between deletions; nothing is guessed.
"""
import json, os, sys, time, urllib.parse, urllib.request, urllib.error

API = "https://api.vercel.com"
MIN_AGE_MS = int(os.environ.get("VERCEL_PRUNE_MIN_AGE_MIN", "30")) * 60 * 1000  # env only for tests
FINISHED = {"READY", "ERROR", "CANCELED"}


def token():
    t = os.environ.get("VERCEL_TOKEN")
    if t:
        return t
    for p in ("~/Library/Application Support/com.vercel.cli/auth.json", "~/.local/share/com.vercel.cli/auth.json"):
        p = os.path.expanduser(p)
        if os.path.exists(p):
            return json.load(open(p))["token"]
    sys.exit("vercel-prune: no VERCEL_TOKEN and no Vercel CLI login")


def call(method, path, tok):
    req = urllib.request.Request(API + path, method=method, headers={"Authorization": f"Bearer {tok}"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"vercel-prune: STOPPED, {method} {path.split('?')[0]} -> {e.code} {e.read()[:200]!r}")
    except Exception as e:  # network, timeout, bad JSON
        sys.exit(f"vercel-prune: STOPPED, {method} {path.split('?')[0]} -> {e}")


def paged(path, key, tok):
    out, until = [], None
    for _ in range(200):
        sep = "&" if "?" in path else "?"
        d = call("GET", f"{path}{sep}limit=100" + (f"&until={until}" if until else ""), tok)
        if key not in d:
            sys.exit(f"vercel-prune: STOPPED, {path.split('?')[0]} answered without '{key}'")
        out += d[key]
        nxt = (d.get("pagination") or {}).get("next")
        if not nxt:
            return out
        until = nxt
    sys.exit("vercel-prune: STOPPED, too many pages")


def prune_project(p, tid, aliased, tok, dry, now):
    name = p["name"]
    q = urllib.parse.quote
    target = ((p.get("targets") or {}).get("production") or {})
    live_id = target.get("id")
    if not live_id or target.get("readyState") != "READY":
        print(f"skip    {name}: no READY production deploy known; deleting nothing")
        return 0
    # every production domain must serve that same deploy
    domains = call("GET", f"/v9/projects/{q(p['id'])}/domains?teamId={tid}&production=true&limit=100", tok).get("domains")
    if domains is None:
        print(f"skip    {name}: domains not readable; deleting nothing")
        return 0
    for d in domains:
        if d.get("redirect"):
            continue
        a = call("GET", f"/v4/aliases/{q(d['name'])}?teamId={tid}", tok)
        if a.get("deploymentId") != live_id:
            print(f"skip    {name}: {d['name']} serves {a.get('deploymentId')}, production target is {live_id}; deleting nothing")
            return 0
    deps = paged(f"/v6/deployments?teamId={tid}&projectId={q(p['id'])}", "deployments", tok)
    live = next((d for d in deps if d["uid"] == live_id), None)
    if live is None:
        print(f"skip    {name}: live deploy {live_id} not in the deployment list; deleting nothing")
        return 0
    n = 0
    for d in deps:
        why = None
        if d["uid"] == live_id:
            why = "live"
        elif d["uid"] in aliased:
            why = "an alias points to it"
        elif d["created"] >= live["created"]:
            why = "newer than the live deploy"
        elif d.get("state") not in FINISHED:
            why = f"state {d.get('state')}"
        elif now - d["created"] < MIN_AGE_MS:
            why = "under 30 minutes old"
        if why:
            print(f"keep    {name} {d['uid']} ({why})")
            continue
        print(f"{'would delete' if dry else 'delete'}  {name} {d['uid']} ({d.get('state')}, older than the live deploy)")
        if not dry:
            call("DELETE", f"/v13/deployments/{d['uid']}?teamId={tid}", tok)
        n += 1
    return n


def main(argv):
    dry = "--dry-run" in argv
    team = argv[argv.index("--team") + 1] if "--team" in argv else "daveautomates"
    names = [a for i, a in enumerate(argv) if not a.startswith("--") and (i == 0 or argv[i - 1] != "--team")]
    if not names and "--all" not in argv:
        sys.exit(__doc__)
    tok = token()
    tid = call("GET", f"/v2/teams/{team}", tok)["id"]
    projects = paged(f"/v9/projects?teamId={tid}", "projects", tok)
    if names:
        missing = set(names) - {p["name"] for p in projects}
        if missing:
            sys.exit(f"vercel-prune: STOPPED, no such project on {team}: {', '.join(sorted(missing))}")
        projects = [p for p in projects if p["name"] in names]
    aliased = {a.get("deploymentId") for a in paged(f"/v4/aliases?teamId={tid}", "aliases", tok)}
    now = int(time.time() * 1000)
    total = sum(prune_project(p, tid, aliased, tok, dry, now) for p in projects)
    print(f"vercel-prune: {'would delete' if dry else 'deleted'} {total}")


if __name__ == "__main__":
    main(sys.argv[1:])
