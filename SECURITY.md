# Segurança e limites

O aplicativo foi desenhado para cenários fictícios no navegador. Não tem autenticação, compartilhamento entre usuários, sincronização, fila real ou backend. Não o apresente como sistema multiusuário de atendimento.

- Não informe nomes, documentos, contatos ou dados sensíveis. Use identificadores fictícios.
- Não há transmissão automática, análise de uso ou armazenamento persistente. O JSON exportado passa a estar sob sua responsabilidade.
- A política CSP bloqueia conexões e código remoto. Os módulos, estilos e fontes são locais.
- A importação verifica tamanho, UTF-8, formato fechado, limites e unicidade dos IDs antes de substituir o cenário. Arquivos não são executados.
- O motor e seus testes precisam ser executados em ambiente isolado durante a validação de código novo. A validação estática de arquivos não é uma sandbox.
- O exemplo com `python3 -m http.server` é uma conveniência local, vinculado ao loopback, sem recursos de segurança de um servidor de produção.

Para relatar uma falha, descreva a classe do problema com dados fictícios e use os canais de contato do proprietário do repositório. Não publique credenciais nem dados pessoais em issues.
