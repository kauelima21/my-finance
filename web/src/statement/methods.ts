const methodLabels: Record<string, string> = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CARTAO: 'Cartão',
  TED: 'TED',
  DOC: 'DOC',
  CONVENIO_ARRECADACAO: 'Conta de consumo',
  OPERACAO_CREDITO: 'Crédito',
}

/** Human label for Pluggy's `operationType`; `undefined` for generic ones like `OUTROS`. */
export const methodLabel = (operationType: string | null) => (operationType ? methodLabels[operationType] : undefined)
