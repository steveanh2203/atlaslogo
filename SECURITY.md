# Security policy

## Reporting a vulnerability

Please report security issues privately through
[GitHub private vulnerability reporting](https://github.com/steveanh2203/atlaslogo/security/advisories/new),
not in a public issue.

Include what is affected (npm package, Python package, CLI, website, `/api/match`, a logo file),
how to reproduce it, and the impact you expect. You will get a reply within 7 days.

## In scope

- Code in this repository: the matcher, SDKs, CLI, Cloudflare Worker and website.
- SVG files in `logos/` that carry scripts, event handlers or external references. CI rejects these,
  so one that gets through is a bug worth reporting.
- The GitHub Actions workflows and published packages (npm, PyPI, `ghcr.io/steveanh2203/atlaslogo`).

## Not a security issue

A wrong, outdated or unwanted brand logo. Open a
[removal request](https://github.com/steveanh2203/atlaslogo/issues/new?template=removal.yml) instead.

## Supported versions

Only the latest release gets fixes.
