# Simulador de atendimento

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML, CSS e JavaScript ESM estáticos, sem dependências de execução. Escolha explícita no contrato de implementação aprovado para esta entrega. Hospedagem de arquivos estáticos, com pacote `dist` reproduzível.

## Users

Pessoas que estudam a capacidade de balcões de atendimento em organizações comunitárias, empresas ou serviços públicos, usando um cenário fictício e determinístico.

## Product Purpose

Editar chegadas e durações, comparar quantidades de atendentes e compreender a espera produzida por uma fila FCFS. O resultado deve ser explicável por pessoa atendida e por linha do tempo.

## Operating Context

Aplicativo local no navegador. A simulação começa no minuto zero. O exemplo é fictício. Arquivos JSON permitem compartilhar cenários sem conta ou transmissão a servidores. O navegador não conserva os dados automaticamente.

## Capabilities and Constraints

De zero a 200 chegadas, um a 16 atendentes, minutos inteiros e identificadores limitados. Fila única, sem prioridades, interrupções ou abandono. Motor puro separado da interface, nenhuma rede, credencial, telemetria ou persistência automática. A interface deve importar e exportar JSON, comparar capacidades, apresentar uma linha do tempo SVG e uma tabela de resultados e imprimir um relatório.

## Brand Commitments

LOFRANO TECNOLOGIA. Português claro e escopo honesto. Projeto demonstrativo open source sob MIT. Não alegar implantação em órgão público, certificação, previsão de demanda real ou operação de fila real.

## Evidence on Hand

Contrato de entrada, escalonamento e resultado fornecido pelo coordenador. O motor desta base permanece deliberadamente não implementado até receber geração e validação independentes. Não há clientes, depoimentos, números de adoção ou implantações a declarar.

## Product Principles

- Toda medida deve ser explicável pela escala produzida.
- Entradas inválidas não podem substituir um cenário válido importado.
- A demonstração deve funcionar sem conexão depois de carregada.
- A aparência deve facilitar a comparação e a inspeção, sem esconder limitações.

## Accessibility & Inclusion

Rótulos explícitos, navegação por teclado, foco visível, tabela textual equivalente à visualização SVG e composição que preserve a tarefa em telas estreitas. Sem informação transmitida apenas por cor.
