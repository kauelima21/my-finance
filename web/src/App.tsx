import { CheckCircleFillIcon } from '@primer/octicons-react'
import { Banner, Heading, PageLayout, Stack, Text } from '@primer/react'
import { useEffect, useState } from 'react'
import { api, type Health } from './api'
import { AppNav, ConnectionsButton } from './AppNav'
import { InstallmentsPage } from './installments/InstallmentsPage'
import { ItemsPanel } from './items/ItemsPanel'
import { NotFoundPage } from './NotFoundPage'
import { ProjectionPage } from './projection/ProjectionPage'
import { useRouter, type Route } from './router/router'
import { StatementPage } from './statement/StatementPage'

const titles: Record<Route, string> = {
  statement: 'Extrato',
  projection: 'Projeção',
  installments: 'Parcelamentos',
  connections: 'Conexões',
  notFound: 'Página não encontrada',
}

function healthProblem(health: Health): string | null {
  const failing = [health.pluggy === 'error' && 'Pluggy', health.database === 'error' && 'banco local'].filter(Boolean)
  return failing.length ? `Sem acesso a: ${failing.join(' e ')}. Veja o log da API.` : null
}

function CurrentPage({ route }: { route: Route }) {
  switch (route) {
    case 'statement':
      return <StatementPage />
    case 'projection':
      return <ProjectionPage />
    case 'installments':
      return <InstallmentsPage />
    case 'connections':
      return <ItemsPanel />
    case 'notFound':
      return <NotFoundPage />
  }
}

function App() {
  const {
    state: { route },
  } = useRouter()
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
  }, [])

  useEffect(() => {
    document.title = `${titles[route]} · My Finance`
  }, [route])

  const problem = health ? healthProblem(health) : error

  return (
    <PageLayout containerWidth="large">
      <PageLayout.Header>
        <Stack gap="normal">
          <Stack direction="horizontal" justify="space-between" align="center" wrap="wrap">
            <Heading as="h1" variant="large">
              My Finance
            </Heading>
            <Stack direction="horizontal" gap="normal" align="center">
              {health && !problem && (
                <Stack direction="horizontal" gap="condensed" align="center">
                  <span style={{ color: 'var(--fgColor-success)', display: 'flex' }}>
                    <CheckCircleFillIcon size={16} />
                  </span>
                  <Text size="small" style={{ color: 'var(--fgColor-muted)' }}>
                    Pluggy conectada
                  </Text>
                </Stack>
              )}
              <ConnectionsButton />
            </Stack>
          </Stack>
          <AppNav />
        </Stack>
      </PageLayout.Header>
      <PageLayout.Content>
        <Stack gap="spacious">
          {problem && <Banner variant="critical" title="Algo está fora do ar" description={problem} />}
          <CurrentPage route={route} />
        </Stack>
      </PageLayout.Content>
    </PageLayout>
  )
}

export default App
