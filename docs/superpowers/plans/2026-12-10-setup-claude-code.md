# Setup do Claude Code com cinco ferramentas: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar no repositório a configuração que ativa Superpowers, Claude Mem, Impeccable, Task Observer e Find Skills quando o projeto é aberto no Claude Code do PC, e um guia para os passos que só se fazem lá.

**Architecture:** Os quatro plugins ficam declarados em `.claude/settings.json` (os marketplaces em `extraKnownMarketplaces` e a ativação em `enabledPlugins`). Quando o Claude Code abre um projeto de confiança com esta configuração, pede para instalar os plugins. O Find Skills não é plugin: fica copiado em `.claude/skills/`. Tudo o que é pessoal (memória do Claude Mem, observações do Task Observer, bloco de ativação com caminho absoluto) fica fora do repositório e está descrito no guia.

**Tech Stack:** configuração do Claude Code (JSON e Markdown). Não se mexe no código da app (Vite + React + TS).

**Spec:** `docs/superpowers/specs/2026-12-10-setup-claude-code-design.md`

## Global Constraints

- O repositório é público: nada pessoal entra em commit (observações, memória, caminhos absolutos do PC).
- Marketplaces e plugins têm estes nomes exatos, retirados dos `marketplace.json` em 2026-12-10:
  - `superpowers@superpowers-marketplace`, a partir do repositório `obra/superpowers-marketplace` (commit `808dc47`)
  - `claude-mem@thedotmack`, a partir de `thedotmack/claude-mem` (commit `8b63e01`)
  - `impeccable@impeccable`, a partir de `pbakaus/impeccable` (commit `fa4e80b`)
  - `task-observer@one-skill-to-rule-them-all`, a partir de `rebelytics/one-skill-to-rule-them-all` (commit `407f624`)
- Find Skills: `skills/find-skills/SKILL.md` de `vercel-labs/skills` (commit `2e23a46`, licença MIT, Vercel, Inc.).
- O Claude Mem precisa de Node.js 20.19+ (linha 20) ou 22.12+. O Bun instala-se sozinho. O diagnóstico faz-se com `npx claude-mem doctor`.
- Os textos para o Neves são em português de Portugal.
- Fica de fora o plugin `task-observer-flush` (experimental) e o `cmem-pro`.

## Review Focus

1. **O Superpowers já está na conta do Neves (sincronizado do claude.ai).** Ativá-lo também no projeto pode duplicar as skills. O guia diz como verificar (`/plugin`) e, se aparecer duas vezes, manter só uma.
2. **A pasta de observações criada dentro do repositório por engano.** O commit publicaria as observações. Proteção: `skill-observations/` no `.gitignore`, verificada na Task 1.
3. **Caminho com espaços no Windows** (por exemplo `C:\Users\Alex Neves\...`). O bloco de ativação tem de levar o caminho absoluto tal como está, e o guia mostra um exemplo para Windows e outro para macOS/Linux.
4. **Projeto aberto sem o marcar como de confiança.** O Claude Code não oferece a instalação dos plugins. O guia explica como aceitar a confiança e, em alternativa, os comandos `/plugin marketplace add` e `/plugin install`.
5. **Node.js antigo no PC.** O Claude Mem instala-se, mas o worker não arranca. O guia manda verificar `node -v` antes e correr `npx claude-mem doctor` depois.

---

### Task 1: Configuração do projeto (`.claude/settings.json` e `.gitignore`)

**Files:**
- Create: `.claude/settings.json`
- Modify: `.gitignore` (acrescentar a linha `skill-observations/`)

**Interfaces:**
- Produces: os nomes `plugin@marketplace` das Global Constraints, que a Task 3 cita no guia.

- [ ] **Step 1: Escrever `.claude/settings.json`**

Formato de cada marketplace: `"<nome>": { "source": { "source": "github", "repo": "<owner/repo>" } }`. Os nomes são `superpowers-marketplace`, `thedotmack`, `impeccable` e `one-skill-to-rule-them-all`. Em `enabledPlugins`, as quatro chaves `plugin@marketplace` ficam com o valor `true`. Não acrescentar mais nada (nem permissões nem hooks).

- [ ] **Step 2: Acrescentar `skill-observations/` ao `.gitignore`**

- [ ] **Step 3: Verificar**

Run:
```bash
python3 -c "
import json; s=json.load(open('.claude/settings.json'))
m=s['extraKnownMarketplaces']; e=s['enabledPlugins']
assert {k:v['source']['repo'] for k,v in m.items()}=={'superpowers-marketplace':'obra/superpowers-marketplace','thedotmack':'thedotmack/claude-mem','impeccable':'pbakaus/impeccable','one-skill-to-rule-them-all':'rebelytics/one-skill-to-rule-them-all'}
assert e=={'superpowers@superpowers-marketplace':True,'claude-mem@thedotmack':True,'impeccable@impeccable':True,'task-observer@one-skill-to-rule-them-all':True}
print('OK')"
mkdir -p skill-observations && touch skill-observations/x && git status --porcelain skill-observations; rm -r skill-observations
```
Expected: `OK` e nenhuma linha do `git status` (a pasta é ignorada).

- [ ] **Step 4: Commit** (`.claude/settings.json`, `.gitignore`), com a mensagem "Setup Claude: plugins do projeto".

### Task 2: Skill Find Skills

**Files:**
- Create: `.claude/skills/find-skills/SKILL.md` (cópia exata do original)
- Create: `.claude/skills/find-skills/LICENSE` (cópia do `LICENSE` MIT de vercel-labs/skills)
- Create: `.claude/skills/find-skills/ORIGEM.md` (3 linhas: repositório de origem, commit `2e23a46` e data da cópia)

- [ ] **Step 1: Copiar os ficheiros a partir de um clone em pasta temporária** (fora do repositório; ver as regras de ficheiros descarregados)

- [ ] **Step 2: Verificar**

Run: `diff <clone>/skills/find-skills/SKILL.md .claude/skills/find-skills/SKILL.md && head -3 .claude/skills/find-skills/SKILL.md`
Expected: o `diff` não mostra nada e o frontmatter começa com `name: find-skills`.

- [ ] **Step 3: Commit**, com a mensagem "Setup Claude: skill find-skills (vercel-labs/skills)".

### Task 3: `CLAUDE.md` e guia `docs/setup-claude.md`

**Files:**
- Create: `CLAUDE.md`
- Create: `docs/setup-claude.md`

**Interfaces:**
- Consumes: os nomes dos plugins (Task 1) e o caminho da skill (Task 2).

- [ ] **Step 1: Escrever `CLAUDE.md`** (no máximo ~40 linhas, português)

Secções:
- **Projeto:** uma frase, retirada de `docs/desenho.md` ("Para que serve").
- **Stack:** Vite, React 19, TS, Dexie e vite-plugin-pwa. Os dados ficam só no aparelho.
- **Comandos:** `npm run dev`, `npm test` (Vitest) e `npm run build`.
- **Estrutura:** `src/dados`, `src/logica`, `src/ecras`, `src/componentes`. Os testes ficam ao lado do código (`*.test.ts`).
- **Convenções:** nomes e interface em português de Portugal. O desenho está em `docs/desenho.md`, as specs e os planos em `docs/superpowers/`. A publicação é feita pelo GitHub Pages a partir de `main`.
- **Setup do Claude:** uma linha a remeter para `docs/setup-claude.md`.

Não incluir o bloco do Task Observer nem caminhos pessoais.

- [ ] **Step 2: Escrever `docs/setup-claude.md`** (português, passos numerados)

Secções, por esta ordem:
1. **O que fica instalado:** tabela com as cinco ferramentas (para que serve e de onde vem). Nota de que o Claude Mem e o Task Observer só funcionam no PC.
2. **Antes de começar:** `node -v` deve dar 20.19+ ou 22.12+; se não, instalar o LTS de nodejs.org.
3. **Instalar os plugins:** abrir o Claude Code na pasta do projeto, aceitar a confiança e aceitar a instalação dos plugins. Em alternativa, correr manualmente, para cada um dos quatro, `/plugin marketplace add <owner/repo>` e `/plugin install <plugin@marketplace>`. Reiniciar o Claude Code. Verificar em `/plugin` e, se o superpowers aparecer duas vezes (conta e projeto), desativar um deles (Review Focus 1).
4. **Claude Mem:** abrir `http://localhost:37777` (o visualizador) e, se não responder, correr `npx claude-mem doctor`.
5. **Task Observer:** criar a pasta privada fora de qualquer repositório (macOS/Linux `~/.claude/skill-observations`; Windows `C:\Users\<nome>\.claude\skill-observations`). Copiar para `~/.claude/CLAUDE.md` (o pessoal, não o do projeto) o bloco de ativação. O bloco é copiado **literalmente** de `skills/task-observer/references/environments.md`, secção "The activation block" (template v3.13.0, commit `407f624`), com `[ABSOLUTE PATH]` substituído pela pasta e um exemplo com espaços no caminho (Review Focus 3). Nota: o caminho absoluto é sempre o da pasta e nunca o da pasta do projeto.
6. **Find Skills:** já vem no projeto. O comando `npx skills` precisa de internet.
7. **Verificar:** numa sessão nova, pedir "que skills e plugins tens ativos?" e confirmar as cinco. Fazer uma tarefa pequena e confirmar que aparece `skill-observations/checkpoints.log`.
8. **Se algo falhar:** os três problemas do Review Focus 1, 4 e 5, um parágrafo cada.

- [ ] **Step 3: Verificar**

Run:
```bash
grep -c "superpowers@superpowers-marketplace\|claude-mem@thedotmack\|impeccable@impeccable\|task-observer@one-skill-to-rule-them-all" docs/setup-claude.md
grep -n "task-observer activation block" docs/setup-claude.md
grep -n "setup-claude.md" CLAUDE.md
! grep -rn "/home/\|C:\\\\Users\\\\Alex" CLAUDE.md .claude
```
Expected: o primeiro comando dá 4 ou mais, o segundo e o terceiro encontram uma linha cada, e o último não encontra nada (nenhum caminho pessoal em commit).

- [ ] **Step 4: Verificar que a app não foi afetada:** `npm test` e `npm run build` têm de passar tal como antes.

- [ ] **Step 5: Commit** (`CLAUDE.md`, `docs/setup-claude.md`), com a mensagem "Setup Claude: CLAUDE.md e guia de instalação no PC".
