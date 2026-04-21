import { BigQuery } from '@google-cloud/bigquery';
import { PubSub, type Message } from '@google-cloud/pubsub';
import { Storage } from '@google-cloud/storage';
import { BigQueryTrackEventMapper } from 'src/export/bigquery-track-event.mapper';
import { PubSubTrackEventValidator } from 'src/export/pubsub-track-event.validator';
import type { PubSubTrackEvent } from 'src/common/interface/ipubsub-track-event.interface';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Environment variable ${name} is required`);
  }
  return value;
}

async function writeRawToGcs(
  storage: Storage,
  bucketName: string,
  event: PubSubTrackEvent,
): Promise<void> {
  const emittedDate = event.emittedAt.slice(0, 10);
  const objectPath =
    `env=prod/date=${emittedDate}/device_id=${event.deviceId}/` +
    `${event.emittedAt.replace(/[:.]/g, '-')}.json`;

  await storage
    .bucket(bucketName)
    .file(objectPath)
    .save(JSON.stringify(event), {
      contentType: 'application/json',
      resumable: false,
    });
}

async function writeRowToBigQuery(
  bigQuery: BigQuery,
  datasetId: string,
  tableId: string,
  event: PubSubTrackEvent,
): Promise<void> {
  const mapper = new BigQueryTrackEventMapper();
  const row = mapper.toRow(event);
  await bigQuery.dataset(datasetId).table(tableId).insert([row]);
}

async function handleMessage(
  message: Message,
  validator: PubSubTrackEventValidator,
  storage: Storage,
  bigQuery: BigQuery,
  rawBucket: string,
  datasetId: string,
  tableId: string,
): Promise<void> {
  const payload = JSON.parse(message.data.toString()) as PubSubTrackEvent;
  validator.assertValid(payload);

  await Promise.all([
    writeRawToGcs(storage, rawBucket, payload),
    writeRowToBigQuery(bigQuery, datasetId, tableId, payload),
  ]);
}

async function main(): Promise<void> {
  const projectId = process.env.GCP_PROJECT_ID?.trim() || undefined;
  const subscriptionName = requiredEnv('PUBSUB_SUBSCRIPTION_NAME');
  const rawBucket = requiredEnv('RAW_GCS_BUCKET');
  const datasetId = requiredEnv('BIGQUERY_DATASET');
  const tableId = requiredEnv('BIGQUERY_TABLE');

  const pubsub = new PubSub(projectId ? { projectId } : undefined);
  const storage = new Storage(projectId ? { projectId } : undefined);
  const bigQuery = new BigQuery(projectId ? { projectId } : undefined);
  const validator = new PubSubTrackEventValidator();

  const subscription = pubsub.subscription(subscriptionName);

  subscription.on('message', async (message) => {
    try {
      await handleMessage(
        message,
        validator,
        storage,
        bigQuery,
        rawBucket,
        datasetId,
        tableId,
      );
      message.ack();
    } catch (error) {
      console.error('Failed to process Pub/Sub message:', error);
      message.nack();
    }
  });

  subscription.on('error', (error) => {
    console.error('Pub/Sub subscription error:', error);
  });

  console.log(
    `Listening on ${subscriptionName} and writing to gs://${rawBucket} + ${datasetId}.${tableId}`,
  );
}

void main();
