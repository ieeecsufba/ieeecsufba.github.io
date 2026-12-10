# Site do Capítulo IEEE Computer Society UFBA

Site estático publicado no GitHub Pages.

**Para inserir ou trocar informações, leia o [GUIA-DE-CONTEUDO.md](GUIA-DE-CONTEUDO.md).**

## Estilos (Tailwind)

O arquivo `css/tailwind.css` é **gerado** e já vem commitado, então o site funciona sem nenhum passo de build.
Sempre que adicionar ou alterar classes do Tailwind em algum HTML ou em `js/main.js`, gere o arquivo de novo:

```bash
npm install        # só na primeira vez
npm run build:css
```

Estilos próprios do site ficam em `css/style.css`.

## Substituir os placeholders aos poucos

Todo texto ou foto provisório tem uma chave (`data-placeholder="evento-1-nome"`). O script troca por conteúdo real, sem você editar o HTML:

```bash
npm install                                   # só na primeira vez (instala o sharp, que converte as fotos para WebP)
npm run placeholders                          # modo interativo: pergunta um por vez (Enter pula, "sair" encerra)
npm run placeholders -- --only evento-1       # só um grupo (ex.: tudo do evento 1)
npm run placeholders:list                     # o que ainda falta
npm run placeholders -- --set missao "Texto da missão"
npm run placeholders -- --set evento-1-foto "C:\fotos\palestra.jpg" --alt "Palestra no auditório"
npm run placeholders -- --export              # cria content/conteudo.json para ir preenchendo com calma
npm run placeholders -- --apply content/conteudo.json
npm run placeholders:check                    # falha se ainda houver placeholders (use antes de enviar)
```

A mesma chave vale em todas as páginas (o nome do evento 1 muda no carrossel e no calendário de uma vez).
No texto: `**negrito**`, links (`Texto | https://...`), e-mails e datas `DD/MM/AAAA` são reconhecidos.
O que já foi preenchido não é perguntado de novo. Depois, rode `npm run stamp` para atualizar a "Última atualização".

## Fotos

```bash
npm run img -- "C:\fotos\maria.jpg" diretoria/maria --quadrada 480   # foto quadrada (diretoria)
npm run img -- "C:\fotos\palestra.jpg" eventos/palestra              # foto comum (máx. 1600 px)
```

Converte para WebP e mostra a tag `<img>` pronta para colar.

## Última atualização

O rodapé mostra a data da última atualização do site. Ao publicar mudanças, atualize-a (e o `<lastmod>` do sitemap) com:

```bash
npm run stamp                  # usa a data de hoje (fuso de Salvador)
npm run stamp -- 2026-12-09    # ou uma data específica (AAAA-MM-DD)
```

## Antes de publicar

- Procure placeholders restantes: `grep -rn "data-placeholder" .`
- A URL base usada em `canonical`, `sitemap.xml`, `robots.txt` e Open Graph é `https://ieeecsufba.github.io/`.
  Se o endereço for outro, troque nesses arquivos e nos `<head>` das páginas.
