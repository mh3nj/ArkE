# Security Policy

ARK-E stores all data in your browser and has no server component.

## Reporting a vulnerability

If you find a security issue, do not open a public issue. Contact the maintainer directly at hi@mh3n.com with:

- A description of the issue.
- Steps to reproduce it.
- The affected browser and version.

You will get a reply as soon as possible. Please give a reasonable amount of time for a fix before you publish details.

## Scope

In scope:

- Archive import and ZIP handling.
- HTML sanitization in memory views and link previews.
- Any path that could leak data off the device.

Out of scope:

- Vulnerabilities in third-party dependencies. Report those upstream.
- Issues that require an already compromised browser or device.
