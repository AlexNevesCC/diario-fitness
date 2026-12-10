# Setup do Claude Code com cinco ferramentas: desenho

Data: 2026-12-10 · Estado: aprovado

## Intenção

O Neves já usa o Superpowers e o handoff para passar trabalho entre sessões, mas sente que falta alguma coisa. Quer experimentar no Diário Fitness o setup de cinco ferramentas que viu num vídeo: Find Skills, Superpowers, Claude Mem, Impeccable e Task Observer.

## Objetivos

- Ter as cinco ferramentas originais ativas quando o projeto for aberto no Claude Code do PC.
- A memória (Claude Mem) e as observações (Task Observer) ficam no PC, privadas e permanentes.
- Deixar no repositório tudo o que se puder versionar, para que outro PC ou uma reinstalação refaçam o setup sem esforço.

## Fora de âmbito

- Mexer no código da app.
- Substituir o handoff, que se mantém como está.
- Fazer o Claude Mem e o Task Observer funcionarem nas sessões da cloud.

## O que não pode acontecer

- Observações pessoais (correções, preferências) irem parar ao repositório, que é público.
- Ficar instalada uma ferramenta que parece ativa mas não faz nada.

## Restrições

- Só se usa o Claude Code no PC. O sistema operativo não está definido, por isso o guia cobre Windows e macOS/Linux.
- O repositório tem de ser público, por causa do GitHub Pages no plano gratuito.
- Esta sessão de desenho corre na cloud e não tem acesso ao PC: os passos locais ficam num guia.

## Abordagens consideradas

1. **Tudo oficial** (`frontend-design` da Anthropic, procura de skills nativa, memória em `CLAUDE.md`). Era mais leve, mas não tem Task Observer, que o Neves quer.
2. **Misto, pensado para a cloud** (originais onde funcionam e memória no repositório em vez do Claude Mem). Deixou de fazer sentido quando se decidiu usar só o PC, e punha as observações num repositório público.
3. **Os cinco originais, no PC.** Foi a escolhida: sem a cloud, todos funcionam como foram pensados, e as observações ficam privadas.

## Desenho

### No repositório (com commit)

- `.claude/settings.json`
  - `extraKnownMarketplaces` aponta para os repositórios oficiais:
    - `obra/superpowers-marketplace`
    - `thedotmack/claude-mem`
    - `pbakaus/impeccable`
    - `rebelytics/one-skill-to-rule-them-all`
  - `enabledPlugins` ativa superpowers, claude-mem, impeccable e task-observer. O plugin `task-observer-flush`, que o autor marca como experimental, fica de fora.
- `.claude/skills/find-skills/`: a skill original (vercel-labs/skills), copiada tal como está, com a origem indicada.
- `CLAUDE.md`: resumo do projeto (stack, comandos, testes, onde estão o desenho e os planos) e uma linha a remeter para o guia. O bloco de ativação do Task Observer **não** vai aqui, porque leva o caminho absoluto do PC.
- `docs/setup-claude.md`: guia passo a passo em português.

### No PC (descrito no guia)

1. Abrir o projeto no Claude Code e aceitar a instalação dos plugins.
2. Confirmar que o Claude Mem arrancou (o endereço `http://localhost:37777` responde) e cumprir os requisitos (Node.js).
3. Criar a pasta privada das observações, por exemplo `~/.claude/skill-observations`.
4. Pôr no `~/.claude/CLAUDE.md` pessoal o bloco de ativação do Task Observer, com o caminho absoluto, para servir todos os projetos.
5. Verificar numa sessão nova que as cinco ferramentas estão ativas.

## Decisões deixadas a quem implementa

- As versões exatas a copiar (usar o último commit da branch principal de cada repositório e registar o hash).
- O texto exato do bloco de ativação: deve sair do `references/environments.md` do Task Observer.
- Nota de 2026-12-10: o Task Observer passou de "skill copiada" para "plugin". O marketplace dele publica-o como plugin, que recebe atualizações e evita uma cópia CC BY no repositório.
- Os nomes exatos dos plugins em `enabledPlugins` (`nome@marketplace`): devem sair do `marketplace.json` de cada repositório.
