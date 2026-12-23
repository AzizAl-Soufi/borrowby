# Security

## Report a vulnerability

Please don't open a public issue. Use [private vulnerability reporting](https://github.com/AzizAl-Soufi/borrowby/security/advisories/new) and include the steps to reproduce the problem and what an attacker could do with it.

One person maintains this project, so there is no guaranteed response time. You will be credited in the published advisory unless you ask not to be.

## Supported versions

Fixes go into the latest release. Older versions are not patched.

## What is in scope

- Script injection through lesson content, saved progress or an imported progress file
- Anything that sends a learner's code or progress somewhere other than the Rust Playground
- Problems in the build workflows or in a dependency that affect people who use Borrowby

Borrowby has no server and no accounts. Code that learners run is compiled and executed by the [Rust Playground](https://play.rust-lang.org), a separate service. Report problems in the Playground to [its own project](https://github.com/rust-lang/rust-playground).
