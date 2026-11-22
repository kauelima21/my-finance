import { Banner, Heading, Label, PageLayout, Stack, Text } from '@primer/react'
import { useEffect, useState } from 'react'
import { api, type Health } from './api'
import { ItemsPanel } from './items/ItemsPanel'

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
  }, [])

  return (
    <PageLayout containerWidth="medium">
      <PageLayout.Header>
        <Stack direction="horizontal" justify="space-between" align="center" wrap="wrap">
          <Heading as="h1">My Finance</Heading>
          {health && (
            <Stack direction="horizontal" gap="condensed" align="center">
              <Text size="small">Pluggy</Text>
              <Label variant={health.pluggy === 'ok' ? 'success' : 'danger'}>{health.pluggy}</Label>
              <Text size="small">Banco</Text>
              <Label variant={health.database === 'ok' ? 'success' : 'danger'}>{health.database}</Label>
            </Stack>
          )}
        </Stack>
      </PageLayout.Header>
      <PageLayout.Content>
        <Stack gap="spacious">
          {error && <Banner variant="critical" title="API indisponível" description={error} />}
          <ItemsPanel />
        </Stack>
      </PageLayout.Content>
    </PageLayout>
  )
}

export default App
