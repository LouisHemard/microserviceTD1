import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { HelloModule } from './hello.module';

async function bootstrap() {
  const natsUrl = process.env.NATS_URL ?? 'nats://localhost:4222';

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    HelloModule,
    {
      transport: Transport.NATS,
      options: {
        servers: [natsUrl],
      },
    },
  );

  await app.listen();
  Logger.log(`hello-service connecté à NATS (${natsUrl})`, 'Bootstrap');
}

bootstrap();
