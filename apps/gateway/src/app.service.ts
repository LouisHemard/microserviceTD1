import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { HELLO_SERVICE } from './constants';

@Injectable()
export class AppService implements OnModuleInit {
  constructor(@Inject(HELLO_SERVICE) private readonly client: ClientProxy) {}

  async onModuleInit() {
    await this.client.connect();
  }

  async sayHello(name: string) {
    const response = await firstValueFrom(
      this.client.send<{ greeting: string; from: string }>(
        { cmd: 'say-hello' },
        { name },
      ),
    );
    return {
      service: 'gateway',
      forwardedTo: 'hello-service',
      ...response,
    };
  }
}
