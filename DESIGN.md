# Interface do Simulador de atendimento

Registro da interface implementada no scaffold. A revisão visual e interativa sobre o motor efetivamente gerado é uma etapa de aceitação separada; este registro não declara aprovação de candidato ou implantação.

## Estrutura

Aplicativo de operação, com a edição do cenário à esquerda e uma área mais ampla de resultados à direita. A largura máxima é 1.440 px. Abaixo de 780 px, o editor precede o resultado em uma coluna. O cabeçalho mantém apenas marca e navegação de apoio.

A linha do tempo é o elemento principal de inspeção. Sua tabela equivalente continua disponível, com números tabulares, intervalos explícitos e região de rolagem identificada. Resultados antigos permanecem identificados como anteriores quando o cenário muda; ações de relatório e comparação ficam bloqueadas até novo cálculo.

## Tokens

| Papel | Valor |
| --- | --- |
| Fundo | `#f3f5fa` |
| Superfície | `#ffffff` |
| Texto | `#172342` |
| Texto secundário | `#52617b` |
| Ação principal | `#26348a` |
| Divisórias | `#d6ddeb` |
| Foco | `#bc4c00`, contorno de 3 px com afastamento de 4 px |
| Comparação | Fundo `#fff8e6`, texto `#594314` |
| Erro | Fundo `#fff0f3`, texto `#8b2039` |

## Tipografia

Lato regular e bold, em arquivos locais originais sob OFL-1.1. A família foi escolhida para um aplicativo em português com tabelas e medidas, sem dependência de CDN ou uma fonte de exibição ornamental. Corpo de 16 px, tabelas de resultado de 14 px e metadados secundários de 13 px. O título principal varia de 2,2 a 3,4 rem e o texto usa alinhamento à esquerda.

## Componentes e estados

Superfícies com borda única de 1 px e raio de 14 px. Botões retangulares com raio de 7 px, ação principal em índigo e ações auxiliares com fundo azul claro. Cada campo tem rótulo; os campos das linhas usam rótulos disponíveis para leitores de tela. Remover uma linha transfere o foco a uma linha adjacente ou à ação de adicionar.

As mensagens usam `role=status` ou `role=alert`, sem modal. Restaurar o exemplo exige abrir uma confirmação na própria página. A importação é transacional: antes de trocar os campos, valida e calcula o documento completo. Texto importado e medidas são inseridos com `textContent` ou nós SVG.

A linha do tempo usa cores por atendente, com texto e posição equivalentes na tabela. Esperas são segmentos tracejados e atendimentos são intervalos preenchidos. Um cenário vazio recebe uma mensagem própria, sem inventar tempo observado.

## Impressão e redução de movimento

O relatório de impressão usa A4 horizontal, esconde edição e navegação e mantém resumo, comparação exibida, diagrama e tabela detalhada. O aplicativo abre os detalhes antes de imprimir. Não há animação contínua; a rolagem suave é desativada com `prefers-reduced-motion`.

## Limites de verificação deste registro

O detector Impeccable rodou em modo degradado por falta dos módulos de parser e sinalizou Lato como fonte recorrente. A opção local foi preservada por legibilidade e independência de rede, com atribuições. Não se declarou verificação de contraste computado nem conferência visual por screenshots. A aceitação final deve verificar desktop, mobile, teclado, importação, comparação e relatório com o motor real em harness isolado.
