# MoiDoks editorial rules

Before writing or translating a procedure, demonstrate its behavior with the actual implementation. This is an authoring requirement. Do not add a CI workflow for it.

1. Define the observable outcome, inputs, dependencies, target and a failure or boundary case. Use the compiler and library revision of the relevant edition.
2. Write a minimal runnable example first. Call the public implementation. Never document mock libraries or replace an operation with a stub, an invented protocol, precomputed flags, a simulated clock or a hardcoded outcome.
3. Run the exact commands from a clean reader directory. Check output, exit status and relevant side effects independently. Use the local helper in CONTRIBUTING.md for Moi programs. For external tools, verify the real artifact or operation as well. Record the revision, commands, inputs and observations in the review. A successful compilation or zero exit status alone does not prove the claim.
4. Only then write the procedure. Include prerequisites, ordered steps, at least one usable code block, normally separate source and command blocks, expected observations and limitations. Use the same verified sources in all translations. Keep indexes linked to the procedures.
5. If the behavior cannot be demonstrated, withhold that claim. Narrow the lesson to a useful operation that was exercised or leave the topic pending. Recheck after every change to the code, commands or dependencies.

## Teaching through engineering problems

Apply these rules in every edition, including API examples, tutorials and projects.

- Start with a concrete engineering decision and a deliverable. Connect chapters through a project. Introduce one new idea at a time and gradually remove hints.
- Ask the reader to predict a result before running the example. Walk through the key decision using actual inputs. Change one input, compare results, then ask the reader to build a related feature with a measurable outcome.
- Separate stages with blank lines and short localized comments explaining why the step matters. Use meaningful names and real inputs. Keep regression assertions in tests.
- Prefer the library's typed errors. For recoverable application errors, teach Result, Success and Failure with an Error implementation. Distinguish the cause from a process exit status. Explain every failure at the call site, using a diagnostic or a named error when output is constrained.
- Verify variants locally with `node tests/variations.mjs` and test adverse paths independently. Never publish an expected output inferred solely from the code.
