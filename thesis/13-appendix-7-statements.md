# Appendix 7. Statements

**Use of artificial intelligence tools.** The tools and their purposes are listed in Table A.7.1.

Table A.7.1. Use of AI tools

| Tool | Purpose | Parts of the project |
|------|---------|----------------------|
| Claude (Anthropic), Claude Code | Code generation and refactoring on the author's tasks, code review, writing and running tests | All three repositories: capture app, build pipeline, job service, web client |
| Claude (Anthropic), Claude Code | Drafts of documentation, diagrams, tables and acceptance criteria | Criteria documents, API documentation, UX specification, this report |
| Claude (Anthropic), Claude Code | Searching for and comparing analogs, collecting market data | Section 1.3; every fact found was checked against the source in the list of references |
| Claude (Anthropic), Claude Code | Translation into English and language editing | Business-analysis block and this report |
| Claude (Anthropic), Claude Code | Build and deployment scripts | Document assembly, CI workflows, `server.sh`, Bicep template |

I set the tasks and made the decisions about the product, the architecture, the release scope and the priorities. I checked every result myself, the code by tests and by running the system, and the texts against the product and the sources. No image-generation model was used: the diagrams are drawn by Mermaid from text, and the screenshots come from the running product or are rendered from the app's own texts and styles.

**Individual contributions of team members.** Not applicable: the project is individual.

**Consent of an organisation.** Not applicable: the project was not carried out for an organisation and does not use its data. Only the author's own captures are used.
