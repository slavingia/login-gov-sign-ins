# Eight accessibility fixes, heard with NVDA and VoiceOver

Presses the same keys on a page before and after each fix, with a real screen reader running on a GitHub machine, and keeps what it said. The pages are in `snippets/`, the keys in `scenarios.mjs`. They are test pages, not Login.gov or IRS pages.

`node qa.mjs nvda` needs a Windows machine, `node qa.mjs voiceover` a GitHub-hosted Mac. `node qa.mjs none` presses the keys with no screen reader.

An empty result means nothing was captured. It is not proof that nothing was said.
