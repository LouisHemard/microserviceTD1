import { Controller, Get, Param } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getRoot() {
    return {
      service: 'gateway',
      message: 'Bienvenue sur le gateway. Essaie GET /hello/:name',
    };
  }

  @Get('hello/:name')
  async sayHello(@Param('name') name: string) {
    return this.appService.sayHello(name);
  }
}
