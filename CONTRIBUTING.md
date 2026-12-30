# Contributing

[README.md](README.md) has the setup and the commands, and [CONTRACT.md](CONTRACT.md) has the rules for a tool. Before you open a pull request, run `npm run check`, `npm test` and `npm run build`.

A change must not send data from a page to another host. `public/_headers` blocks it, and a pull request that adds a host there is closed.

A changed text also needs its translations. [i18n/STYLE.md](i18n/STYLE.md) has the rules.

## Contributor license agreement

Tick the box in the pull request to agree to the [Contributor License Agreement](CONTRIBUTOR_LICENSE_AGREEMENT.md). With it, the Company can use your contribution under the MIT license and under other licenses. You keep all rights to your own work.
