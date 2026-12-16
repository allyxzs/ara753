import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  derivarFixtures, detectarSensivel, fixturesJSON, normalizarRota, parseLogs,
} from "../src/fixtures.ts";
import { LOG_DEMO, relatorioDemo } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("demo: 13 eventos viram 8 moldes e 11 cenários", () => {
  const r = relatorioDemo();
  assert.equal(r.linhas, 14);
  assert.equal(r.eventos, 13);
  assert.equal(r.ignoradas, 1);
  assert.equal(r.fixtures.length, 8);
  assert.equal(r.fixtures.reduce((s, f) => s + f.cenarios.length, 0), 11);
  assert.equal(r.duplicados, 2);
  assert.deepEqual(r.sensiveis,
    { email: 8, cpf: 3, telefone: 2, cartao: 1, token: 1, senha: 2 });
  assert.ok(r.bytesDepois < r.bytesAntes);
});

test("demo embutida é idêntica ao exemplo", () => {
  assert.equal(readFileSync(new URL("../exemplo/logs-exemplo.log", import.meta.url), "utf8"), LOG_DEMO);
});

test("agrupa por rota normalizada e status", () => {
  const r = relatorioDemo();
  const get = r.fixtures.find((f) => f.nome === "get-pedidos-id-200")!;
  assert.equal(get.operacao, "GET /pedidos/:id");
  assert.equal(get.ocorrencias, 2);
  assert.equal(get.cenarios.length, 1);
  assert.equal(get.cenarios[0].ocorrencias, 2);
  assert.ok(r.fixtures.some((f) => f.nome === "post-pedidos-422"));
  const uuid = ["123e4567", "e89b", "12d3", "a456", "426614174000"].join("-");
  assert.equal(normalizarRota(`/a/123/b/${uuid}?x=1`),
    "/a/:id/b/:id");
});

test("minimização corta voláteis, defaults, vazios e sobe fixos", () => {
  const r = relatorioDemo();
  const pedidos = r.fixtures.find((f) => f.nome === "post-pedidos-201")!;
  assert.deepEqual(pedidos.fixos, { canal: "web" });
  const c1 = pedidos.cenarios[0];
  assert.equal(c1.ocorrencias, 2); // duplicado idêntico deduplicado
  assert.ok(!("canal" in c1.dados));
  assert.ok(!("moeda" in c1.dados));      // default BRL
  assert.ok(!("cupom" in c1.dados));      // null
  assert.ok(!("timestamp" in c1.dados));  // volátil
  const clientes = r.fixtures.find((f) => f.nome === "get-clientes-200")!;
  assert.deepEqual(clientes.cenarios[0].dados, { busca: "maria" }); // pagina/limite/ordenacao defaults
  assert.deepEqual(clientes.cenarios[1].dados, { busca: "joao", pagina: 2 });
});

test("máscara determinística: mesmo valor, mesma máscara; nenhum original vaza", () => {
  const r = relatorioDemo();
  const texto = fixturesJSON(r);
  for (const original of ["maria@exemplo.com", "joao@exemplo.com", "529.982.247-25",
    "111.444.777-35", "98765-4321", "4111 1111 1111 1111",
    "sk_live_ficticio123456", "segredo-ficticio-1"]) {
    assert.ok(!texto.includes(original), `vazou: ${original}`);
  }
  // Maria é pessoa1 em pedidos, login e evento — igualdade preservada.
  assert.equal((texto.match(/pessoa1@exemplo\.test/g) ?? []).length, 3);
  assert.match(texto, /000\.000\.001-00/);
  assert.match(texto, /4000 0000 0000 0001/);
  assert.match(texto, /token-mascarado-1/);
  assert.equal(fixturesJSON(derivarFixtures(LOG_DEMO)), texto); // determinístico
});

test("detecção por valor: CPF com dígito verificador, cartão Luhn, JWT", () => {
  assert.equal(detectarSensivel("doc", "529.982.247-25"), "cpf");
  assert.equal(detectarSensivel("doc", "529.982.247-24"), null); // DV errado
  assert.equal(detectarSensivel("numero", "4111 1111 1111 1111"), "cartao");
  assert.equal(detectarSensivel("numero", "4111 1111 1111 1112"), null); // Luhn falha
  assert.equal(detectarSensivel("contato", "alguem@empresa.com.br"), "email");
  assert.equal(detectarSensivel("fone2", "(21) 97654-3210"), "telefone");
  assert.equal(detectarSensivel("cabecalho", "Bearer abc123def456"), "token");
  assert.equal(detectarSensivel("senha", "qualquer"), "senha"); // pela chave
  assert.equal(detectarSensivel("produto", "caderno"), null);
});

test("parse de texto estruturado e de evento chave=valor", () => {
  const { eventos, ignoradas } = parseLogs([
    "2026-12-10 10:00:00 POST /pedidos 201 total=10 canal=app",
    "evento=estoque.baixado produto=caderno qtd=2",
    "ruído qualquer",
    "",
    "# comentário",
  ].join("\n"));
  assert.equal(eventos.length, 2);
  assert.equal(ignoradas, 1);
  assert.equal(eventos[0].operacao, "POST /pedidos");
  assert.equal(eventos[0].status, 201);
  assert.deepEqual(eventos[0].dados, { total: 10, canal: "app" });
  assert.equal(eventos[1].operacao, "evento:estoque.baixado");
});

test("log vazio ou só ruído gera zero moldes sem quebrar", () => {
  const r = derivarFixtures("nada aqui\noutra linha solta\n");
  assert.equal(r.eventos, 0);
  assert.equal(r.fixtures.length, 0);
  assert.equal(r.bytesAntes, 0);
});

test("gráfico determinístico e igual ao asset", () => {
  assert.equal(graficoSVG(), graficoSVG());
  assert.equal(readFileSync(new URL("../assets/grafico.svg", import.meta.url), "utf8"), graficoSVG());
});
