// Regras da calculadora, sem nenhuma dependência da página: assim elas
// podem ser testadas no Node (veja test/calculadora.test.js).
//
// A conta é guardada como texto ("12+3.5*-2") e calculada por um analisador
// próprio, no lugar do eval(): ele só entende números e as operações da
// calculadora, respeita a precedência (× e ÷ antes de + e −) e nunca executa
// código.
const Calculadora = (() => {
  "use strict";

  // Quantos algarismos cada número digitado pode ter.
  const MAXIMO_DE_DIGITOS = 12;
  // A partir daqui o resultado vira "Número grande demais".
  const LIMITE = 1e15;

  class ErroDeCalculo extends Error {
    constructor(mensagem) {
      super(mensagem);
      this.name = "ErroDeCalculo";
    }
  }

  // ---------------------------------------------------------------------
  // Leitura e cálculo da conta
  // ---------------------------------------------------------------------

  // "12+3.5%" -> números, operadores (+ - * /) e o sinal de porcentagem
  function separarTokens(expressao) {
    const padrao = /\d+(?:\.\d*)?|[+\-*/%]/y;
    const tokens = [];
    while (padrao.lastIndex < expressao.length) {
      const inicio = padrao.lastIndex;
      const achado = padrao.exec(expressao);
      if (achado === null) {
        throw new ErroDeCalculo(`Caractere inválido: "${expressao[inicio]}"`);
      }
      const texto = achado[0];
      const tipo = /\d/.test(texto[0]) ? "numero" : texto === "%" ? "porcentagem" : "operador";
      tokens.push({ tipo, texto });
    }
    return tokens;
  }

  // Calcula a conta respeitando a precedência:
  //   expressão := termo (("+" | "-") termo)*
  //   termo     := fator (("*" | "/") fator)*
  //   fator     := "-" fator | número ["%"]
  function avaliar(expressao) {
    const tokens = separarTokens(expressao);
    let posicao = 0;
    const proximo = () => tokens[posicao];
    const ehOperador = (token, ...simbolos) =>
      token !== undefined && token.tipo === "operador" && simbolos.includes(token.texto);

    function lerFator() {
      if (ehOperador(proximo(), "-")) {
        posicao++;
        const fator = lerFator();
        return {
          valor: -fator.valor,
          porcentagem: fator.porcentagem === null ? null : -fator.porcentagem,
        };
      }
      const token = proximo();
      if (token === undefined || token.tipo !== "numero") {
        throw new ErroDeCalculo("Conta incompleta");
      }
      posicao++;
      // Number("010") é 10: o eval() lia 010 como octal e dava 8
      const numero = Number(token.texto);
      if (proximo() !== undefined && proximo().tipo === "porcentagem") {
        posicao++;
        return { valor: numero / 100, porcentagem: numero };
      }
      return { valor: numero, porcentagem: null };
    }

    function lerTermo() {
      const primeiro = lerFator();
      let valor = primeiro.valor;
      let sozinho = true;
      while (ehOperador(proximo(), "*", "/")) {
        const operador = tokens[posicao++].texto;
        const outro = lerFator().valor;
        if (operador === "/" && outro === 0) {
          throw new ErroDeCalculo("Não é possível dividir por zero");
        }
        valor = operador === "*" ? valor * outro : valor / outro;
        sozinho = false;
      }
      // a porcentagem só vale "da conta" quando o termo é só ela (200 + 10%)
      return { valor, porcentagem: sozinho ? primeiro.porcentagem : null };
    }

    function lerExpressao() {
      let valor = lerTermo().valor;
      while (ehOperador(proximo(), "+", "-")) {
        const operador = tokens[posicao++].texto;
        const termo = lerTermo();
        // como nas calculadoras de celular: 200 + 10% = 220 (soma 10% de 200)
        const parcela = termo.porcentagem === null ? termo.valor : (valor * termo.porcentagem) / 100;
        valor = operador === "+" ? valor + parcela : valor - parcela;
      }
      return valor;
    }

    const resultado = lerExpressao();
    if (posicao < tokens.length) {
      throw new ErroDeCalculo("Conta inválida");
    }
    if (!Number.isFinite(resultado) || Math.abs(resultado) >= LIMITE) {
      throw new ErroDeCalculo("Número grande demais");
    }
    return resultado;
  }

  // ---------------------------------------------------------------------
  // Números e contas em texto
  // ---------------------------------------------------------------------

  function digitosInteiros(numero) {
    return String(Math.trunc(Math.abs(numero))).length;
  }

  // Arredonda em algarismos significativos, sem notação científica
  // e sem nunca arredondar a parte inteira.
  function arredondar(numero, algarismos, idioma) {
    const texto = new Intl.NumberFormat(idioma, {
      maximumSignificantDigits: Math.max(algarismos, digitosInteiros(numero)),
      useGrouping: false,
    }).format(numero);
    return texto === "-0" ? "0" : texto;
  }

  // Como um resultado fica guardado para continuar a conta: com 15
  // algarismos, para que 1 ÷ 3 × 3 dê 1 (e não 0,999999999999).
  function paraConta(numero) {
    return arredondar(numero, 15, "en-US");
  }

  // Como um resultado aparece na tela: até 12 algarismos, com vírgula.
  // Também some o "lixo" do ponto flutuante: 0,1 + 0,2 mostra 0,3.
  function paraTela(numero) {
    return arredondar(numero, MAXIMO_DE_DIGITOS, "pt-BR").replace("-", "−");
  }

  const SIMBOLOS = { "+": "+", "-": "−", "*": "×", "/": "÷" };

  function algarismosSignificativos(texto) {
    return texto.replace(".", "").replace(/^0+/, "").length;
  }

  // "12+3.5*-2" -> "12 + 3,5 × −2"
  function formatarConta(expressao) {
    const tokens = separarTokens(expressao);
    return tokens
      .map((token, i) => {
        if (token.tipo === "numero") {
          // o número digitado aparece como foi digitado ("1,50"); só um
          // resultado guardado com mais algarismos é arredondado para a tela
          return algarismosSignificativos(token.texto) > MAXIMO_DE_DIGITOS
            ? paraTela(Number(token.texto))
            : token.texto.replace(".", ",");
        }
        if (token.tipo === "porcentagem") {
          return "%";
        }
        const anterior = tokens[i - 1];
        const sinalNegativo = token.texto === "-" && (anterior === undefined || anterior.tipo === "operador");
        return sinalNegativo ? "−" : ` ${SIMBOLOS[token.texto]} `;
      })
      .join("")
      .trim();
  }

  // ---------------------------------------------------------------------
  // Teclas: cada uma recebe o estado atual e devolve o próximo
  // ---------------------------------------------------------------------

  const ESTADO_INICIAL = Object.freeze({
    expressao: "", // o que está sendo digitado, ou o resultado
    conta: "", // a última conta calculada (linha de cima do visor)
    mostrandoResultado: false,
    erro: null,
  });

  function digitando(expressao) {
    return { ...ESTADO_INICIAL, expressao };
  }

  // o número que está sendo digitado no fim da conta ("12+3.5" -> "3.5")
  function numeroNoFim(expressao) {
    const achado = expressao.match(/\d+\.?\d*$/);
    return achado === null ? "" : achado[0];
  }

  function digito(estado, algarismo) {
    // depois de um resultado (ou de um erro), um número começa uma conta nova;
    // antes, o 5 digitado depois de "1 + 1 = 2" virava 25
    if (estado.mostrandoResultado || estado.erro !== null) {
      return digitando(algarismo);
    }
    const expressao = estado.expressao;
    if (expressao.endsWith("%")) {
      return estado;
    }
    const atual = numeroNoFim(expressao);
    if (atual === "0") {
      // sem zero à esquerda: "07" vira "7"
      return digitando(expressao.slice(0, -1) + algarismo);
    }
    if (atual.replace(".", "").length >= MAXIMO_DE_DIGITOS) {
      return estado;
    }
    return digitando(expressao + algarismo);
  }

  function virgula(estado) {
    if (estado.mostrandoResultado || estado.erro !== null) {
      return digitando("0.");
    }
    const expressao = estado.expressao;
    const atual = numeroNoFim(expressao);
    // um número só tem uma vírgula (antes, 1.2.3 dava erro)
    if (expressao.endsWith("%") || atual.includes(".")) {
      return estado;
    }
    return digitando(expressao + (atual === "" ? "0." : "."));
  }

  function operador(estado, simbolo) {
    if (estado.erro !== null) {
      return estado;
    }
    // continua do resultado, se houver; "5." vira "5"
    let expressao = estado.expressao.replace(/\.$/, "");
    if (expressao === "" || expressao === "-") {
      // começar com − cria um número negativo; os outros precisam de um número antes
      return simbolo === "-" ? digitando("-") : estado;
    }
    if (/[*/]-$/.test(expressao)) {
      // já há um sinal negativo depois de × ou ÷ (5 × −)
      if (simbolo === "-") {
        return estado;
      }
      expressao = expressao.slice(0, -2);
    } else if (/[+\-*/]$/.test(expressao)) {
      if (simbolo === "-" && /[*/]$/.test(expressao)) {
        return digitando(expressao + "-"); // 5 × −2
      }
      // operadores seguidos: vale o último (antes, 5 ++ 2 dava erro)
      expressao = expressao.slice(0, -1);
    }
    return digitando(expressao + simbolo);
  }

  function porcentagem(estado) {
    if (estado.erro !== null) {
      return estado;
    }
    const expressao = estado.expressao.replace(/\.$/, "");
    // precisa de um número logo antes, e não repete o %
    if (!/\d$/.test(expressao)) {
      return estado;
    }
    return digitando(expressao + "%");
  }

  function igual(estado) {
    if (estado.erro !== null || estado.mostrandoResultado) {
      return estado;
    }
    // operador sem número no fim é ignorado: "5 +" = 5
    const conta = estado.expressao.replace(/[+\-*/]+$/, "").replace(/\.$/, "");
    if (conta === "") {
      return estado;
    }
    try {
      const resultado = avaliar(conta);
      return { expressao: paraConta(resultado), conta, mostrandoResultado: true, erro: null };
    } catch (erro) {
      if (!(erro instanceof ErroDeCalculo)) {
        throw erro;
      }
      return { ...ESTADO_INICIAL, conta, erro: erro.message };
    }
  }

  function apagar(estado) {
    // depois de um resultado ou de um erro, apagar limpa tudo
    if (estado.mostrandoResultado || estado.erro !== null) {
      return ESTADO_INICIAL;
    }
    return digitando(estado.expressao.slice(0, -1));
  }

  // Teclas aceitas: "0" a "9", ".", "+", "-", "*", "/", "%", "=", "apagar" e "limpar".
  function pressionar(estado, tecla) {
    if (/^\d$/.test(tecla)) {
      return digito(estado, tecla);
    }
    switch (tecla) {
      case ".":
        return virgula(estado);
      case "+":
      case "-":
      case "*":
      case "/":
        return operador(estado, tecla);
      case "%":
        return porcentagem(estado);
      case "=":
        return igual(estado);
      case "apagar":
        return apagar(estado);
      case "limpar":
        return ESTADO_INICIAL;
      default:
        return estado;
    }
  }

  // O que mostrar no visor: a conta anterior em cima e o valor embaixo.
  function textoDaTela(estado) {
    if (estado.erro !== null) {
      return { conta: `${formatarConta(estado.conta)} =`, valor: estado.erro };
    }
    if (estado.mostrandoResultado) {
      return { conta: `${formatarConta(estado.conta)} =`, valor: formatarConta(estado.expressao) };
    }
    return { conta: "", valor: estado.expressao === "" ? "0" : formatarConta(estado.expressao) };
  }

  return Object.freeze({
    ErroDeCalculo,
    ESTADO_INICIAL,
    MAXIMO_DE_DIGITOS,
    separarTokens,
    avaliar,
    paraConta,
    paraTela,
    formatarConta,
    pressionar,
    textoDaTela,
  });
})();

// No navegador, Calculadora fica disponível para o script.js;
// no Node, é exportada para os testes.
if (typeof module !== "undefined") {
  module.exports = Calculadora;
}
