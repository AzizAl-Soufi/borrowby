/** Adds the lesson tests to the learner's code, the way Cargo projects lay them out. */
export const withTests = (code: string, tests: string) =>
  `${code.trimEnd()}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n${tests.replace(/^(?=.)/gm, '    ')}\n}\n`;
