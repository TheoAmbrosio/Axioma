# Estatística

Duas aulas seguidas de 2 horas sobre a Lei dos Grandes Números (LGN) e o
Teorema Central do Limite (TCL). Pré-requisito: o material de
[probabilidade](../Aulas%20de%20probabilidade/), até esperança e variância.

## Materiais

- [Slides interativos — Delta](slides_lgn_tcl.dlt) · [abrir no navegador](slides_lgn_tcl.html):
  para projetar no computador. Só tem os gráficos interativos de cada bloco.
- [Roteiro do professor — Delta](roteiro_lgn_tcl.dlt) · [abrir no navegador](roteiro_lgn_tcl.html):
  para o iPad. Revela os passos um a um e avisa quando avançar os slides.
- [Lista de exercícios — Delta](lista%20de%20exercicios/lista_exercicios_lgn_tcl.dlt) ·
  [abrir no navegador](lista%20de%20exercicios/lista_exercicios_lgn_tcl.html) ·
  [PDF](lista%20de%20exercicios/lista_exercicios_lgn_tcl.pdf): 13 questões; as
  questões 8 e 13 são opcionais.

Os gráficos interativos ficam no pacote local `packs/tcl/`, e a rolagem
automática do roteiro em `packs/rolar/`. Os HTML funcionam offline.

## Conteúdo

- Aula 1: revisão de variância de somas, desigualdades de Markov e Chebyshev,
  LGN fraca e distribuição normal.
- Aula 2: enunciado do TCL, ideia da prova pela função geradora de momentos e
  aplicações (overbooking, margem de erro de pesquisas, quando o TCL falha).

## Compilar

A partir desta pasta:

```powershell
delta.cmd build slides_lgn_tcl.dlt -o slides_lgn_tcl.html
delta.cmd build roteiro_lgn_tcl.dlt -o roteiro_lgn_tcl.html
delta.cmd build 'lista de exercicios/lista_exercicios_lgn_tcl.dlt' -o 'lista de exercicios/lista_exercicios_lgn_tcl.html'
```
