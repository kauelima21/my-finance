/** Sub-views of the installments tab; the choice lives in the URL so a reload keeps it. */
export const VIEW_KEY = 'ver'

export const views = [
  { value: 'parceladas', label: 'Parceladas' },
  { value: 'avista', label: 'À vista' },
] as const

export type View = (typeof views)[number]['value']

export const readView = (query: URLSearchParams): View =>
  views.find((view) => view.value === query.get(VIEW_KEY))?.value ?? views[0].value
