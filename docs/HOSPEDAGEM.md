# Publicar a demonstração

Gere a pasta estática com `node scripts/build.mjs`. O build copia somente uma lista fechada de arquivos e produz `dist/build-manifest.json` com seus hashes SHA-256. Não há instalação, minificação, fetch remoto ou execução do motor nesta etapa.

O helper de isolamento pode usar `node scripts/build.mjs --output /tmp/atendimento-dist` para comprovar o build sem escrever na fonte montada somente leitura. Esse é o único destino alternativo aceito. Não se destina a publicação direta da pasta temporária.

## GitHub Pages

Após a revisão e os testes do mesmo commit, a pasta `dist` pode ser enviada como artefato de Pages. O proprietário precisa ativar o destino correspondente no repositório. A compilação do pacote não comprova que uma URL de Pages foi publicada; confirme a implantação antes de divulgar o endereço.

## Sites ou outra hospedagem estática

Use `dist` como raiz do conteúdo estático. Inclua `index.html`, `styles.css`, `src`, `assets`, exemplos e licenças. Os caminhos são relativos para aceitar um subcaminho, sem reescrever o código. Não injete chaves, dados de clientes ou configurações privadas no pacote.

O aplicativo inteiro pode ficar em um projeto independente e receber um link de uma página de portfólio. Não precisa alterar o site institucional nem seu servidor de produção.

## Conferência após a implantação

1. Abra a demonstração por HTTPS e confirme o carregamento das fontes e módulos locais.
2. Simule o exemplo, compare outra capacidade e confira o relatório.
3. Em tela estreita, edite uma chegada e percorra a tabela pelo teclado.
4. Exporte o cenário e importe o mesmo arquivo. Um JSON inválido deve preservar o cenário existente.
5. Confira a impressão e o manifesto do build correspondente ao commit publicado.

Não marque uma URL como ativa antes de uma confirmação real. A documentação do pacote não equivale à validação de uma implantação.
