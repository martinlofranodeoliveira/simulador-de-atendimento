# Simulador de atendimento

Um aplicativo em português para explorar filas de atendimento: edite chegadas e durações, compare a quantidade de atendentes e confira cada espera em uma linha do tempo.

[Comparar cenários de fila na Lofrano Tecnologia](https://lofranotecnologia.com.br/aplicacoes/simulador-de-atendimento.html)

É uma demonstração técnica reutilizável da **LOFRANO TECNOLOGIA**, com dados fictícios e funcionamento local. Não opera uma fila real, não mede pessoas e não promete resultados de capacidade em produção.

## Experimentar localmente

Você precisa de Node.js 22 ou superior para gerar o pacote, e de um servidor de arquivos estáticos. Não há pacotes npm para instalar.

```sh
node scripts/build.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Abra `http://127.0.0.1:8080`. O aplicativo usa módulos JavaScript; abrir o HTML pelo protocolo `file:` pode ser bloqueado pelo navegador. O servidor do exemplo é somente para desenvolvimento local.

Para hospedar, publique **o conteúdo de `dist`** em um serviço de arquivos estáticos, como GitHub Pages ou Sites. Os caminhos relativos funcionam em uma subpasta. Não é necessário servidor de aplicação, banco, credencial ou função paga.

## O que você consegue fazer

- Informar de um a 16 atendentes e até 200 chegadas.
- Adicionar, editar e remover atendimentos por um identificador fictício.
- Comparar o mesmo cenário com outra quantidade de atendentes.
- Inspecionar espera, início e fim na linha do tempo e na tabela completa.
- Importar e exportar um cenário JSON, imprimir e baixar um relatório JSON.
- Trabalhar por teclado e em telas estreitas, com uma representação textual completa.

O exemplo inicial está em [examples/atendimento-ficticio.json](examples/atendimento-ficticio.json). Um cenário vazio também é válido.

## Como a fila funciona

O tempo começa no minuto zero. A fila é única e segue a ordem de chegada, sem interrupções, prioridades ou abandono. Chegadas no mesmo minuto seguem a ordem das linhas de entrada.

Para cada pessoa, o motor escolhe o atendente livre com menor número. Se todos estão ocupados, escolhe o que fica disponível primeiro, desempatando pelo menor número. Durações, chegadas e horários são minutos inteiros.

A ocupação divide a soma das durações pela capacidade total observada do minuto zero ao último término. Por isso, uma primeira chegada tardia inclui o período inicial ocioso. Ocupação não equivale à produtividade ou à qualidade de um serviço. Médias e percentuais usam arredondamento de metades para cima, documentado em [CONTRACT.json](CONTRACT.json).

## Formato e API

```json
{
  "schemaVersion": 1,
  "servers": 2,
  "arrivals": [
    {"id": "P01", "arrival": 0, "duration": 8},
    {"id": "P02", "arrival": 2, "duration": 5}
  ]
}
```

Os IDs devem ser únicos, de um a 48 caracteres ASCII alfanuméricos, hífen ou sublinhado, começando por letra ou número. Chegadas: de 0 a 100.000; durações: de 1 a 10.000. Campos desconhecidos, valores fracionários e versões diferentes de 1 são recusados. Arquivos de entrada têm limite de **256 KiB** e devem estar em UTF-8.

O motor ESM é uma função pura, sem dependências ou acesso ao navegador:

```js
import { simulate } from './src/engine.js';
const result = simulate({schemaVersion: 1, servers: 1, arrivals: []});
```

O retorno contém `jobs` na ordem de escalonamento e `summary`, com contagens, espera total/máxima/média, minutos atendidos/ociosos, horizonte e ocupação. `meanWaitHundredths` representa centésimos de minuto; `utilizationBasisPoints`, centésimos de ponto percentual. O motor não modifica a entrada. Consulte o contrato para as chaves exatas e limites.

## Arquitetura

| Parte | Responsabilidade |
| --- | --- |
| `src/engine.js` | Simulação pura, escalonamento e resumo determinístico. |
| `src/scenario.js` | Fronteira de importação, validação do formulário e exemplo fictício. |
| `src/app.js` | Interações, SVG, tabela, comparação e exportações. |
| `scripts/build.mjs` | Cópia de uma lista fechada de arquivos para `dist` e manifesto SHA-256. Não executa o motor. |
| `tests` | Contrato público, fronteiras de dados e estrutura da interface. |

O cenário não é salvo automaticamente. Fechar ou recarregar a aba descarta alterações. Exporte JSON antes disso. A importação só substitui o cenário depois de validar e calcular o documento completo; um arquivo inválido preserva o trabalho atual. Resultados anteriores são marcados quando a entrada muda, e imprimir/exportar o relatório exige uma simulação atualizada.

## Verificar e desenvolver

```sh
node --test tests/*.test.js
node --check src/app.js
node --check src/engine.js
node scripts/build.mjs
```

Execute testes de código gerado somente em um ambiente isolado, sem rede, credenciais ou escrita na fonte. O comando público de CI é `python3 -S scripts/checks-offline.py`; as instruções de isolamento são fornecidas junto ao helper revisado. Testes de estrutura não substituem uma revisão visual ou interativa. Um motor que ainda lance `SIMULATOR_NOT_IMPLEMENTED` deve falhar nos testes funcionais e não constitui uma versão publicável.

Para integrar à página de projetos de uma organização, use [docs/PORTFOLIO.md](docs/PORTFOLIO.md). Para hospedagem estática, consulte [docs/HOSPEDAGEM.md](docs/HOSPEDAGEM.md). Há orientação de contribuição em [CONTRIBUTING.md](CONTRIBUTING.md) e limites de segurança em [SECURITY.md](SECURITY.md).

## Licença

MIT para o aplicativo. Fontes Lato sob OFL-1.1, com atribuições preservadas em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Projeto demonstrativo criado pela LOFRANO TECNOLOGIA; não representa implantação ou contratação por órgão público ou cliente.
