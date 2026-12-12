// Liga a página às regras do calculadora.js: botões, teclado e visor.
(() => {
    "use strict";

    // Referências a elementos do DOM e o estado atual da calculadora
    const visorConta = document.getElementById("conta");
    const visorValor = document.getElementById("display");
    const botoes = document.querySelector(".buttons");
    let estado = Calculadora.ESTADO_INICIAL;

    /**
     * Passa a tecla para as regras e mostra o novo estado no visor.
     */
    function apertar(tecla) {
        estado = Calculadora.pressionar(estado, tecla);
        const tela = Calculadora.textoDaTela(estado);
        visorConta.textContent = tela.conta;
        visorValor.textContent = tela.valor;
        // mensagens de erro usam uma letra menor para caber no visor
        visorValor.classList.toggle("display-erro", estado.erro !== null);
    }

    // Um único ouvinte para todos os botões: cada botão diz no data-tecla
    // qual tecla representa (no lugar dos onclick espalhados pelo HTML)
    botoes.addEventListener("click", (evento) => {
        const botao = evento.target.closest("button[data-tecla]");
        if (botao) {
            apertar(botao.dataset.tecla);
        }
    });

    // Teclado do computador (inclusive o numérico)
    const TECLADO = {
        Enter: "=", "=": "=",
        Backspace: "apagar",
        Escape: "limpar", Delete: "limpar",
        ",": ".", ".": ".",
        "+": "+", "-": "-", "*": "*", x: "*", X: "*", "/": "/", "%": "%",
    };
    for (const algarismo of "0123456789") {
        TECLADO[algarismo] = algarismo;
    }

    document.addEventListener("keydown", (evento) => {
        // deixa atalhos como Ctrl+R e Ctrl+C com o navegador
        if (evento.ctrlKey || evento.metaKey || evento.altKey) {
            return;
        }
        const tecla = TECLADO[evento.key];
        if (tecla === undefined) {
            return;
        }
        // sem isso, o Enter também "clicaria" no botão que estiver em foco
        evento.preventDefault();
        apertar(tecla);
        destacarBotao(tecla);
    });

    /**
     * Acende por um instante o botão da tecla usada no teclado.
     */
    function destacarBotao(tecla) {
        const botao = botoes.querySelector(`[data-tecla="${tecla}"]`);
        if (botao) {
            botao.classList.add("pressionado");
            setTimeout(() => botao.classList.remove("pressionado"), 120);
        }
    }
})();
