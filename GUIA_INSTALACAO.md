# Como instalar as traduções Huguera no Wii U

Guia revisado em 27/10/2026. Todos os downloads v1.1 seguem o mesmo fluxo: **baixar → extrair → abrir o assistente → selecionar os arquivos do próprio jogo → gerar SAIDA_PTBR → copiar a pasta wiiu para o SD → testar**.

A pasta `sdcafiine` aparece dentro de `SAIDA_PTBR/wiiu` depois da geração. Não renomeie `patches` ou `patch_data` para tentar instalar. O ZIP não inclui o jogo nem precisa de assinatura de IA.

## Escolha seu jogo

- [Fatal Frame: Maiden of Black Water / Project Zero — EUR, 00050000101D3F00](https://hugopsousa-dev.github.io/guias/FatalFrame-MOBW-PTBR.html). Exige 4 GB livres e instalação adicional do RPX no Wii U por FTP. Copiar somente ao SD não conclui.
- [Need for Speed: Most Wanted U — USA, 0005000010128800](https://hugopsousa-dev.github.io/guias/NFS-MWU-PTBR.html). Exige os dois BNDLs da sua cópia e gera o mod para o SD.
- [Deus Ex: Human Revolution — Director’s Cut — USA, 000500001012BA00](https://hugopsousa-dev.github.io/guias/DXHR-PTBR.html). Exige os bigfiles .000 e .024 da sua cópia e gera o mod para o SD. Use v1.1: o ZIP antigo v1.0 continha arquivos de outro jogo.

## Primeira instalação

1. Baixe o ZIP no [site de downloads](https://hugopsousa-dev.github.io/) e extraia tudo no computador.
2. Instale Python 3.10 ou mais recente pelo [site oficial](https://www.python.org/downloads/), com Tcl/Tk para a janela e Python Launcher no Windows.
3. Abra `COMO_INSTALAR.html` na pasta extraída e confira a região do jogo. O mesmo texto está em `COMO_INSTALAR.md`.
4. Abra `INICIAR_WINDOWS.cmd` ou `INICIAR_MAC.command`. A alternativa por terminal, se precisar, está no guia de cada jogo.
5. Selecione os dois arquivos originais indicados e onde salvar. Clique em GERAR PASTA PT-BR e aguarde. Uma versão incompatível é recusada; os originais são preservados.
6. Abra SAIDA_PTBR. Copie o mod gerado para SD:/wiiu/sdcafiine, preservando os outros jogos e plugins. Não substitua a pasta wiiu inteira.
7. No Fatal Frame, faça também a etapa do RPX descrita no guia antes de iniciar o jogo.
8. Ejete o SD corretamente. Abra o jogo no Aroma, com SDCafiine instalado e ativado e idioma do console em inglês. Se houver seleção de mod, escolha PTBR ou NFS-MWU-PTBR conforme o jogo.

## Dúvidas comuns

**Só vieram patches e ferramentas. Cadê sdcafiine?** Os pacotes são geradores: a pasta pronta será criada depois que você selecionar os arquivos do seu jogo.

**Posso mudar o número da pasta para outra região?** Não. O número identifica o jogo e a região; arquivos de outra revisão podem ter estruturas diferentes.

**Como atualizar?** Guarde a pasta antiga do mod fora do SD e coloque a nova no mesmo lugar. No Fatal Frame, mantenha o archive e o RPX da mesma revisão e preserve o RPX original.

**Como pedir ajuda?** Clique em “reportar erro” no cartão do jogo e envie a mensagem de erro, versão, região e nome do arquivo. Não envie jogos, chaves, licenças nem saves.

## Referências

- [SDCafiine oficial: instalação e estrutura dos mods](https://github.com/wiiu-env/sdcafiine_plugin)
- [FTPiiU oficial para Aroma](https://github.com/wiiu-env/ftpiiu_plugin)
- [Canal Huguera](https://www.youtube.com/channel/UCJcKIDhtlBCZ_6YjnmoWXCQ)
