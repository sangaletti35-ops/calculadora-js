const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Calculadora = require("../calculadora.js");

// Aperta as teclas em sequência, como na página: digitar([..."12+3="])
function digitar(teclas, estado = Calculadora.ESTADO_INICIAL) {
  return teclas.reduce(Calculadora.pressionar, estado);
}

// O que fica no visor depois das teclas
function visor(teclas) {
  return Calculadora.textoDaTela(digitar(teclas));
}

describe("contas", () => {
  const casos = [
    ["1+2=", "3"],
    ["9-12=", "−3"],
    ["6*7=", "42"],
    ["7/2=", "3,5"],
    ["2+3*4=", "14"],
    ["10-2-3=", "5"],
    ["100/10/2=", "5"],
    ["-5+3=", "−2"],
    ["5*-2=", "−10"],
    ["1-1.5=", "−0,5"],
  ];
  for (const [teclas, esperado] of casos) {
    test(`${teclas} mostra ${esperado}`, () => {
      assert.equal(visor([...teclas]).valor, esperado);
    });
  }

  test("a linha de cima mostra a conta que gerou o resultado", () => {
    assert.deepEqual(visor([..."12+3.5*-2="]), { conta: "12 + 3,5 × −2 =", valor: "5" });
  });
});

describe("bugs da versão com eval()", () => {
  test("010 + 1 dá 11 (o eval lia 010 como octal e dava 9)", () => {
    assert.equal(Calculadora.avaliar("010+1"), 11);
    assert.equal(visor([..."010+1="]).valor, "11");
  });

  test("8 // 2 é recusado (o eval tratava // como comentário e dava 8)", () => {
    assert.throws(() => Calculadora.avaliar("8//2"), Calculadora.ErroDeCalculo);
  });

  test("2 ** 3 é recusado (o eval fazia potência sem a calculadora ter esse botão)", () => {
    assert.throws(() => Calculadora.avaliar("2**3"), Calculadora.ErroDeCalculo);
  });

  test("código nunca é executado", () => {
    assert.throws(() => Calculadora.avaliar("alert(1)"), /Caractere inválido: "a"/);
  });

  test("1 ÷ 8 mostra 0,125 (o toFixed(2) mostrava 0.13)", () => {
    assert.equal(visor([..."1/8="]).valor, "0,125");
  });

  test("0,1 + 0,2 mostra 0,3 (antes 0.30)", () => {
    assert.equal(visor([..."0.1+0.2="]).valor, "0,3");
    assert.equal(visor([..."10.1-10="]).valor, "0,1");
  });

  test("dividir por zero avisa (antes mostrava Infinity ou NaN)", () => {
    for (const teclas of ["7/0=", "0/0="]) {
      assert.deepEqual(visor([...teclas]), {
        conta: `${teclas[0]} ÷ 0 =`,
        valor: "Não é possível dividir por zero",
      });
    }
  });

  test("operadores seguidos: vale o último (antes 5 ++ 2 dava erro)", () => {
    assert.equal(visor([..."5++2="]).valor, "7");
    assert.equal(visor([..."5+*2="]).valor, "10");
  });

  test("um número só tem uma vírgula (antes 1.2.3 dava erro)", () => {
    assert.equal(visor([..."1.2.3"]).valor, "1,23");
  });

  test("depois do resultado, um número começa conta nova (antes 1 + 1 = 2 e o 5 virava 25)", () => {
    assert.equal(visor([..."1+1=5"]).valor, "5");
  });
});

describe("porcentagem", () => {
  const casos = [
    ["50%=", "0,5"],
    ["200+10%=", "220"],
    ["200-10%=", "180"],
    ["200*10%=", "20"],
    ["200/10%=", "2000"],
    ["10+20+10%=", "33"],
  ];
  for (const [teclas, esperado] of casos) {
    test(`${teclas} dá ${esperado}`, () => {
      assert.equal(visor([...teclas]).valor, esperado);
    });
  }

  test("precisa de um número antes e não se repete", () => {
    assert.equal(visor(["%"]).valor, "0");
    assert.equal(visor([..."5+%"]).valor, "5 +");
    assert.equal(visor([..."50%%"]).valor, "50%");
  });

  test("não aceita número logo depois do %", () => {
    assert.equal(visor([..."50%3"]).valor, "50%");
  });
});

describe("digitação", () => {
  test("o visor começa em 0", () => {
    assert.deepEqual(visor([]), { conta: "", valor: "0" });
  });

  test("sem zeros à esquerda", () => {
    assert.equal(visor([..."007"]).valor, "7");
    assert.equal(visor([..."0.05"]).valor, "0,05");
  });

  test("vírgula sem número antes vira 0,", () => {
    assert.equal(visor(["."]).valor, "0,");
    assert.equal(visor([..."5+."]).valor, "5 + 0,");
  });

  test("só o − pode começar a conta", () => {
    assert.equal(visor(["+"]).valor, "0");
    assert.equal(visor(["*"]).valor, "0");
    assert.equal(visor(["-"]).valor, "−");
  });

  test("− depois de × ou ÷ é o sinal do próximo número", () => {
    assert.equal(visor([..."5*-"]).valor, "5 × −");
    assert.equal(visor([..."5*--"]).valor, "5 × −");
    assert.equal(visor([..."5*-+"]).valor, "5 +");
  });

  test(`cada número tem no máximo ${Calculadora.MAXIMO_DE_DIGITOS} algarismos`, () => {
    assert.equal(visor([..."1234567890123"]).valor, "123456789012");
    assert.equal(visor([..."1234567890123+1"]).valor, "123456789012 + 1");
  });

  test("operador no fim é ignorado pelo =", () => {
    assert.equal(visor([..."5+="]).valor, "5");
    assert.equal(visor([..."5*-="]).valor, "5");
  });

  test("= sem conta não faz nada", () => {
    assert.deepEqual(visor(["="]), { conta: "", valor: "0" });
    assert.deepEqual(visor([..."-="]), { conta: "", valor: "−" });
  });

  test("apagar tira o último caractere", () => {
    assert.equal(visor([..."123", "apagar"]).valor, "12");
    assert.equal(visor([..."5+", "apagar"]).valor, "5");
  });

  test("apagar ou limpar depois do resultado zera o visor", () => {
    assert.deepEqual(visor([..."1+1=", "apagar"]), { conta: "", valor: "0" });
    assert.deepEqual(visor([..."1+1=", "limpar"]), { conta: "", valor: "0" });
  });

  test("tecla desconhecida não muda nada", () => {
    const estado = digitar([..."12"]);
    assert.equal(Calculadora.pressionar(estado, "x"), estado);
  });
});

describe("continuar depois do resultado", () => {
  test("um operador continua a conta a partir do resultado", () => {
    assert.deepEqual(visor([..."1+1=+3="]), { conta: "2 + 3 =", valor: "5" });
  });

  test("1 ÷ 3 × 3 dá 1 (o resultado é guardado com mais algarismos do que aparece)", () => {
    assert.equal(visor([..."1/3="]).valor, "0,333333333333");
    assert.equal(visor([..."1/3=*3="]).valor, "1");
  });

  test("% aplicado ao resultado", () => {
    assert.equal(visor([..."100+100=%="]).valor, "2");
  });

  test("= repetido não muda o resultado", () => {
    assert.deepEqual(visor([..."2*3=="]), visor([..."2*3="]));
  });

  test("depois de um erro, operador é ignorado e número recomeça", () => {
    assert.equal(visor([..."7/0=+"]).valor, "Não é possível dividir por zero");
    assert.deepEqual(visor([..."7/0=2"]), { conta: "", valor: "2" });
  });
});

describe("limites", () => {
  test("resultado com 15 algarismos ou mais avisa", () => {
    assert.equal(visor([..."999999999999*999999999999="]).valor, "Número grande demais");
  });

  test("números pequenos aparecem sem notação científica", () => {
    assert.equal(visor([..."0.000001*0.000001="]).valor, "0,000000000001");
  });

  test("inteiros grandes não são arredondados", () => {
    assert.equal(Calculadora.paraTela(123456789012345), "123456789012345");
    assert.equal(Calculadora.paraConta(-0), "0");
  });

  test("conta incompleta ou vazia é recusada", () => {
    for (const conta of ["", "5+", "*5", "5%%"]) {
      assert.throws(() => Calculadora.avaliar(conta), Calculadora.ErroDeCalculo, conta);
    }
  });
});

describe("index.html", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

  test("não usa mais onclick nem o styless.css", () => {
    assert.doesNotMatch(html, /onclick/);
    assert.match(html, /href="styles\.css"/);
  });

  test("carrega as regras antes da página", () => {
    const regras = html.indexOf('<script src="calculadora.js">');
    const pagina = html.indexOf('<script src="script.js">');
    assert.ok(regras !== -1 && pagina !== -1 && regras < pagina);
  });

  test("todo botão aponta para uma tecla que as regras conhecem", () => {
    const teclas = [...html.matchAll(/data-tecla="([^"]+)"/g)].map((achado) => achado[1]);
    assert.equal(teclas.length, 19);
    const estado = digitar([..."12"]);
    for (const tecla of teclas) {
      assert.notEqual(Calculadora.pressionar(estado, tecla), estado, `a tecla "${tecla}" não faz nada`);
    }
  });
});
