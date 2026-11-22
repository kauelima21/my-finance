import { CheckCircleFillIcon } from '@primer/octicons-react'
import { Banner, Heading, PageLayout, Stack, Text } from '@primer/react'
import { useEffect, useState } from 'react'
import { api, type Health } from './api'
import { ConnectionsProvider } from './items/ConnectionsProvider'
import { ItemsPanel } from './items/ItemsPanel'
import { SummaryPanel } from './summary/SummaryPanel'

function healthProblem(health: Health): string | null {
  const failing = [health.pluggy === 'error' && 'Pluggy', health.database === 'error' && 'banco local'].filter(Boolean)
  return failing.length ? `Sem acesso a: ${failing.join(' e ')}. Veja o log da API.` : null
}

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
  }, [])

  const problem = health ? healthProblem(health) : error

  return (
    <PageLayout containerWidth="medium">
      <PageLayout.Header divider="line">
        <Stack direction="horizontal" justify="space-between" align="center" wrap="wrap">
          <Heading as="h1" variant="large">
            My Finance
          </Heading>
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
        </Stack>
      </PageLayout.Header>
      <PageLayout.Content>
        <Stack gap="spacious">
          {problem && <Banner variant="critical" title="Algo está fora do ar" description={problem} />}
          <ConnectionsProvider>
            <SummaryPanel />
            <ItemsPanel />
          </ConnectionsProvider>
        </Stack>
      </PageLayout.Content>
    </PageLayout>
  )
}

export default App
