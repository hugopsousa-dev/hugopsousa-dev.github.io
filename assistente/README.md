# Assistente Huguera no navegador

Processamento local das traduções Wii U. Não há backend nem upload dos originais. `fetch` busca somente manifestos, deltas BPS e guias estáticos do próprio site. Os arquivos selecionados são lidos como File/Blob; o destino é uma pasta nova dentro da pasta autorizada pelo usuário via File System Access API.

## Componentes

- app.mjs: seleção explícita de jogo, arquivos e pasta; detecção de compatibilidade.
- worker.mjs: processamento fora da interface, progresso e cancelamento.
- engine.mjs: BPS linear SourceRead/TargetRead, SHA-256/CRC, normalização da entrada Deus Ex, reconstrução LNS5 e reextração integral dos 120 MSBTs de Fatal Frame.
- hash.mjs: SHA-256 incremental e CRC-32; arquivos grandes são processados em blocos de 4 MiB.
- dados/: somente manifestos e deltas BPS; nenhum recurso completo de jogo.

Chrome/Edge com a seleção de pasta são o fluxo suportado. O navegador solicita permissão para a pasta de saída. Não se deve escolher uma pasta de originais nem o disco inteiro. A página não altera proteções do sistema operacional.

O código não altera as entradas. Cada geração cria pasta com nome único. `PRONTO_PARA_INSTALAR.txt` só é gravado após conferência; falha/cancelamento tenta remover somente a pasta criada pelo próprio trabalho. Fechar a aba pode deixar uma saída incompleta, sinalizada por arquivo de andamento.

## Validação v1.2

Motor testado no Mac com adaptadores locais de arquivos em Node: NFS e Deus Ex com hashes de saída exatos; Fatal Frame com corpo original preservado, 120 textos reextraídos e iguais à referência, além do RPX exato. SHA-256 foi comparado com node:crypto em vários tamanhos e fragmentações; CRC-32 tem vetor conhecido. Os 125 BPS foram conferidos e cópias corrompidas recusadas.

Worker executado também no navegador Chromium integrado com arquivos NFS selecionados e saída no armazenamento privado do navegador (OPFS): hashes iguais ao motor local. A seleção da pasta real e a interface no Chrome/Edge externo não puderam ser concluídas pela automação; teste manual de ponta a ponta permanece pendente. Não houve novo teste no console.

A compressão deflate do navegador pode gerar bytes de archive diferentes dos do Python. Os MSBTs, seus tamanhos, hashes e CRCs e a tabela de carregamento do RPX são conferidos, e o corpo não editado é preservado byte a byte. A equivalência estrutural não substitui um novo teste visual em Wii U.

A fonte de teste de Fatal Frame foi recomposta a partir da tabela original de backup e bytes originais retidos no archive local. Deus Ex usou prefixo original preservado e normalização de 16 bytes já documentada na v1.1. Não representam novos dumps integrais independentes.

Não há analytics, dependências externas, chaves, login, mensagens nem envio de arquivos de jogo no assistente. Consulte LICENCA.txt (código próprio MIT).
