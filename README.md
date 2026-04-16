# iTrackSafe Extractor Pro

Serviço backend em NestJS para extrair dados de rastreamento da API iTrackSafe, processar os registros e exportar arquivos CSV organizados por dispositivo e por dia.

## Visão Geral

O projeto foi construído para automatizar a coleta de histórico de dispositivos do iTrackSafe. O fluxo principal é:

1. Autenticar na API iTrackSafe.
2. Buscar os dispositivos configurados ou, se não houver lista definida, consultar todos os dispositivos do usuário.
3. Consultar o histórico diário de cada dispositivo.
4. Deduplicar e filtrar registros relevantes.
5. Exportar os dados em CSV na pasta `exports/`.

Hoje o serviço também expõe endpoints simples de saúde:

- `GET /`
- `GET /health`

## Principais Funcionalidades

- Extração automática agendada com `@nestjs/schedule`
- Processamento concorrente de múltiplos dispositivos com limite de paralelismo
- Geração de arquivos CSV por dispositivo e por data
- Deduplicação de registros por coordenada e timestamp
- Filtro de mudança relevante por distância, estado ACC ou intervalo de tempo
- Logging em console e arquivo com rotação diária

## Estrutura de Saída

Os arquivos exportados são gravados no diretório `exports/` com a estrutura:

```text
exports/
  device_<DEVICE_ID>/
    2026-04-06.csv
    2026-04-07.csv
```

Cada CSV contém colunas como:

- `updateTime`
- `speed_kmh`
- `totalMileage_km`
- `travelTime`
- `accStatus`
- `address`
- `alarm`
- `status`
- `locType`
- `longitude`
- `latitude`
- `direction`
- `startTime`
- `endTime`

## Arquitetura

Os módulos principais estão organizados assim:

- `src/itracksafe`
  Integração com a API iTrackSafe e processamento dos registros.
- `src/export`
  Geração dos arquivos CSV e estatísticas de exportação.
- `src/scheduler`
  Disparo automático da extração diária e execução histórica.
- `src/helper`
  Utilitários de direção e configuração de logs.
- `src/common`
  DTOs e interfaces compartilhadas.

Fluxo resumido:

```text
SchedulerService
  -> ItracksafeProcessor
    -> ItracksafeService
      -> API iTrackSafe
    -> ExportService
      -> arquivos CSV em exports/
```

## Requisitos

- Node.js 20+
- npm
- Credenciais válidas da API iTrackSafe

## Configuração

Crie um arquivo `.env` na raiz do projeto com as variáveis abaixo:

```env
PORT=3000
LOG_LEVEL=info

ITRACKSAFE_URL_BASE=https://www.itracksafe.com/webapi
ITRACKSAFE_USER=seu_usuario
ITRACKSAFE_PASS=sua_senha

# Opcional: lista separada por vírgula
# Se vazio, o sistema tenta buscar todos os dispositivos do usuário
DEVICE_IDS=
```

### Variáveis de Ambiente

- `PORT`
  Porta HTTP da aplicação.
- `LOG_LEVEL`
  Nível de log do Winston. Ex.: `info`, `debug`, `warn`, `error`.
- `ITRACKSAFE_URL_BASE`
  URL base da API web do iTrackSafe.
- `ITRACKSAFE_USER`
  Usuário utilizado no login da API.
- `ITRACKSAFE_PASS`
  Senha utilizada no login da API.
- `DEVICE_IDS`
  Lista opcional de dispositivos separados por vírgula. Se não houver IDs válidos, a aplicação tenta descobrir os dispositivos via API.
- `ITRACKSAFE_FILTER_RELEVANT_TRACKS`
  Quando `true`, aplica o filtro de relevância antes de gravar no CSV. Quando `false`, grava todos os registros únicos retornados pela API.
- `ITRACKSAFE_CONCURRENCY_LIMIT`
  Quantos dispositivos podem ser processados em paralelo.
- `ITRACKSAFE_MIN_MOVEMENT_DISTANCE_METERS`
  Distância mínima para considerar um ponto novo quando o filtro de relevância estiver ativo.
- `ITRACKSAFE_MOVING_MAX_INTERVAL_MINUTES`
  Intervalo máximo entre pontos em movimento antes de forçar gravação quando o filtro estiver ativo.
- `ITRACKSAFE_STATIONARY_MAX_INTERVAL_MINUTES`
  Intervalo máximo entre pontos parados antes de forçar gravação quando o filtro estiver ativo.
- `ITRACKSAFE_STATIONARY_RADIUS_METERS`
  Raio usado para considerar permanência no mesmo local quando o filtro estiver ativo.
- `ITRACKSAFE_MOVING_SPEED_THRESHOLD_KMH`
  Velocidade mínima para tratar o registro como movimento quando o filtro estiver ativo.
- `ITRACKSAFE_DIRECTION_CHANGE_THRESHOLD_DEGREES`
  Mudança mínima de direção para salvar um ponto adicional quando o filtro estiver ativo.

## Instalação

```bash
npm install
```

## Execução

### Desenvolvimento

```bash
npm run start:dev
```

### Produção

```bash
npm run build
npm run start:prod
```

### Scripts disponíveis

```bash
npm run build
npm run format
npm run lint
npm run test
npm run test:watch
npm run test:cov
```

## Funcionamento da Extração

### Extração diária

O `SchedulerService` agenda uma execução diária às 1:00 e também dispara a rotina ao subir a aplicação.

Na rotina diária:

1. Define a janela entre o dia anterior e o início do dia atual.
2. Processa os dispositivos configurados em `DEVICE_IDS`.
3. Se não houver dispositivos configurados, tenta consultar a lista de dispositivos via API.
4. Exporta os resultados em CSV.

### Processamento dos registros

Durante a extração, o sistema:

- monta a janela diária no formato `YYYY-MM-DD 00:00:00` até `YYYY-MM-DD 23:59:59`
- busca os tracks do dispositivo
- elimina duplicados com base em latitude, longitude e `updateTime`
- mantém registros quando há movimento relevante, mudança de ACC ou intervalo de tempo significativo
- grava os dados em lotes

## Logs

Os logs são gravados em:

- console
- `logs/application-%DATE%.log`

O projeto usa rotação diária com compressão e retenção configurada.

## Endpoints

### `GET /`

Retorna uma mensagem simples indicando que o serviço está online.

### `GET /health`

Retorna um JSON com status e timestamp atual.

Exemplo:

```json
{
  "status": "Ok",
  "timestamp": "2026-04-07T10:00:00.000Z"
}
```

## Testes

O projeto possui estrutura de testes configurada com Jest, mas hoje a cobertura automatizada ainda é pequena.

Para executar:

```bash
npm run test
```

## Observações Importantes

- O projeto depende de acesso válido à API iTrackSafe.
- As credenciais não devem ser versionadas no repositório.
- A pasta `exports/` pode crescer rapidamente dependendo do volume de dispositivos e da frequência de coleta.
- Existe um módulo `database`, mas atualmente a persistência principal do produto está baseada em arquivos CSV.

## Próximos Passos Recomendados

- Documentar o formato esperado dos registros da API
- Adicionar testes para processamento e exportação
- Criar endpoints administrativos para extração histórica manual
- Melhorar a validação de configuração ao iniciar a aplicação
- Padronizar encoding dos arquivos para evitar problemas de acentuação

## Stack

- NestJS
- TypeScript
- Axios
- Winston
- csv-writer
- class-validator
- class-transformer
- p-limit

## Licença

MIT

## Docker

Build e subida com Docker Compose:

```bash
docker compose up --build -d
```

Logs da aplicaÃ§Ã£o:

```bash
docker compose logs -f api
```

Parar o serviÃ§o:

```bash
docker compose down
```

ObservaÃ§Ãµes do ambiente Docker:

- o arquivo `.env` da raiz Ã© carregado via `env_file`
- a aplicaÃ§Ã£o roda na porta interna `3000`
- `logs/` e `exports/` ficam persistidos via volumes locais
- `src/devices/` tambÃ©m fica persistido para manter o cache de `devices.json`
- para trocar a porta externa, ajuste `PORT` no `.env`

## Pub/Sub Streaming

Para o modo cloud com publicacao de eventos no Pub/Sub:

1. Use `.env.example` como base para o `.env`
2. Configure `TRACK_SINK=pubsub`
3. Configure `GCP_PROJECT_ID` e `PUBSUB_TOPIC_NAME`
4. Em ambiente cloud, prefira:
   `SCHEDULER_ENABLED=false`
   `RUN_EXTRACTION_ON_BOOT=false`
   `DEVICE_CACHE_ENABLED=false`
   `LOG_TO_FILE=false`

Exemplo de variaveis relevantes:

```env
TRACK_SINK=pubsub
GCP_PROJECT_ID=your-gcp-project-id
PUBSUB_TOPIC_NAME=itracksafe-track-events
SCHEDULER_ENABLED=false
RUN_EXTRACTION_ON_BOOT=false
DEVICE_CACHE_ENABLED=false
LOG_TO_FILE=false
```

### Evento Pub/Sub

O payload publicado para o Pub/Sub segue o schema versionado `1.0`.

Arquivos relacionados:

- `.env.example`
- `schemas/pubsub-track-event.schema.json`
- `schemas/bigquery-track-events.schema.json`
- `src/common/interface/ipubsub-track-event.interface.ts`

Campos de topo:

- `schemaVersion`
- `source`
- `emittedAt`
- `deviceId`
- `dayStart`
- `dayEnd`
- `track`

Exemplo:

```json
{
  "schemaVersion": "1.0",
  "source": "itracksafe",
  "emittedAt": "2026-04-16T12:00:00.000Z",
  "deviceId": "6038052478",
  "dayStart": "2026-04-16T00:00:00.000Z",
  "dayEnd": "2026-04-16T23:59:59.999Z",
  "track": {
    "updateTime": "2026-04-16T12:00:00.000Z",
    "speed": 42,
    "totalMileage": 1543.2,
    "travelTime": "",
    "accStatus": "ON",
    "address": "",
    "alarm": "",
    "status": "ACC ON",
    "locType": "gps",
    "longitude": 13.2451,
    "latitude": -8.8368,
    "direction": "NE (45o)",
    "startTime": "2026-04-16T11:58:00.000Z",
    "endTime": "2026-04-16T12:00:00.000Z"
  }
}
```

### Validacao do payload

Antes de publicar no Pub/Sub, a aplicacao valida o evento contra o schema `1.0`.

Arquivos relacionados:

- `src/export/pubsub-track-event.validator.ts`
- `schemas/pubsub-track-event.schema.json`

Se o payload estiver fora do contrato esperado, a publicacao falha antes de enviar mensagens invalidas ao topico.

### Schema BigQuery

Para o sink analitico do Dataflow, deixei um schema base em:

- `schemas/bigquery-track-events.schema.json`

Campos sugeridos para a tabela:

- `schema_version`
- `source`
- `emitted_at`
- `device_id`
- `day_start`
- `day_end`
- `track_update_time`
- `track_speed`
- `track_total_mileage`
- `track_travel_time`
- `track_acc_status`
- `track_address`
- `track_alarm`
- `track_status`
- `track_loc_type`
- `track_longitude`
- `track_latitude`
- `track_direction`
- `track_start_time`
- `track_end_time`

Recomendacao para BigQuery:

- particionar por `DATE(emitted_at)`
- clusterizar por `device_id`

### Consumidor de referencia

Existe um consumidor de referencia em:

- `src/reference/pubsub-to-analytics.consumer.ts`
- `Dockerfile.reference-consumer`

Fluxo desse consumidor:

1. recebe mensagens do Pub/Sub
2. valida o payload contra o schema `1.0`
3. grava o evento bruto em GCS
4. achata o evento para o formato analitico
5. grava a linha no BigQuery

Variaveis adicionais:

- `PUBSUB_SUBSCRIPTION_NAME`
- `RAW_GCS_BUCKET`
- `BIGQUERY_DATASET`
- `BIGQUERY_TABLE`

Execucao local de referencia:

```bash
npm run reference:consumer
```

Build da imagem do consumidor:

```bash
docker build -f Dockerfile.reference-consumer -t itracksafe-reference-consumer .
```
