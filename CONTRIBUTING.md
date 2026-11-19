# Contribuir

Relate um problema com um cenário JSON mínimo e fictício, o resultado observado e a regra do contrato que não foi atendida. Não inclua nomes, contatos, credenciais ou dados de atendimento reais.

Antes de propor mudanças, leia `CONTRACT.json`. Preserve as chaves da API, os limites, a ordem estável das chegadas, o arredondamento e a ausência de mutação da entrada. Mudanças de comportamento precisam de uma versão explícita do contrato e dos exemplos.

Não há instalação de dependências. Em um ambiente de desenvolvimento isolado, execute os testes públicos e o build. Inclua uma reprodução que falhava antes da correção. Testes existentes e suas asserções devem ser preservados.

Para a interface, confira teclado, mensagens de erro, importação que preserva o cenário, tela estreita, tabela textual e impressão. Texto recebido de arquivos sempre usa `textContent`; nenhuma importação pode produzir HTML executável.

As contribuições ao código usam a licença MIT. A licença das fontes Lato deve continuar preservada.
