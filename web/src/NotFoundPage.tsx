import { LocationIcon } from '@primer/octicons-react'
import { Blankslate } from '@primer/react/experimental'
import { paths, useRouter } from './router/router'

export function NotFoundPage() {
  const {
    actions: { navigate },
  } = useRouter()
  return (
    <Blankslate border spacious>
      <Blankslate.Visual>
        <LocationIcon size={24} />
      </Blankslate.Visual>
      <Blankslate.Heading as="h2">Página não encontrada</Blankslate.Heading>
      <Blankslate.Description>Este endereço não existe no My Finance.</Blankslate.Description>
      <Blankslate.PrimaryAction onClick={() => navigate(paths.statement)}>Ir para o extrato</Blankslate.PrimaryAction>
    </Blankslate>
  )
}
