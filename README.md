# Royal — automações e quiz

As duas versões são publicadas no projeto Firebase `royaldev-d41c4`.

| Versão | Endereço | Fonte |
| --- | --- | --- |
| Automações original | https://royalx.web.app/ | `versions/automacoes/public/index.html` |
| Quiz | https://royaldev-d41c4.web.app/ | `public/index.html` |
| Automações após o quiz | https://royaldev-d41c4.web.app/automacoes | `public/automacoes/index.html` |

## Editar as parcerias

A seção está entre `<!-- Parcerias:` e seu `</section>`, identificada por
`id="parcerias"`, nas três páginas da tabela. Cada `li.partner-card` contém
nome, atividade e imagem de uma parceria. A lista tem apenas quatro itens:
as cópias para o movimento contínuo são criadas automaticamente no navegador.

- `public/partners-carousel.css`: apresentação, tempo do movimento (44s) e grade estática.
- `public/partners-carousel.js`: pausa manual, hover, foco, movimento reduzido e pausa fora da tela.
- `public/imagens/parceiros/`: logos reais, preservados em suas proporções.

A versão original possui cópias desses arquivos em `versions/automacoes/public`.
O build sincroniza os estilos, scripts e os blocos de fluxo, implantação e FAQ
entre as duas LPs. Edite esses blocos em `public/automacoes/index.html` e rode:

```powershell
npm.cmd run build
Copy-Item public/imagens/parceiros/* versions/automacoes/public/imagens/parceiros/ -Force
```

O carrossel inicia automaticamente e segue em loop. Há botão de pausa; o
movimento também para ao passar o mouse, receber foco ou sair da tela. Com
movimento reduzido ou JavaScript desativado, as quatro parcerias ficam visíveis
em uma grade estática.

## Conferir e publicar

```powershell
npm run check
firebase deploy --only hosting --project royaldev-d41c4
```

`firebase.json` aponta explicitamente para os dois sites. Um deploy publica
ambas as versões. `public/js/quiz-*` mantém a lógica de perguntas e recomendações;
`public/js/service-page.mjs` mantém os CTAs das páginas de serviço.

A fonte da LP original foi recuperada integralmente da publicação ativa em
30/11/2026, preservando a página, as imagens, o CSS, o JavaScript e o 404
anteriores. Endpoints `/__/firebase/*` são fornecidos pelo próprio Firebase.

O parallax da abertura movimenta o conteúdo real (títulos, CTAs e fluxo), no
quiz, nas três LPs e na versão independente. A seção e seu fundo não se movem.
O deslocamento fica limitado à folga medida até o próximo bloco, sem recortar
cards nem sobrepor seções. No celular a intensidade diminui, mas o efeito
continua ativo. Movimento reduzido e foco de teclado deixam o conteúdo
estável. ResizeObserver recalcula os limites ao mudar a tela, o texto ou as
fontes. `hero-effects.css` e `automation-effects.mjs` compartilham esse
comportamento. Os ícones
originais `coroa.png` e `codigo.svg` aparecem nos cards dos dois modelos, com glow.
Os contadores permanecem estáticos. A página usa links nativos para WhatsApp,
sem depender de JavaScript para o contato,
e os eventos de contato não registram checkout nem valores de venda fictícios.

## Ritmo vertical

`public/layout-spacing.css` centraliza o respiro das cinco páginas com a escala
4/8 já existente. Hero e seções usam 96px no desktop, 80px em telas intermediárias
e 64px no celular; cards, cabeçalhos, FAQ, CTA final e rodapé têm níveis próprios.
O quiz colapsado permanece compacto. O paralaxe continua ativo, mas preserva uma
folga mínima de 64/56/48px até o bloco seguinte, em vez de consumir esse espaço.
Os valores acompanham a ampliação da fonte. A sugestão de roxo primário e novas
fontes da ui-ux-pro-max foi descartada: cores, fonte e identidade Royal não mudam.

## Desenvolvimento e validação

```powershell
npm.cmd install
npm.cmd run dev
```

Quiz e serviços: `http://127.0.0.1:4173` (LP em `/automacoes`). Em outro terminal,
`npm.cmd run dev:automacoes` abre a versão independente em `http://127.0.0.1:4174`.
Os dois comandos usam Node, sem dependência de Python para servir o site.

```powershell
npm.cmd run check
npm.cmd run test:e2e
npm.cmd run audit:lp
```

Os testes de navegador usam o Google Chrome instalado. `audit:lp` requer os dois
servidores locais em execução e mede cada LP três vezes com Lighthouse mobile.
Relatórios e capturas locais ficam em `.qa-artifacts/` e `test-results/`, ignorados
pelo Git. As visitas e os cliques dos testes E2E não são enviados ao Pixel real.

## Melhorias de conversão e identidade

Skills instaladas no Codex: `cro` (nome atual de `page-cro`), `copywriting`,
`web-quality-audit` e `accessibility-audit`, com as dependências de metodologia,
scan, inspeção e medição de performance. Ficam disponíveis nos próximos turnos.

O diagnóstico de copy preservou a pergunta original e a voz comercial da Royal.
As duas LPs agora explicam o primeiro contato, mostram um fluxo de atendimento,
apresentam as etapas de implantação e respondem dúvidas sobre ferramentas,
intervenção humana, prazo, investimento e suporte. As provas e os parceiros
existentes foram preservados. O WhatsApp é a conversão principal.

O carrossel usa o título curto "Nossos parceiros", sem subtítulo nem controle
visível permanente. O controle nativo de pausa aparece apenas ao receber foco
pelo teclado; a pausa ao passar o mouse e a preferência de movimento reduzido
também são preservadas.

`automation.css` reutiliza as cores, a fonte e os raios da Royal. As sugestões
de Orbitron/JetBrains Mono, cores alternativas, React Native e animações contínuas
das skills foram descartadas por divergirem da identidade e da stack existentes.
O início do gradiente de títulos/números foi clareado com o próprio verde da
marca para manter contraste no fundo escuro. A LP independente mantém seu layout.

As alterações comerciais são hipóteses de melhoria: aumento de conversão depende
de medir visitas e contatos reais depois da publicação. Os testes automáticos
não certificam conformidade WCAG; permanecem as verificações com usuários de
NVDA/Chrome e VoiceOver/Safari, especialmente leitura do carrossel, FAQ e quiz.

Pendências do proprietário: confirmar `5511914910400`; configurar
`ROYAL_LEAD_ENDPOINT` se quiser a captura opcional; confirmar o dado de entregas
aprovadas. A versão independente recuperada já exibia **98%** e foi preservada;
o antigo TODO de **8%** continua no quiz e não foi convertido em outro número.
