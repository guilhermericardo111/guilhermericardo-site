// Agradecimentos: só quem aceitou aparecer (caixa de consentimento no formulário) e teve pelo menos uma sugestão aceite.
// Acrescenta um nome por linha quando uma sugestão for aplicada; para retirar alguém, apaga a linha.
export interface Contributor { name: string; /** sugestões aceites */ count: number }
export const contributors: Contributor[] = [
  { name: 'Ruiyu @ruiyu70', count: 1 },
];
