# Festa na Laje (nome provisório)

Party game para TV com o celular de controle. Primeiro minigame: **Treta na Laje**.

## Rodar
1. Instale o Node.js (versão LTS) em https://nodejs.org
2. Windows: dois cliques em `iniciar.bat`. Outros: `npm install` e depois `npm start` nesta pasta.
3. Se o firewall do Windows perguntar, permita em **redes privadas**. Sem isso o celular não entra.
4. Aponte a câmera do celular para o QR code da tela.

Para testar sozinho, use o `+` no celular para pôr robôs.

## Na TV
Abra na Google TV o endereço `http://192.168...:3000` que aparece na janela do servidor (precisa de um
navegador instalado na TV), ou ligue o computador na TV por HDMI.

## Arquivos
- `server.js`: salas e troca de mensagens
- `public/tv.js`: o jogo. Os ajustes de velocidade, força etc. ficam no `TUNE`, no começo
- `public/controle.js`: o controle do celular
- `public/sprites.js`: os bonecos

## Versão de teste online
`teste-online/` monta o mesmo jogo em uma página só, que roda no claude.ai sem servidor:
`node teste-online/montar.js <pasta-de-saida> <link-da-pagina>`. O `sala.js` faz o papel do `server.js`.

## Site (sem PC ligado)
`docs/` é o que o GitHub Pages publica: https://vitoretur.github.io/festa-na-laje
TV e celulares se conectam direto por WebRTC; o serviço gratuito do PeerJS só apresenta um ao outro.
Depois de mexer em `public/`, rode `npm run site` e envie o `docs/` atualizado.
