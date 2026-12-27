# MoiDoks

[Documentação de Moilang](https://moislang.github.io/moidoks/) e [busca de pacotes](https://moislang.github.io/moidoks/packages/).

Com Bash, Node.js 24 e o SDK contendo `moil` e `mpkg` no PATH, defina `MOIL_LIBRARY_ROOT` com o caminho absoluto de `bootstrap/library` da revisão de [moislang/moil](https://github.com/moislang/moil) em `moil.revision`. Inclua `bootstrap/fixtures/projects` no checkout e execute `bash build.sh` e sirva `dist/` por HTTP. Use um diretório de saída limpo. A CI fixa as revisões de [moil](https://github.com/moislang/moil), [mpkg](https://github.com/moislang/mpkg) e [packaging](https://github.com/moislang/packaging).

O guia tem 23 capítulos de integração com APIs e 57 capítulos sobre modelagem, memória, biblioteca padrão, testes e distribuição. As edições em português brasileiro, inglês, espanhol, francês, alemão e japonês compartilham fontes e identificadores. Abra [o livro](https://moislang.github.io/moidoks/pt-br/), use a barra para buscar e as setas para mudar de capítulo. Progresso, favoritos, tamanho e tema ficam no navegador.

## Estrutura editorial

O gerador Book.moi escreve o sumário, os capítulos, as práticas, os exercícios e os links das seis edições. Site.moi cria a entrada do leitor. Os caminhos canônicos usam `book`, `reference`, `packages` e `roadmap`. Os links antigos redirecionam preservando o idioma, a consulta e o fragmento. O adaptador de arquivos em generator/prepare.mjs verifica as traduções, executa os exemplos e prepara os dados de entrada. Use a versão de compilador e a biblioteca indicadas no workflow para reproduzir os testes.

Nos capítulos 01 a 23, a primeira linha identifica módulo, teste, método e intervalo de linhas do exemplo. As duas seguintes contêm título e contrato nas seis línguas. O gerador extrai assinaturas públicas e exemplos da revisão fixada em `moil.revision`. Confira os intervalos ao atualizar essa revisão.

A referência usa os comentários `///` adjacentes aos tipos e membros públicos. Para os tipos, também são aceitos comentários `//` imediatamente acima da declaração. Na ausência de comentários, use `generator/type-docs.json` com o nome qualificado sem o prefixo `moilang.library.`. A referência apresenta 15 tipos por página. O filtro por categoria combina com a busca por nome, caminho de importação, método ou documentação. Alterar qualquer filtro volta à primeira página. A página inicial contém pastas temáticas, atalhos de posse e empréstimos e um índice alfabético dos capítulos. Cada método remete à linha da declaração na revisão fixada.

Cada linha de `translations/scenarios.txt` indica o início da seção, a chave de tradução, o capítulo de destino, o nome do programa em `examples/` e os títulos nos seis idiomas. Use `-` no primeiro campo para um exemplo adicional sem abrir outra seção. Registre a saída esperada em `generator/prepare.mjs`. O gerador executa os programas e compara a saída antes de publicar os links.

Do capítulo 24 em diante, cada arquivo book/NN.txt tem dez linhas com seis traduções separadas por `|`, em ordem pt-BR, en, es, fr, de e ja. As duas primeiras linhas contêm título e objetivo. Seguem três etapas, duas comparações de práticas (`evite~prefira`) e três exercícios (`pergunta~dica~solução`). Use crases para trechos de código. O arquivo examples/CNN.moi é compartilhado. O capítulo 34 usa o projeto em `examples/C34/` com dois módulos e um arquivo de configuração. O exemplo deve terminar com status zero. Erros intencionais são verificados separadamente. Não traduza identificadores dos programas nem comandos.

As ilustrações são modelos didáticos. Os laboratórios executam módulos compilados antecipadamente. A página não compila entradas de usuários. O projeto final combina a função progress do capítulo 80 e o adaptador de terminal em projects/Progress.moi.

## Busca e testes

 Catalog.moi compila para WebAssembly e controla a classificação dos resultados, a paginação e as posições da ilustração. O navegador fornece o DOM e as operações de rede. A geração executa os 57 exemplos independentes. Os testes de integração nativa estão no repositório do compilador.

A geração chama `mpkg search` com o endereço HTTPS do Registry. Defina `MOIL_REGISTRY` para testar outro catálogo. A saída contém um nome e uma versão por linha. A interface mostra a versão mais recente de cada pacote. A busca no navegador usa esse arquivo de texto, sem baixar manifestos. O GitHub Pages recebe apenas a pasta dist após validação, a cada envio à main, por execução manual ou na atualização horária. Se o comando falhar, a versão anterior continua publicada.

Em envios à main e execuções manuais, a CI testa o site em quatro larguras com Chrome. Para repetir depois da geração, use `npm ci --prefix tests --ignore-scripts` e `node tests/layout.mjs` no Linux com Chrome instalado. O teste executa o mpkg contra um índice temporário. Os pacotes de teste e as capturas ficam fora de dist.

### Portuguese study guide

The Portuguese reader links to the [study guide](https://moislang.github.io/moidoks/pt-br/guide/).
The build downloads the book from the Moil commit in `guide.revision` and installs
the locked Markdown renderer with npm. Update this revision independently of
`moil.revision`, which selects the compiler fixtures and library. To preview local
changes, set `MOI_GUIDE_ROOT` to the absolute path of the Moil `docs/book` directory
before running `bash build.sh`. Only build trusted sources because the guide
supports inline HTML for expandable answers.
