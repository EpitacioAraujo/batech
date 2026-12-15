# Belas Artes Tech — landing page

Página estática: abra o `index.html` no Chrome. Não precisa instalar nada.

## Arquivos

- `index.html` — estrutura da página (hero, serviços, processo, portfólio, contato, rodapé)
- `css/style.css` — estilos e as nove paletas
- `js/main.js` — grade do hero, lista dos serviços e a animação do processo (GSAP)
- `js/projetos.js` — seção "Ideias que saíram do papel": **depoimentos editáveis no topo** do arquivo
- `vendor/` — cópia local da GSAP 3.13, usada só se o CDN não carregar

## Opções no endereço

| Acrescente ao endereço | O que faz |
|---|---|
| `?debug` | A cena do processo para de seguir a rolagem e aparece a barra do **GSDevTools** embaixo (régua, tocar/pausar, quadro a quadro, câmera lenta, repetição) |
| `?paleta=lima` | Troca a paleta: `areia` (padrão), `lima`, `terracota`, `oceano`, `ameixa`, `papel`, `neve`, `menta`, `galeria` |
| `?animar` | Liga as animações mesmo quando o sistema pede menos movimento |
| `?leve` | Simula um aparelho modesto: o fundo do hero roda em resolução e taxa de quadros menores (é ativado sozinho em aparelhos com até 4 núcleos e até 4 GB de memória) |
| `?debug&paleta=oceano` | Várias opções juntas, separadas por `&` |

## Linha do tempo do processo

A animação do processo é uma única linha do tempo da GSAP, de 0 a 3,3, percorrida pela rolagem da seção:

- `0,00 – 0,20` cena 1 (pausa curta)
- `0,20 – 1,00` transição 1 → 2
- `1,00 – 1,15` cena 2 (pausa curta)
- `1,15 – 1,95` transição 2 → 3
- `1,95 – 2,10` cena 3 (pausa curta)
- `2,10 – 2,90` transição 3 → 4
- `2,90 – 3,30` cena 4

Os tempos ficam no topo da função `processScene()` em `js/main.js`:
`W` (duração de cada transição na rolagem), `REST` (pausa entre cenas), `FIRST` e `LAST`
(pausas no começo e no fim) e `LK` (duração, no roteiro, da última peça de cada transição;
serve para a transformação preencher a sua faixa inteira). Os marcadores `cena 1` … `cena 4`
ficam no meio de cada pausa.

Licença da GSAP: gratuita, inclusive para uso comercial (https://gsap.com/standard-license).
Ilustrações da seção de serviços: unDraw (https://undraw.co/license).

## Desempenho

- O fundo de quadradinhos do hero é desenhado num único `<canvas>` (30 quadros por segundo; 20 no modo leve), e para quando sai da tela ou a aba fica em segundo plano.
- Blocos com animação em loop (palavra do hero, letreiro, ilustrações dos serviços, cena do processo) ganham a classe `fora` quando saem da tela, e o CSS congela as animações dentro deles.
- Medição com processador 6× mais lento (celular 390 px): parado no rodapé, o processador ocupado caiu de 2,8 s para 0,27 s a cada 3 s; rolando o processo, de 8,4 s para 6,4 s a cada 4 s, com 60 quadros por segundo.
