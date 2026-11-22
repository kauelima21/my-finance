import { Banner, Heading, Label, PageLayout, RelativeTime, Spinner, Stack, Text } from '@primer/react'
import { useEffect, useState } from 'react'

type Health = {
  status: string
  pluggy: 'ok' | 'error'
  item: { id: string; connector: string; status: string; lastUpdatedAt: string | null } | null
  itemError?: string
}

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<Health>)
      .then(setHealth)
      .catch((err: unknown) => setError(String(err)))
  }, [])

  return (
    <PageLayout containerWidth="medium">
      <PageLayout.Header>
        <Heading as="h1">My Finance</Heading>
      </PageLayout.Header>
      <PageLayout.Content>
        <Stack gap="normal">
          {!health && !error && <Spinner size="medium" />}
          {error && <Banner variant="critical" title="API indisponível" description={error} />}
          {health && (
            <>
              <Stack direction="horizontal" gap="condensed" align="center">
                <Text>API</Text>
                <Label variant={health.status === 'ok' ? 'success' : 'danger'}>{health.status}</Label>
                <Text>Pluggy</Text>
                <Label variant={health.pluggy === 'ok' ? 'success' : 'danger'}>{health.pluggy}</Label>
              </Stack>
              {health.item && (
                <Stack direction="horizontal" gap="condensed" align="center">
                  <Text weight="semibold">{health.item.connector}</Text>
                  <Label variant={health.item.status === 'UPDATED' ? 'success' : 'attention'}>
                    {health.item.status}
                  </Label>
                  {health.item.lastUpdatedAt && (
                    <Text size="small">
                      sincronizado <RelativeTime date={new Date(health.item.lastUpdatedAt)} />
                    </Text>
                  )}
                </Stack>
              )}
              {health.itemError && <Banner variant="warning" title="Item" description={health.itemError} />}
              {health.pluggy === 'ok' && !health.item && !health.itemError && (
                <Banner
                  variant="info"
                  title="Item não configurado"
                  description="Defina PLUGGY_ITEM_ID no .env para carregar suas contas."
                />
              )}
            </>
          )}
        </Stack>
      </PageLayout.Content>
    </PageLayout>
  )
}

export default App
