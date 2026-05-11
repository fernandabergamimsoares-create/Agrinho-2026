// Seleção dos elementos do HTML para manipulação via JS
const tempSlider = document.getElementById('temp-slider');
const umidSlider = document.getElementById('umid-slider');
const tempDisplay = document.getElementById('temp-display');
const umidDisplay = document.getElementById('umid-display');
const statusMsg = document.getElementById('status-msg');

/**
 * Função principal que atualiza a simulação.
 * Ela é disparada toda vez que o usuário mexe nos sliders.
 */
function atualizarSimulacao() {
    const temp = parseInt(tempSlider.value);
    const umid = parseInt(umidSlider.value);

    // Atualiza os valores visuais nos cards
    tempDisplay.innerText = `${temp}°C`;
    umidDisplay.innerText = `${umid}%`;

    // Lógica de Tomada de Decisão (O "Cérebro" da Estufa)
    analisarClima(temp, umid);
}

/**
 * Analisa as variáveis e define as ações sustentáveis
 * @param {number} t - Temperatura
 * @param {number} u - Umidade
 */
function analisarClima(t, u) {
    let mensagem = "";
    let corFundo = "";
    let corTexto = "";

    // 1. Verificação de Temperatura (Foco em Produtividade)
    if (t > 28) {
        mensagem
        