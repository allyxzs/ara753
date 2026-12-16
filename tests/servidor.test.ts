import { test } from "node:test";
import assert from "node:assert/strict";
import { criarServidor } from "../src/servidor.ts";

test("health, demo, derivar e página via API", async () => {
  const srv = criarServidor();
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  const porta = (srv.address() as { port: number }).port;
  try {
    const health = await (await fetch(`http://127.0.0.1:${porta}/api/health`)).json() as any;
    assert.equal(health.ok, true);
    assert.equal(health.agente, "ara753");
    assert.equal(health.porta, 7530);
    const demo = await (await fetch(`http://127.0.0.1:${porta}/api/demo`)).json() as any;
    assert.equal(demo.fixtures.length, 8);
    const derivado = await (await fetch(`http://127.0.0.1:${porta}/api/derivar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        logs: '{"metodo":"POST","rota":"/cadastro","status":201,"corpo":{"email":"a@b.com","senha":"x123456"}}',
      }),
    })).json() as any;
    assert.equal(derivado.fixtures[0].nome, "post-cadastro-201");
    assert.equal(derivado.fixtures[0].cenarios[0].dados.email, "pessoa1@exemplo.test");
    assert.equal(derivado.fixtures[0].cenarios[0].dados.senha, "senha-mascarada-1");
    const pagina = await (await fetch(`http://127.0.0.1:${porta}/`)).text();
    assert.match(pagina, /Fixtures Inteligentes/i);
    assert.match(pagina, /compartimento/);
    assert.match(pagina, /dobradicas/);
  } finally {
    srv.close();
  }
});
