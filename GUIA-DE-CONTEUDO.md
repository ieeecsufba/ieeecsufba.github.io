# Guia de conteúdo: como inserir e trocar informações no site

Este guia explica **o que mexer, em qual arquivo e em qual comando** para cada tipo de informação.
Leia primeiro a seção 1 (o fluxo de sempre); o resto é consulta.

---

## 1. O fluxo de sempre (vale para qualquer mudança)

1. **Atualize o projeto** (`git pull`) para não trabalhar em cima de uma versão antiga.
2. **Faça a mudança** (script, ou edição direta do HTML; veja as seções abaixo).
3. **Veja no navegador** (Live Server do VS Code, porta 5501). Teste também no celular: no Chrome, `F12` e o ícone de celular.
4. Se você **adicionou classes novas do Tailwind** (ex.: `bg-red-500`), rode `npm run build:css`.
5. Antes de publicar:
   ```bash
   npm run placeholders:check   # avisa se ainda há texto provisório
   npm run stamp                # atualiza a "Última atualização" do rodapé
   ```
6. **Publique:** `git add .`, `git commit -m "Atualiza eventos"`, `git push`. O GitHub Pages atualiza em 1 a 2 minutos.
7. Abra o site publicado e confira (use `Ctrl+F5` para ignorar o cache).

> Dica: faça commits pequenos e frequentes. Além de permitir desfazer qualquer erro, o histórico do GitHub
> serve de evidência de manutenção contínua (critério do regulamento).

Primeira vez no computador: `npm install` (instala as ferramentas; só precisa rodar uma vez).

---

## 2. Trocar os placeholders (texto e fotos provisórios)

Tudo que é provisório aparece entre colchetes, como `[Nome do evento]`, ou como uma imagem cinza. Cada um tem uma **chave**.

```bash
npm run placeholders                    # modo interativo: pergunta um por vez
npm run placeholders:list               # lista o que falta
npm run placeholders -- --only evento-1 # só um grupo
```

No modo interativo, para cada item:

| Você digita | O que acontece |
|---|---|
| o texto | troca o placeholder |
| Enter | pula (continua pendente; você volta depois) |
| `ok` | aceita o texto que já estava escrito (só para texto já escrito à mão) |
| `sair` | encerra (o que já foi aplicado fica salvo) |

**Formatos reconhecidos no texto:**

| Você digita | Resultado |
|---|---|
| `**palavra**` | **negrito** |
| `25/03/2026` | data completa (marcada corretamente para buscadores e usada para ordenar) |
| `03/2019` | mês e ano (aparece como "março de 2019") |
| `2019` | só o ano |
| `25/03/2026 a 27/03/2026` | período (ordena pela primeira data) |
| `https://forms.gle/abc` | link que abre em nova aba |
| `Inscreva-se aqui \| https://forms.gle/abc` | link com texto (use o `|` para separar) |
| `ieeecsufba@gmail.com` | link de e-mail |

**Fotos:** quando pedir "Arquivo da foto", arraste o arquivo para dentro do terminal (ou digite o caminho). Depois escreva a
**descrição da foto** (obrigatória; é o texto lido por leitores de tela, ex.: "Estudantes assistindo palestra no auditório").
O script reduz a foto, converte para WebP e a coloca no lugar.

**Preencher com calma, em arquivo (recomendado):**

O projeto já traz o arquivo `content/conteudo.json` com todos os campos pendentes. Cada item é assim:

```json
"evento-1-nome": {
  "onde": "Evento 1 › nome",
  "valor": "",
  "dica": "[Nome do evento]"
}
```

1. Escreva o conteúdo no campo **`"valor"`** (entre aspas). Deixe `""` nos itens que ainda não tem.
2. Rode primeiro a **simulação**, que só mostra o que seria feito e aponta erros, sem alterar nada:
   ```bash
   npm run placeholders -- --apply content/conteudo.json --simular
   ```
3. Se estiver certo, aplique de verdade:
   ```bash
   npm run placeholders -- --apply content/conteudo.json
   ```
4. Pode repetir quantas vezes quiser. Itens já aplicados são ignorados nas próximas rodadas, então basta ir preenchendo mais campos.

Regras do JSON (é o que mais causa erro):
- Use **aspas duplas** `"` e **não deixe vírgula** depois do último item de um bloco.
- Aspas dentro do texto precisam de barra: `"Ele disse \"olá\""`. Quebra de linha não funciona: escreva tudo em uma linha.
- **Caminhos do Windows:** use barra normal: `"C:/fotos/palestra.jpg"` (ou barra dupla: `"C:\\fotos\\palestra.jpg"`). Com barra simples (`C:\fotos`) o JSON se corrompe, e o script avisa.
- **Fotos:** `"valor"` é o caminho do arquivo e `"alt"` é a descrição da foto (obrigatória).
- **Aceitar um texto que já está no HTML** (ex.: missão e visão, se você já escreveu direto lá): coloque `"valor": "@manter"`.
- Os formatos da tabela acima (`**negrito**`, datas, links com `|`) funcionam no `"valor"` também.
- Se o JSON tiver um erro de sintaxe, o script diz a linha e a coluna.

**Rede de segurança:** antes de qualquer alteração o script faz **backup dos HTML** em `content/backups/` (os 15 últimos ficam guardados).
Para voltar ao estado anterior:
```bash
npm run placeholders -- --desfazer          # restaura o último backup
```

**Uma chave só, direto:**

```bash
npm run placeholders -- --set missao "Texto da missão do capítulo"
npm run placeholders -- --set evento-1-foto "C:\fotos\palestra.jpg" --alt "Palestra no auditório"
```

### Chaves existentes

| Chave | O que é | Onde aparece |
|---|---|---|
| `missao`, `visao` | textos de missão e visão | Início |
| `identificacao-capitulo`, `-ramo`, `-secao` | complemento de cada linha (fundação, nº vTools, links) | Início, "Nossa história" |
| `calendario-intro` | frase de apresentação do carrossel de eventos | Início |
| `calendario-pagina-intro` | frase de apresentação da página Calendário | página Calendário |
| `marco-N-data`, `-titulo`, `-descricao`, `-foto` | marco N da história do capítulo (N de 1 a 5) | página Calendário |
| `membresia-intro` | frase de apresentação | Início, "Venha fazer parte do IEEE!" |
| `beneficio-ieee-1..3`, `beneficio-cs-1..3` | benefícios do IEEE e da Computer Society | Início |
| `link-filiacao-cs` | link de filiação da Computer Society | Início |
| `advisor-nome`, `advisor-foto` | Advisor | Início, Diretoria |

Observações:
- Depois de preenchido, o item **some da lista**: o script não pergunta de novo. Para corrigir um texto já aplicado, edite
  direto no HTML (procure o texto com `Ctrl+Shift+F` no VS Code).
- Os eventos já foram preenchidos direto no HTML. Para adicionar mais eventos ou marcos, veja a seção 4.
- Se o texto tiver aspas ou `&`, pode digitar normalmente: o script cuida da formatação.

---

### Como recomeçar do zero (se preencheu errado)

- **Pelo Git** (se os arquivos estavam salvos em um commit antes do erro): `git checkout -- index.html calendar/index.html events/index.html` devolve os HTML ao último commit.
- **Pelo backup do script:** `npm run placeholders -- --desfazer` restaura os HTML do último backup. Para um backup específico, rode
  `npm run placeholders -- --desfazer 2026-12-05T17-25-35` (os nomes das pastas estão em `content/backups/`).
- **Substituindo os arquivos** pela versão original do projeto (o zip que contém os placeholders intactos).
- Fotos já convertidas ficam em `img/eventos/` e `img/diretoria/advisor.webp`. Não atrapalham, mas pode apagá-las se quiser.
- Depois de resetar, `npm run placeholders:list` mostra a lista completa de pendentes de novo.

---

## 3. Trocar dados que já existem (não são placeholders)

Estes você edita direto no arquivo. Use `Ctrl+Shift+F` (buscar em todos os arquivos) para achar o texto.

### 3.1 Números do banner (membros, voluntários, prêmios, projetos)
Arquivo: `index.html`. Procure por `stats-count`. **Troque o número em dois lugares**: no atributo `num="18"` (valor final da animação)
e no texto `+18` (o que aparece sem JavaScript). Exemplo: `num="22"` e `>+22<`. O texto abaixo de cada número ("membros ativos" etc.) fica logo em seguida.
> Use números que você consegue comprovar: o regulamento (item 8.1) responsabiliza o candidato pela veracidade.

### 3.2 Diretoria
Arquivo: `index.html`, seção "Conheça a nossa diretoria!" (procure `director-card`).

**Trocar a foto de uma pessoa**
```bash
npm run img -- "C:\fotos\maria.jpg" diretoria/maria --quadrada 480
```
O comando gera `img/diretoria/maria.webp` (quadrada, leve) e mostra a tag `<img>` pronta. Cole no lugar da antiga (e escreva o nome em `alt`).

**Adicionar ou remover alguém:** copie ou apague um bloco inteiro como este:
```html
<div class="director-card">
    <div class="director-img-wrapper">
        <img src="img/diretoria/maria.webp" alt="Maria Souza" width="480" height="480" loading="lazy" decoding="async">
    </div>
    <div class="director-name">Maria<br>Souza</div>
    <div class="director-role">Vice-chair</div>
</div>
```
O `<br>` quebra o nome em duas linhas. A ordem dos blocos é a ordem na tela (o Advisor fica à esquerda do Chair).

### 3.3 Textos do site (Quem somos, Nossa história, slogan, benefícios)
Edite direto no `index.html`. Para destacar uma palavra, use `<strong>palavra</strong>`.

### 3.4 Foto do banner e foto de "Nossa história"
Gere a nova foto **com o mesmo nome** do arquivo antigo, para não precisar mexer no HTML:
```bash
npm run img -- "C:\fotos\equipe.jpg" equipe-cs        # banner: sobrescreve img/equipe-cs.webp
npm run img -- "C:\fotos\historia.jpg" sbrm-2024      # "Nossa história": sobrescreve img/sbrm-2024.webp
```
Se as proporções mudarem, atualize `width` e `height` da tag `<img>` com os números que o comando imprime.
Se o nome da imagem mudar, atualize também o `alt` (descrição da foto).

### 3.5 Eventos e Ações (página `events/`)
Cada evento é um cartão `<article>` em `events/index.html`: foto, data, título, horário, local, formato e uma descrição curta (1 a 2 frases).
Para adicionar um evento, siga a seção 4.1. Os cartões antigos (sem data) continuam funcionando; ao colocar uma data neles, entram na ordem cronológica.

### 3.6 Projetos (página `projects/`)
Edite os títulos (`<h3>`) e os parágrafos de cada grupo diretamente em `projects/index.html`.

### 3.7 Estatuto
- **PDF:** substitua `pdf/statute.pdf` mantendo o mesmo nome.
- **Texto do estatuto (resumo na página):** `statute/index.html`. Atualize também a data "atualizado em" que aparece ali.

### 3.8 Redes sociais, e-mail e links do rodapé
O rodapé existe **em cada página** (6 arquivos). Para trocar um link em todas de uma vez: `Ctrl+Shift+H` (buscar e substituir em todos os arquivos).
- Instagram: `https://www.instagram.com/ieeecsufba/`
- LinkedIn: `https://www.linkedin.com/company/ieeecsufba/`
- E-mail: `ieeecsufba@gmail.com` (aparece duas vezes por página: no texto e no `mailto:`)
- Para **adicionar** uma rede (ex.: YouTube), copie uma linha `<li><a ... target="_blank" rel="noopener">...</a></li>` da lista "Redes Sociais & Links" em cada página.
  Mantenha o trecho `<span class="ext-icon" ...>` e `<span class="sr-only"> (abre em nova aba)</span>` dentro do link.

### 3.9 Cores e tema
- Paleta do tema escuro: variáveis no topo de `css/theme.css` (`--bg`, `--surface`, `--accent`...).
- Cor laranja da marca: `--organge-cs` no início de `css/style.css`.

### 3.10 Endereço do site (URL)
Se o endereço for diferente de `https://ieeecsufba.github.io/`, troque-o em: `sitemap.xml`, `robots.txt` e nas tags `canonical`, `og:url` e `og:image`
de cada página (busca e substituição em todos os arquivos resolve).

---

## 4. Eventos e Calendário de marcos

O site tem duas páginas de linha do tempo/lista:
- **Eventos** (`events/`): os eventos do capítulo, em cartões com foto, data, horário, local, formato e descrição curta. O carrossel "Eventos em destaque" da página inicial leva para ela.
- **Calendário** (`calendar/`): uma **timeline com os marcos importantes da história do capítulo** (fundação, prêmios, participações...), agrupados por ano.

Nos dois casos, a **ordem por data** e os **títulos de ano** são automáticos (veja 4.3).

### 4.1 Adicionar um evento

**1) `events/index.html`** — copie um `<article id="evento-N" class="event-item ...">...</article>` inteiro, mude o `id` para o próximo número (`evento-5`) e preencha:
```html
<article id="evento-5" class="event-item bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col">
    <div class="w-full h-48 overflow-hidden bg-gray-100">
        <img src="../img/eventos/workshop-ia.webp" alt="Descrição da foto" class="w-full h-full object-cover object-center" width="1600" height="1067" loading="lazy" decoding="async">
    </div>
    <div class="p-5 flex-1 flex flex-col gap-2">
        <p class="event-date"><time datetime="2026-04-10">10/04/2026</time></p>
        <h2 class="text-base font-bold text-gray-900 leading-snug">Workshop de IA</h2>
        <dl class="calendar-details event-details">
            <dt>Horário</dt><dd>14:00 às 17:00</dd>
            <dt>Local</dt><dd>Auditório do ICI</dd>
            <dt>Formato</dt><dd>Presencial</dd>
        </dl>
        <p class="text-sm text-gray-600 leading-relaxed">Resumo do evento em uma ou duas frases.</p>
    </div>
</article>
```
- A **data** precisa estar dentro de `<time datetime="AAAA-MM-DD">` (é ela que ordena os cartões).
- A **foto**: `npm run img -- "C:\fotos\ia.jpg" eventos/workshop-ia` (gera o WebP e a tag pronta). HEIC não funciona: converta para JPG antes.
- Mantenha a descrição **curta** (1 a 2 frases); detalhes longos deixam o cartão muito alto.
- Não há mais "status" nem link de inscrição nos eventos.

**2) (opcional) `index.html`** — para que o evento apareça no carrossel "Eventos em destaque", copie um `<li class="carousel-slide">...</li>`:
```html
<li class="carousel-slide">
    <article class="slide-card" aria-label="Evento 5 de 5">
        <div class="slide-media">
            <img src="img/eventos/workshop-ia.webp" alt="Descrição da foto" width="1600" height="1067" loading="lazy" decoding="async">
        </div>
        <div class="slide-content">
            <h3 class="slide-title">Workshop de IA</h3>
            <p class="slide-meta">Auditório do ICI</p>
            <a class="slide-link" href="events/#evento-5">Saiba mais<span class="sr-only"> sobre este evento</span> &rarr;</a>
        </div>
    </article>
</li>
```
O número em `events/#evento-5` precisa ser o mesmo `id` do cartão. Atualize o `aria-label="Evento X de Y"` de todos os slides quando o total mudar (ou rode `npm run calendar -- --carrossel`, que corrige isso).
Para o carrossel, escolha só os eventos mais importantes (3 a 6).

### 4.2 Calendário: marcos da história do capítulo

Cada marco é um bloco `<li id="marco-N" class="timeline-item">` em `calendar/index.html`, com data, título, descrição e foto.

- **Preencher** os 5 marcos modelo: pelo JSON/script (chaves `marco-N-data`, `-titulo`, `-descricao`, `-foto`; veja a seção 2).
- **Remover** um marco que você não vai usar: apague o bloco `<li id="marco-N"...>...</li>` inteiro (e rode `npm run calendar`).
- **Adicionar** mais marcos: copie um bloco, troque o `id` (`marco-6`) e preencha os campos direto no HTML (sem placeholders).
- **Formatos de data aceitos**: `AAAA` (só o ano), `MM/AAAA` ou `DD/MM/AAAA`. No HTML: `<time datetime="2019">2019</time>`, `<time datetime="2019-03">março de 2019</time>` ou `<time datetime="2019-03-15">15/03/2019</time>`.

### 4.3 Ordem por data (automático)

```bash
npm run calendar               # ordena Eventos e Calendário por data; cria os títulos de ano dos marcos
npm run calendar -- --carrossel # também reordena o carrossel da página inicial na mesma ordem
npm run calendar -- --simular   # só mostra a ordem, sem alterar nada
```

- Itens **com data** ficam do mais antigo para o mais novo. Itens **sem data** ficam no final (na página Calendário, sob "Data a definir").
- Na página Calendário os títulos de ano (2017, 2019...) são criados a partir das datas; você nunca cria nem edita.
- Os ids (`evento-1`, `marco-2`...) **não mudam**, então os links "Saiba mais" continuam certos.
- O script de placeholders já roda isso sozinho depois de cada alteração.
- O carrossel **não** é reordenado por padrão (você pode querer destacar eventos em outra ordem).

---

## 5. Checklist antes de enviar a inscrição

```bash
npm run placeholders:check    # deve dizer "OK: nenhum placeholder pendente"
npm run calendar              # confirma a ordem por data
npm run stamp                 # data de hoje no rodapé
```
- Abra todas as páginas no celular e no computador; clique em todos os links externos.
- Teste os dois temas (botão de sol/lua) e o menu de acessibilidade.
- Rode o Lighthouse (Chrome, `F12`, aba Lighthouse, aba anônima) na página inicial.
- Confira que **Chair e Advisor** estão registrados no vTools e que o site mostra os mesmos nomes.
- A inscrição **não aceita reenvio**: envie só com tudo pronto. Prazo: 09/12/2026, 23:59 (GMT-5), que equivale a 01:59 de 10/12 em Salvador.

---

## 6. Se algo der errado

| Problema | O que fazer |
|---|---|
| Errei ao preencher com o script | `npm run placeholders -- --desfazer` restaura o último backup; veja "Como recomeçar do zero" na seção 2. Para um erro pequeno, edite o texto direto no HTML (`Ctrl+Shift+F`). |
| O script não acha uma chave | Ela já foi preenchida (ou o nome está errado). `npm run placeholders:list` mostra as pendentes. |
| Uma classe nova do Tailwind não tem efeito | Rode `npm run build:css`. |
| A foto aparece esticada ou cortada | Confira `width` e `height` da tag `<img>` (use os valores que `npm run img` imprime). |
| Mudei e o site publicado não mudou | Aguarde 1 a 2 minutos, use `Ctrl+F5`, e confira na aba "Actions" do GitHub se a publicação terminou. |
| Quero ver o que mudou antes de publicar | `git diff` (ou o painel de controle de código-fonte do VS Code). |
