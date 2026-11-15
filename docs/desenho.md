# Diário Fitness: desenho aprovado (2026-11-15)

## Para que serve
App pessoal para registar todos os dias, depressa e com uma mão, o treino de musculação e os macros do dia. Objetivo: acompanhar a progressão de cargas e o cumprimento da dieta. A simplicidade é o requisito principal.

## Forma técnica
- PWA instalável, a funcionar sem internet. Interface em português de Portugal, kg, tema escuro, botões grandes, barra inferior.
- Dados só no telemóvel (IndexedDB via Dexie). Sem contas, sem servidor.
- Vite + React + TypeScript + Dexie; `vite-plugin-pwa`; testes com Vitest. Gráfico em SVG feito à mão.
- Alojamento: GitHub Pages.

## Alternativas consideradas
- Netlify ou Vercel: igualmente gratuitos, mas exigem mais uma conta; o Git e o GitHub CLI já estavam instalados.
- Biblioteca de gráficos: desnecessária para um único gráfico de linhas.

## Fora de âmbito
Base de dados de alimentos, contas ou nuvem, social, notificações, relógios, sugestões automáticas de treino, anúncios, gamificação. A app começa vazia; os dados de exemplo são apagáveis com um botão.

## Modelo de dados
| Tabela | Conteúdo |
|---|---|
| `exercicios` | nome, arquivado |
| `sessoesModelo` | nome, ordem na rotação, exercícios (séries alvo, reps mín–máx, descanso em segundos) |
| `dias` (chave: data) | tipo de dia, kcal, proteína, hidratos, gordura, peso da manhã |
| `treinos` (chave: data) | tipo (sessão / BJJ / descanso), sessão usada, notas, feito, estado de cada exercício (feito / saltado / substituído) |
| `series` | data, exercício, ordem, kg, reps, RPE, tipo (normal / aquecimento / drop set / rest pause), confirmada, recorde |
| `definicoes` | metas por tipo de dia, dia de Refeed, tolerâncias, data da última exportação |

## Regras decididas
1. Cada nome da rotação (A, A2…) é uma sessão independente. BJJ e Descanso não avançam a rotação.
2. Macros dentro da meta: kcal entre −10% e +5%; proteína ≥ 95%; hidratos e gordura só contam se tiverem meta (±10%). Tolerâncias editáveis.
3. 1RM estimado pela fórmula de Epley: `kg × (1 + reps/30)`. RPE opcional.
4. Recordes: mais carga para as mesmas reps, ou mais reps para a mesma carga; só séries normais.
5. Temporizador de descanso: barra discreta com "Ignorar"; vibra no fim onde o telemóvel permitir.
6. Metas iniciais: Normal 1700 kcal e 220 g de proteína; Refeed 2500 kcal; domingo é Refeed.
7. Aviso discreto se a última exportação tiver mais de 7 dias.

## Etapas
- 0. Projeto e base de dados.
- a. Definições: biblioteca, rotação, metas, dados de exemplo.
- b. Hoje, cartão Treino.
- c. Hoje, cartão Macros, peso, navegação entre dias.
- d. Progresso: gráfico, resumo semanal, calendário.
- e. Cópia de segurança, PWA, publicação, README.

Testes automáticos: próxima sessão da rotação, pré-preenchimento, recordes, 1RM, exportar/importar.
