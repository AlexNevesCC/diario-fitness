# Diário Fitness

App pessoal para registar o treino de musculação e os macros de cada dia. Funciona no telemóvel como uma app instalada, sem internet, e guarda os dados só no próprio telemóvel.

Endereço da app publicada: <https://alexnevescc.github.io/diario-fitness/>

## Instalar no telemóvel

A app tem de ser aberta pelo endereço publicado (com `https`), não pelo endereço de testes do wifi.

**Android (Chrome)**
1. Abre o endereço da app no Chrome.
2. Toca no menu ⋮ (canto superior direito).
3. Escolhe **Adicionar ao ecrã principal** (ou **Instalar app**) e confirma.

**iPhone (Safari)**
1. Abre o endereço da app no Safari. Tem de ser o Safari.
2. Toca no botão de partilha (quadrado com uma seta para cima).
3. Escolhe **Adicionar ao ecrã principal** e confirma.

Depois de instalada, abre-se pelo ícone como qualquer outra app e funciona sem internet. No iPhone é importante instalar: o Safari pode apagar os dados de sites que não são usados há 7 dias, mas não os de apps instaladas no ecrã principal.

## Cópia de segurança

Os dados só existem no telemóvel. Se perderes o telemóvel, o trocares ou apagares os dados do browser, perdes tudo o que não estiver numa cópia.

**Fazer uma cópia**
1. Abre a app e vai a **Definições → Cópia de segurança**.
2. Toca em **Exportar e partilhar…** e escolhe onde guardar (Ficheiros, Google Drive, email para ti próprio…), ou em **Exportar para o aparelho** para o ficheiro ir para a pasta de transferências.
3. Fica um ficheiro chamado `diario-fitness-AAAA-MM-DD.json`. Guarda-o fora do telemóvel.

A app mostra um aviso discreto no ecrã Hoje quando a última cópia tem mais de 7 dias.

**Restaurar uma cópia**
1. Põe o ficheiro `.json` no telemóvel (por exemplo, descarregando-o do Drive ou do email).
2. Vai a **Definições → Cópia de segurança → Importar cópia…** e escolhe o ficheiro.
3. Confirma. **Importar substitui todos os dados atuais pelos da cópia.**

Para passar para um telemóvel novo: exporta no antigo, instala a app no novo e importa lá o ficheiro.

## Publicar uma nova versão

A publicação é automática: sempre que as alterações chegam ao GitHub, este constrói a app, corre os testes e publica-a. Demora um a dois minutos.

Na pasta do projeto, num terminal:

```bash
git add -A
```

```bash
git commit -m "Descrição curta do que mudou"
```

```bash
git push
```

Para ver se a publicação correu bem, abre o repositório no GitHub e vai ao separador **Actions**: um visto verde quer dizer que está publicada; uma cruz vermelha quer dizer que falhou (normalmente um teste) e a versão anterior continua no ar.

No telemóvel, a app atualiza-se sozinha: da próxima vez que a abrires com internet descarrega a versão nova, que fica ativa na abertura seguinte. Os dados não são afetados pelas atualizações.

## Trabalhar na app no computador

É preciso ter o [Node.js](https://nodejs.org) instalado. Na pasta do projeto:

| Comando | O que faz |
|---|---|
| `npm install` | Instala as bibliotecas (só na primeira vez ou depois de mudarem). |
| `npm run dev` | Abre a app em modo de desenvolvimento. Mostra um endereço `Network`, que serve para a abrir no telemóvel na mesma rede wifi. |
| `npm test` | Corre os testes automáticos. |
| `npm run build` | Constrói a versão final na pasta `dist`. |

## Como está organizado

- `src/ecras/`: os três ecrãs (Hoje, Progresso, Definições).
- `src/logica/`: as contas, sem ecrã nem base de dados (próxima sessão da rotação, recordes, 1RM, macros dentro da meta).
- `src/dados/`: a base de dados no telemóvel (IndexedDB, através da biblioteca Dexie) e a cópia de segurança.
- `docs/desenho.md`: as decisões tomadas ao desenhar a app.
- Os ficheiros `*.test.ts` são os testes automáticos.

Feita com Vite, React, TypeScript e Dexie.
