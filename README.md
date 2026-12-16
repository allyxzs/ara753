# ARA 753 — Fixtures Inteligentes

![demo](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="logo ARA 753">

**Cenários montados a partir do uso real: a caixa de moldes lê seus logs, corta o excesso, mascara o que é sensível e etiqueta cada fixture.**

Fixture escrita à mão envelhece: o formato muda, o caso real tinha um campo a mais, e ninguém lembra. O ARA 753 deriva as fixtures dos **logs de exemplo** que você já tem — linhas JSON ou texto estruturado de requisições/eventos — e faz o trabalho chato (só stdlib do Node, sem dependências, tudo local):

- **Agrupa por rota/operação e status**, normalizando ids na rota (`/pedidos/101` e `/pedidos/102` viram o molde `GET /pedidos/:id`).
- **Minimiza**: remove campos voláteis (`timestamp`, `request_id`, duração…), defaults conhecidos (`moeda: "BRL"`, `pagina: 1`, `ordenacao: "asc"`…), valores vazios, cenários duplicados, e sobe para `fixos` os campos iguais em todos os cenários do molde.
- **Detecta e mascara dados sensíveis** — e-mail, CPF (com dígito verificador), telefone, cartão (Luhn), token (Bearer/JWT/`sk_…`) e senha, pela chave ou pelo valor. A máscara é **determinística**: o mesmo valor original vira sempre a mesma máscara (`pessoa1@exemplo.test`), então as igualdades do log continuam valendo na fixture — e nenhum dado original aparece na saída.
- Cada molde guarda `ocorrencias` (quantas vezes o cenário apareceu de verdade) e, quando o log traz, a `resposta` esperada também limpa e mascarada.

![print da caixa de ferramentas com moldes](assets/print.png)

## Exemplo real (demo)

`./bin/ara753 demo` deriva os moldes de `exemplo/logs-exemplo.log` (logs fictícios, data de referência 2026-12-10):

```text
Logs lidos: 14 linhas → 13 eventos (1 ignorada(s))
Moldes derivados: 8 fixtures · 11 cenários · 2 duplicado(s) cortado(s)
Minimização: 18 campos removidos (voláteis/defaults/fixos) · 1146 → 814 bytes (−29%)
Sensíveis mascarados: 17 — email 8, cpf 3, telefone 2, cartão 1, token 1, senha 2
  [post-pedidos-201] POST /pedidos → 201 · 3 ocorrência(s) · 2 cenário(s) · fixos: canal
    post-pedidos-201-1 (×2): {"cliente":{"nome":"Maria Exemplo","email":"pessoa1@exemplo.test","cpf":"000.000.001-00","telefone":"+55 11 90000-0001"},"itens":[{"produto":"caderno","qtd":2}],"total":79.8}
    post-pedidos-201-2 (×1): {"cliente":{"nome":"João Exemplo","email":"pessoa2@exemplo.test","cpf":"000.000.002-00"},"itens":[{"produto":"caneta","qtd":10}],"total":45}
  [get-clientes-200] GET /clientes → 200 · 2 ocorrência(s) · 2 cenário(s)
    get-clientes-200-1 (×1): {"busca":"maria"}
    get-clientes-200-2 (×1): {"busca":"joao","pagina":2}
  [post-login-401] POST /login → 401 · 1 ocorrência(s) · 1 cenário(s)
    post-login-401-1 (×1): {"email":"pessoa2@exemplo.test","senha":"senha-mascarada-2"}
```

Repare: `moeda: "BRL"`, `canal: "web"` (virou `fixos`), `cupom: null`, `timestamp` e `request_id` sumiram; o pedido repetido virou um cenário só com `×2`; e a Maria é `pessoa1@exemplo.test` em pedidos, login e evento — a mesma pessoa, sem expor o e-mail real.

![gráfico de moldes por operação](assets/grafico.svg)

## Formatos de log aceitos

```text
{"metodo":"POST","rota":"/pedidos","status":201,"corpo":{...},"resposta":{...}}
{"evento":"pedido.criado","dados":{...}}
2026-12-10 09:30:00 INFO GET /clientes?pagina=1&limite=20 200 busca=maria
2026-12-10 09:35:00 INFO evento=pedido.criado pedido=101 canal=web
```

Linhas sem estrutura são contadas como ignoradas, nunca quebram a derivação. No máximo 8 cenários por molde (os mais frequentes, depois os menores); o excedente aparece em `truncados`.

## Como rodar (CLI)

Requer Node 22+ (type stripping nativo; zero dependências, sem build).

```bash
./bin/ara753 demo                                   # derivação determinística do exemplo
./bin/ara753 analisar meu-log.log                   # resumo dos moldes
./bin/ara753 derivar meu-log.log                    # fixtures em JSON (stdout)
./bin/ara753 derivar meu-log.log --saida fixtures.json
./bin/ara753 grafico > assets/grafico.svg           # gráfico determinístico
./bin/ara753 serve                                  # interface web local
./bin/ara753 --version
```

## Interface web

`./bin/ara753 serve` abre a **caixa de ferramentas** em <http://127.0.0.1:7530>: tampa levantada com alça e dobradiças, compartimentos com os moldes de papelão etiquetados com fita (um por operação da demo) e a bandeja de corte para colar seus logs e cortar moldes novos na hora.

API JSON (só localhost):

- `GET /api/health` → `{"ok":true,"agente":"ara753","versao":"1.0.0","porta":7530}`
- `GET /api/demo` → relatório da demo (moldes, cenários, contagens de sensíveis)
- `POST /api/derivar` com `{"logs":"..."}` → relatório completo da derivação

## Testes

```bash
make test    # node --test tests/*.test.ts (derivação, minimização, máscara, servidor)
make check   # testes + gráfico byte a byte + demo + derivar no exemplo
```

## Privacidade

Tudo roda localmente: sem rede externa, sem CDN, sem telemetria e sem pacotes de terceiros. O servidor escuta só em `127.0.0.1:7530`, os logs analisados nunca saem da sua máquina e a saída já nasce com os dados sensíveis mascarados. Mesmo assim, revise as fixtures antes de versionar — a detecção cobre os padrões conhecidos, não qualquer segredo inventado.

## Licença

MIT © 2026 allyxzs. Família ARA 7xx — Engenharia & Qualidade.
