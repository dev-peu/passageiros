// Remove acentos, espaços extras e joga tudo pra maiúsculo
export function normalizarTexto(texto: string) {
    if (!texto) return '';
    return texto
        .trim() // Remove espaços do começo e fim
        .normalize('NFD').replace(/[\u0300-\u036f]/g, "") // Remove acentos (Mágica do JS)
        .toUpperCase(); // Joga pra caixa alta
}

// Exemplo: "São Paulo " vira "SAO PAULO"
// Exemplo: "Artur Nogueira" vira "ARTUR NOGUEIRA"