import { derivarFixtures, type Relatorio } from "./fixtures.ts";

// Idêntico a exemplo/logs-exemplo.log (conferido em teste).
export const LOG_DEMO = `# Logs fictícios de exemplo do ARA 753 — uso real simulado, dados inventados.
{"timestamp":"2026-12-10T09:01:12Z","request_id":"req-8f31","metodo":"POST","rota":"/pedidos","status":201,"corpo":{"cliente":{"nome":"Maria Exemplo","email":"maria@exemplo.com","cpf":"529.982.247-25","telefone":"(11) 98765-4321"},"itens":[{"produto":"caderno","qtd":2}],"total":79.8,"moeda":"BRL","canal":"web","cupom":null}}
{"timestamp":"2026-12-10T09:04:40Z","request_id":"req-8f55","metodo":"POST","rota":"/pedidos","status":201,"corpo":{"cliente":{"nome":"Maria Exemplo","email":"maria@exemplo.com","cpf":"529.982.247-25","telefone":"(11) 98765-4321"},"itens":[{"produto":"caderno","qtd":2}],"total":79.8,"moeda":"BRL","canal":"web","cupom":null}}
{"timestamp":"2026-12-10T09:11:03Z","request_id":"req-8f90","metodo":"POST","rota":"/pedidos","status":201,"corpo":{"cliente":{"nome":"João Exemplo","email":"joao@exemplo.com","cpf":"111.444.777-35"},"itens":[{"produto":"caneta","qtd":10}],"total":45,"moeda":"BRL","canal":"web"}}
{"timestamp":"2026-12-10T09:12:31Z","request_id":"req-8fa1","metodo":"POST","rota":"/pedidos","status":422,"corpo":{"cliente":{"nome":"João Exemplo","email":"joao@exemplo.com"},"itens":[],"total":0,"moeda":"BRL","canal":"web"},"resposta":{"erro":"pedido sem itens"}}
{"timestamp":"2026-12-10T09:15:00Z","metodo":"GET","rota":"/pedidos/101","status":200,"corpo":{"idioma":"pt-BR"},"resposta":{"estado":"enviado"}}
{"timestamp":"2026-12-10T09:16:22Z","metodo":"GET","rota":"/pedidos/102","status":200,"corpo":{"idioma":"pt-BR"},"resposta":{"estado":"enviado"}}
{"timestamp":"2026-12-10T09:20:10Z","metodo":"POST","rota":"/login","status":200,"corpo":{"email":"maria@exemplo.com","senha":"segredo-ficticio-1"},"resposta":{"token":"sk_live_ficticio123456"}}
{"timestamp":"2026-12-10T09:21:45Z","metodo":"POST","rota":"/login","status":401,"corpo":{"email":"joao@exemplo.com","senha":"outra-senha-ficticia"},"resposta":{"erro":"credenciais inválidas"}}
{"timestamp":"2026-12-10T09:25:00Z","metodo":"POST","rota":"/pagamentos","status":201,"corpo":{"pedido":101,"cartao":"4111 1111 1111 1111","valor":79.8,"moeda":"BRL"}}
2026-12-10 09:30:00 INFO GET /clientes?pagina=1&limite=20 200 ordenacao=asc busca=maria
2026-12-10 09:31:12 INFO GET /clientes?pagina=2&limite=20 200 ordenacao=asc busca=joao
2026-12-10 09:35:00 INFO evento=pedido.criado pedido=101 email=maria@exemplo.com canal=web
2026-12-10 09:36:00 INFO evento=pedido.criado pedido=102 email=joao@exemplo.com canal=web
linha de ruído sem estrutura nenhuma
`;

export function relatorioDemo(): Relatorio {
  return derivarFixtures(LOG_DEMO);
}
