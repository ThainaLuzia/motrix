export type BodyType = '2-portas' | '4-portas' | 'hatch' | 'seda'
export type Axle = 'dianteira' | 'traseira'
export type Side = 'esquerdo' | 'direito'
export type PartCondition = 'nova' | 'usada-boa' | 'usada-com-avaria' | 'para-recuperar'
export type PartStatus = 'disponivel' | 'reservada' | 'vendida' | 'uso-proprio'

export interface PartCompatibility {
  brand: string
  model: string
  version?: string
  yearStart?: number
  yearEnd?: number
  bodyType?: BodyType
  axle?: Axle
  side?: Side
}

/** Linha da tabela public.categorias. */
export interface Category {
  id: string
  name: string
}

export interface Part {
  /** Gerado pelo banco; ausente enquanto a peça ainda não foi salva. */
  id?: string
  name: string
  /** FK para categorias.id. */
  categoryId: string
  /** Nome da categoria (só para exibição). */
  category: string
  /** Número original (part number / OEM). Opcional. */
  oemNumber?: string
  compatibility: PartCompatibility
  condition: PartCondition
  damageDescription?: string
  color?: string
  /** Quanto a peça custou. */
  cost?: number
  /** Valor pelo qual se quer vender. */
  salePrice?: number
  /** Quantas unidades da peça há em estoque (inteiro >= 0). */
  quantity: number
  status: PartStatus
  /** Tags no formato tipo:valor (ex.: categoria:lataria, posicao:lado-esquerdo). */
  tags: string[]
  /** Fotos da peça; ao criar, vão para o Storage e para public.peca_fotos (na ordem do array = position). */
  photos?: File[]
  /** URLs (assinadas) das fotos já salvas, em ordem de position. Só para exibição; não é coluna do banco. */
  photoUrls?: string[]
  /** storage_path de cada foto salva, alinhado com photoUrls. Só para edição; não é coluna do banco. */
  photoPaths?: string[]
  /** Preenchidos pelo banco (ISO 8601); só para exibição. */
  createdAt?: string
  updatedAt?: string
}
