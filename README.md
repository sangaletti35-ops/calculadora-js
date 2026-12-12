# 🧮 Calculadora Code Start

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
[![testes](https://github.com/sangaletti35-ops/calculadora-js/actions/workflows/testes.yml/badge.svg)](https://github.com/sangaletti35-ops/calculadora-js/actions/workflows/testes.yml)

[![Ver online](https://img.shields.io/badge/ver_online-calculadora--sangaletti.vercel.app-black?style=flat&logo=vercel)](https://calculadora-sangaletti.vercel.app)

### 🔗 [Abrir a calculadora](https://calculadora-sangaletti.vercel.app)

Uma calculadora simples e funcional, construída com **HTML, CSS e JavaScript puro (vanilla)**, com visual inspirado no tema escuro do iOS. Este foi meu primeiro projeto de calculadora, desenvolvido como exercício prático de lógica de programação e manipulação do DOM.

## 📸 Demonstração

<p align="center">
  <img src="docs/conta.png" width="260" alt="Visor mostrando 12 + 3,5 × −2 = e o resultado 5">
  <img src="docs/porcentagem.png" width="260" alt="Visor mostrando 200 + 10% = e o resultado 220">
  <img src="docs/erro.png" width="260" alt="Visor mostrando 7 ÷ 0 = e a mensagem Não é possível dividir por zero">
</p>

<p align="center"><sub>Precedência (× antes de +) · porcentagem como no celular · aviso de divisão por zero</sub></p>

## ⚙️ Funcionalidades

- Operações básicas: adição, subtração, multiplicação e divisão, com **× e ÷ antes de + e −**
- Números decimais com vírgula e números negativos (− no começo da conta ou depois de × e ÷)
- **Porcentagem** como nas calculadoras de celular: `200 + 10% = 220`, `200 × 10% = 20`, `50% = 0,5`
- Botões `C` (limpar tudo) e `⌫` (apagar o último caractere)
- **Teclado:** números, `+` `-` `*` (ou `x`) `/` `%`, vírgula ou ponto, `Enter` ou `=`, `Backspace` e `Esc`
- Visor em duas linhas: a conta em cima e o resultado embaixo
- Digitação protegida: operador repetido é trocado pelo último, segunda vírgula e zeros à esquerda são ignorados
- Mensagens claras: "Não é possível dividir por zero" e "Número grande demais"
- Layout em grade, com botões circulares e tema escuro, que cabe em telas de celular

## 🛠️ Tecnologias utilizadas

- HTML5
- CSS3 (Flexbox e Grid)
- JavaScript (Vanilla, sem frameworks ou bibliotecas)
- Node.js — só para rodar os testes, com o test runner que já vem nele
- GitHub Actions — os testes rodam a cada push

## 📁 Estrutura do projeto

```
├── index.html               ← a página
├── styles.css               ← o visual
├── calculadora.js           ← as regras: teclas, cálculo e formatação
├── script.js                ← liga os botões e o teclado às regras
├── test/calculadora.test.js ← testes automatizados
└── package.json             ← só define o comando npm test
```

## 🧠 Como funciona

- Cada tecla, clicada ou digitada, chama **`Calculadora.pressionar(estado, tecla)`**, que devolve o próximo estado. É ali que ficam as regras de digitação: sem zero à esquerda, uma vírgula por número, operador repetido trocado pelo último...
- A conta fica guardada como texto, por exemplo `12+3.5*-2`.
- No `=`, **`Calculadora.avaliar(conta)`** lê a conta com um analisador próprio (*recursive descent*): separa números e operadores, calcula `×` e `÷` antes de `+` e `−` e trata a porcentagem. Ele só entende números e operações, por isso o `eval()` pôde sair.
- **`Calculadora.textoDaTela(estado)`** decide o que aparece no visor: vírgula decimal, `×`, `÷`, `−` e até 12 algarismos. O resultado é guardado com mais precisão do que aparece, então `1 ÷ 3 × 3` dá `1`.
- O `script.js` só repassa os cliques e as teclas e escreve no visor. Como as regras não dependem da página, elas são testadas no Node.

## 🚀 Como executar

1. Clone este repositório:
   ```bash
   git clone https://github.com/sangaletti35-ops/calculadora-js.git
   ```
2. Abra o arquivo `index.html` diretamente no navegador, ou use a extensão **Live Server** do VS Code para uma melhor experiência de desenvolvimento.

## 🧪 Testes

Com o [Node.js](https://nodejs.org/) 22 ou mais novo, na pasta do projeto:

```bash
npm test
```

São 52 testes, sem nenhuma dependência para instalar: contas e precedência, porcentagem, regras de digitação, continuar a partir do resultado, limites e se cada botão da página aponta para uma tecla que as regras conhecem.

### 🐞 Bugs corrigidos

| Antes (com `eval()`) | Agora |
|---|---|
| `010 + 1` dava **9**: o `010` era lido como número octal | Sem zero à esquerda, e `010 + 1` dá 11 |
| `8 // 2` dava **8**: o `//` virava comentário de JavaScript | A segunda `/` substitui a primeira: `8 ÷ 2 = 4` |
| `7 / 0` mostrava **Infinity** e `0 / 0` mostrava **NaN** | "Não é possível dividir por zero" |
| `1 / 8` mostrava **0.13** e `0.1 + 0.2` mostrava **0.30** (sempre 2 casas) | `0,125` e `0,3` |
| `5 ++ 2` e `1.2.3` davam **erro** | Vale o último operador; a segunda vírgula é ignorada |
| Depois de `1 + 1 = 2`, digitar `5` mostrava **25** | O número começa uma conta nova |
| `%` calculava o resto da divisão | Porcentagem de verdade |
| Botões ovais e números longos vazando do visor | Botões redondos e quebra de linha no visor |

## 🔧 Melhorias

As melhorias planejadas na primeira versão foram feitas:

- [x] Substituir o `eval()` por um parser de expressões mais seguro
- [x] Implementar o cálculo real de porcentagem
- [x] Adicionar suporte ao teclado numérico
- [x] Impedir a digitação de operadores consecutivos (ex: `5++2`)

Próximas ideias:

- [ ] Histórico das últimas contas
- [ ] Botão `±` para trocar o sinal do número
- [ ] Repetir a última operação ao apertar `=` de novo, como no celular

## 👨‍💻 Autor

Desenvolvido por **Maurício** — [GitHub](https://github.com/sangaletti35-ops)
