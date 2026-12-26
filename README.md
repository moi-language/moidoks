# MoiDoks

[Documentação de Moilang](https://moislang.github.io/moidoks/) e [busca de pacotes](https://moislang.github.io/moidoks/pacotes/).

Com Bash, Node.js 24 e o SDK contendo `moil` e `mpkg` no PATH, execute `bash build.sh` e sirva `dist/` por HTTP. Use um diretório de saída limpo. A CI fixa as revisões de [moil](https://github.com/moislang/moil), [mpkg](https://github.com/moislang/mpkg) e [packaging](https://github.com/moislang/packaging).

O gerador Site.moi monta sete páginas. Catalog.moi compila para WebAssembly e controla a classificação dos resultados, a paginação e as posições da ilustração. O navegador fornece o DOM e as operações de rede. Os testes extraem e executam o código dos artigos e compilam o próprio exemplo da página de sintaxe para Wasm.

A geração chama `mpkg search` com o endereço HTTPS do Registry. Defina `MOIL_REGISTRY` para testar outro catálogo. A saída contém um nome e uma versão por linha. A interface mostra a versão mais recente de cada pacote. A busca no navegador usa esse arquivo de texto, sem baixar manifestos. O GitHub Pages recebe apenas a pasta dist após validação, a cada envio à main, por execução manual ou na atualização horária. Se o comando falhar, a versão anterior continua publicada.

Em envios à main e execuções manuais, a CI testa o site em quatro larguras com Chrome. Para repetir depois da geração, use `npm ci --prefix tests --ignore-scripts` e `node tests/layout.mjs` no Linux com Chrome instalado. O teste executa o mpkg contra um índice temporário. Os pacotes de teste e as capturas ficam fora de dist.
