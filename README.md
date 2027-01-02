# Festa na Laje

Party game para TV com o celular de controle. 

**Rei da Laje** (visto de lado): cada rodada sorteia uma prova e um mapa. Quem vence ganha um pedaço da coroa, e com 5 pedaços vira rei.
As provas curtas pedem 2 vitórias. No celular de quem manda na sala dá para mudar isso, escolher uma prova só, tirar provas do sorteio e pular.
Provas: Cobrinha, Passinho, Guerra de Balão, Rouba-Monte, Quem Sou Eu, Chinelão da Neide, Blecaute, Puxadinho, Varal Humano, Dia de Mudança e Carrinho de Rolimã (as três só em Duplas), Pinta a Laje, Parou o Baile, Pipa Avoada, Golzinho, Chuva de Botijão, Guerra de Chinelo, Corrida na Laje, Enchente, Rojão Aceso, Segura a Coroa, Piso de Isopor, Caça ao Troco, Guerra de Pisão, Varal Elétrico, Fuga na Viela (em 3D), Voo de Pombo, Pisão 2.0, Travessia, Treta na Laje, Trator na Laje e Coroa na Base. O que já foi aprovado e o que falta testar está em [PROVAS.md](PROVAS.md).

**Modos:** Rei da Laje (primeiro a 5 pedaços), Duplas (parceiro fixo, com provas próprias), Fase Maluca (quem está em último escolhe uma carta antes de cada prova), Todas as provas (cada uma uma vez; quem tiver mais coroas ganha) e Uma prova.

## Rodar
1. Instale o Node.js (versão LTS) em https://nodejs.org
2. Windows: dois cliques em `iniciar.bat`. Outros: `npm install` e depois `npm start` nesta pasta.
3. Se o firewall do Windows perguntar, permita em **redes privadas**. Sem isso o celular não entra.
4. Aponte a câmera do celular para o QR code da tela.

No celular, `sair da sala` tira você do jogo; quem manda na sala também vê a lista de jogadores e pode expulsar.

Para testar sozinho, use o `+` no celular para pôr robôs.

## No PC, com teclado
https://vitoretur.github.io/festa-na-laje/pc (ou `/pc` no servidor local): WASD anda, espaço pula, J é a ação, Enter começa e dá pronto.
Não precisa de celular, mas quem quiser ainda pode entrar pelo QR code.

## Na TV
Abra na Google TV o endereço `http://192.168...:3000` que aparece na janela do servidor (precisa de um
navegador instalado na TV), ou ligue o computador na TV por HDMI.

## Arquivos
- `server.js`: salas e troca de mensagens
- `public/tv.js`: o que os minigames têm em comum. Velocidade, força etc. ficam no `TUNE`, no começo
- `public/jogos/`: um arquivo por minigame, com os ajustes de cada um no começo
  - `rei-mapas.js`: mapas desenhados com letras, fáceis de mudar
  - `rei-provas.js`: as regras de cada prova
  - `rei-dupla.js` e `rei-malandra.js`: as provas de dupla e as da 0.28
  - `rei-cuca.js`: Passinho, Guerra de Balão e Rouba-Monte
  - `rei-cobra.js`: Cobrinha
  - `laje.js` e `laje-hd.js`: a turma e o cenário da sala de espera
  - `sorteio.js`: a roleta e as cartas da Fase Maluca
  - `resenha.js`: replay, prêmios e placar
  - `rei-fuga.js`: a prova em 3D, com motor e câmera próprios
  - `rei-ar.js`: Voo de Pombo e Pisão 2.0 (jetpack)
  - `rei-pista.js`: Corrida e Trator, com a tela andando
  - `rei-festa.js`: Pinta a Laje, Parou o Baile e Golzinho
  - `rei-pipa.js`: Pipa Avoada
  - `rei-rua.js`: Travessia
  - `rei-base.js`: Coroa na Base e o `ESTILINGUE`, que serve para outras provas
  - `rei.js`: pulo, tranco, colisão, robôs e desenho
- `public/acordada.js`: impede a tela de descanso da TV (libera depois de 30 min sem nenhum celular)
- `public/sprites.js`: as fantasias e as cores dos bonecos
- `public/regras.js`: a tela de regra de cada prova, com a animação e o PRONTO
- `public/musica.js`: o funk em 8 bits, tocado na hora
- `public/controle.js`: o controle do celular
- `public/pc.html` e `public/pc.js`: a TV e o controle na mesma janela, para jogar com teclado
- `public/progresso.js`: o progresso de cada jogador, guardado no aparelho dele. As seções do vestiário ficam em `GRUPOS`, no mesmo arquivo; as condições de desbloqueio ficam em `sprites.js`, no campo `trava` (`tudo: true` libera todos)
- `public/fotos/`: a foto de cada prova na seleção (tiradas por `site-online/fotos.js`)

## Versão de teste online
`teste-online/` monta o mesmo jogo em uma página só, que roda no claude.ai sem servidor:
`node teste-online/montar.js <pasta-de-saida> <link-da-pagina>`. O `sala.js` faz o papel do `server.js`.

## Site (sem PC ligado)
`docs/` é o que o GitHub Pages publica: https://vitoretur.github.io/festa-na-laje
TV e celulares se conectam direto por WebRTC; o serviço gratuito do PeerJS só apresenta um ao outro.
Depois de mexer em `public/`, rode `npm run site` e envie o `docs/` atualizado.
