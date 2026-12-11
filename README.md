# Ônibus Zema

App instalável (PWA) das rotas de ônibus do Grupo Zema: https://onibuszema.github.io

Os dados e a tela vêm do Apps Script "Rotas Ônibus 2027" (My Maps + agenda "Ônibus Zema — Portal"). Mudanças de rota, avisos e layout feitas no Apps Script chegam ao app sem mexer neste repositório.

Arquivos: index.html (casca do app), sw.js (offline), manifest.webmanifest, ícones e araxa.pmtiles (mapa offline).

## Mapa offline de Araxá

O app troca o mapa do OpenStreetMap pelo arquivo `araxa.pmtiles` (Protomaps, dados © OpenStreetMap), recortado no perímetro urbano de Araxá. O sw.js baixa esse arquivo na instalação e o mapa funciona sem internet. Se o arquivo faltar, o app volta ao mapa online do OSM.

Para gerar ou atualizar o arquivo (go-pmtiles: https://github.com/protomaps/go-pmtiles/releases), no PowerShell, dentro da pasta do pmtiles.exe:

    .\pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles araxa.pmtiles --bbox=-47.000,-19.650,-46.880,-19.530 --maxzoom=15

Troque AAAAMMDD pela data de um build recente (lista em https://maps.protomaps.com/builds). Envie só o araxa.pmtiles (não o README do zip do pmtiles). Depois de enviar um arquivo novo, mude `MAPA = 'onibus-zema-mapa-v1'` no sw.js para -v2, -v3… para os celulares baixarem a versão nova. A área está também em `AREA` no index.html: se mudar o recorte, mude nos dois lugares.
