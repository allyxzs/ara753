import { readFileSync, writeFileSync } from "node:fs";
import { derivarFixtures, fixturesJSON, resumoTexto } from "./fixtures.ts";
import { relatorioDemo } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir, PORTA } from "./servidor.ts";

export const VERSAO = "1.0.0";

const USO = `ARA 753 — Fixtures Inteligentes (caixa de moldes)
Cenários montados a partir do uso real: logs viram fixtures minimizadas
e com dados sensíveis mascarados. Nada sai da máquina.

Uso:
  ara753 demo                        derivação determinística do exemplo
  ara753 derivar <arquivo.log>       fixtures em JSON (stdout)
  ara753 derivar <arquivo> --saida fixtures.json
  ara753 analisar <arquivo.log>      só o resumo dos moldes
  ara753 grafico                     SVG dos moldes da demo (stdout)
  ara753 serve                       interface web em http://127.0.0.1:${PORTA}
  ara753 --version | --help
`;

const [comando, ...resto] = process.argv.slice(2);
switch (comando) {
  case undefined:
  case "--help":
  case "-h":
    process.stdout.write(USO);
    break;
  case "--version":
  case "-v":
    console.log("ara753", VERSAO);
    break;
  case "demo":
    process.stdout.write(resumoTexto(relatorioDemo()));
    break;
  case "grafico":
    process.stdout.write(graficoSVG());
    break;
  case "serve":
    servir();
    break;
  case "derivar":
  case "analisar": {
    const arquivo = resto.find((a) => !a.startsWith("--"));
    if (!arquivo) { console.error("informe o arquivo de logs"); process.exit(1); }
    const rel = derivarFixtures(readFileSync(arquivo, "utf8"));
    if (comando === "analisar") {
      process.stdout.write(resumoTexto(rel));
    } else {
      const idx = resto.indexOf("--saida");
      if (idx >= 0 && resto[idx + 1]) {
        writeFileSync(resto[idx + 1], fixturesJSON(rel));
        const cenarios = rel.fixtures.reduce((s, f) => s + f.cenarios.length, 0);
        console.log(`${rel.fixtures.length} moldes · ${cenarios} cenários escritos em ${resto[idx + 1]}`);
      } else {
        process.stdout.write(fixturesJSON(rel));
      }
    }
    break;
  }
  default:
    console.error("comando desconhecido:", comando);
    process.stdout.write(USO);
    process.exit(1);
}
