import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Geofence, GeofenceSchema } from './schemas/geofence.schema';
import { GeofenceController } from './controllers/geofence.controller';
import { GeofenceService } from './services/geofence.service';
import { GeofenceRepository } from './repositories/geofence.repository';
import { BullModule } from '@nestjs/bull';
import { AppController } from './controllers/app.controller';
import { AppService } from './services/app.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    MongooseModule.forRoot(process.env.MONGODB_URI),

    MongooseModule.forFeature([{ name: Geofence.name, schema: GeofenceSchema }]),

    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : undefined,
        password: process.env.REDIS_PASSWORD,
        tls: process.env.REDIS_TLS === 'true' ? { rejectUnauthorized: false } : undefined,
      },
    }),


    BullModule.registerQueue({
      name: 'test-queue',  // Queue name
    }),

  ],
  controllers: [AppController, GeofenceController],
  providers: [
    AppService,
    GeofenceService,
    GeofenceRepository,
  ],
  exports: [GeofenceRepository],
})
export class AppModule { }
