import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

interface SayHelloPayload {
  name: string;
}

@Controller()
export class HelloController {
  private readonly logger = new Logger(HelloController.name);

  @MessagePattern({ cmd: 'say-hello' })
  sayHello(@Payload() payload: SayHelloPayload) {
    const name = payload?.name?.trim() || 'world';
    this.logger.log(`Reçu via NATS : say-hello -> "${name}"`);

    return {
      greeting: `Hello, ${name}!`,
      from: 'hello-service',
      at: new Date().toISOString(),
    };
  }
}
