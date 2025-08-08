// src/geofence/geofence.service.ts
import { Injectable, NotFoundException, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createClient, RedisClientType, RediSearchSchema, SchemaFieldTypes } from 'redis';
import { CreateGeofenceDto } from '../dto/create-geofence.dto';
import { UpdateGeofenceDto } from '../dto/update-geofence.dto';
import { GeofenceRepository } from '../repositories/geofence.repository';
import { Geofence } from '../schemas/geofence.schema';
import { SetVehicleGeofenceStateDto } from 'src/dto/state.dto';



@Injectable()
export class GeofenceService implements OnModuleInit, OnModuleDestroy {
  constructor(private readonly geofenceRepository: GeofenceRepository) { }

  private redis: RedisClientType;

  async onModuleInit() {
    this.redis = createClient({
      socket: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : undefined,
      },
      password: process.env.REDIS_PASSWORD,
    });

    await this.redis.connect();
    await this.createIndex();
    console.log('Redis connected and index ensured');
  }

  async onModuleDestroy() {
    try { await this.redis.quit(); } catch { /* noop */ }
  }

  async checkPoint(vehicleId: string, point: [number, number]): Promise<any> {
    const location = `POINT(${point[0]} ${point[1]})`;
    const result = await this.redis.ft.search('idx:geofence', `@location:[CONTAINS $pt] @vehicleId:${vehicleId}`, { PARAMS: { pt: location }, DIALECT: 3 });
    const redisKey = `vehicle:${vehicleId}:currentgeofences`;

    // Get all geofences stored for the vehicle in Redis
    const existingGeofences = await this.redis.hGetAll(redisKey);

    // Get the geofence IDs and data from the result
    const resultGeofences = result.documents.map((doc: any) => ({
      id: doc.id,
      name: doc.value?.name || 'undefined',
      geofenceData: doc.id,
      timestamp: new Date().toISOString(),
    }));

    // Remove geofences that are no longer present
    for (const [key] of Object.entries(existingGeofences)) {
      if (!resultGeofences.some(geofence => geofence.id === key)) {
        await this.redis.hDel(redisKey, key);
      }
    }

    // Upsert current geofences
    for (const geofence of resultGeofences) {
      const value = JSON.stringify({
        name: geofence.name,
        geofenceData: geofence.geofenceData,
        timestamp: geofence.timestamp,
      });
      await this.redis.hSet(redisKey, geofence.id, value);
    }

    return result;
  }

  // Create a new geofence
  async create(createGeofenceDto: CreateGeofenceDto): Promise<Geofence> {
    const geofence = await this.geofenceRepository.create(createGeofenceDto);

    const redisData = this.convertGeoJsonToRedisFormat(geofence);
    await this.redis.json.set(redisData.key, '$', redisData.data);

    return geofence;
  }

  // Find all geofences
  async findAll(): Promise<Geofence[]> {
    const geofences = await this.geofenceRepository.findAll();
    return geofences;
  }

  // Find a geofence by ID
  async findById(id: string): Promise<Geofence> {
    const geofence = await this.geofenceRepository.findById(id);
    if (!geofence) {
      throw new NotFoundException(`Geofence with ID ${id} not found`);
    }
    return geofence;
  }

  // Update a geofence by ID
  async update(id: string, updateGeofenceDto: UpdateGeofenceDto): Promise<Geofence> {
    const updatedGeofence = await this.geofenceRepository.update(id, updateGeofenceDto);
    const redisData = this.convertGeoJsonToRedisFormat(updatedGeofence);
    await this.redis.json.set(redisData.key, '$', redisData.data);

    if (!updatedGeofence) {
      throw new NotFoundException(`Geofence with ID ${id} not found`);
    }
    return updatedGeofence;
  }

  // Delete a geofence by ID
  async remove(id: string): Promise<void> {
    await this.geofenceRepository.remove(id);
    const redisKey = `geofence:${id}`;
    await this.redis.json.del(redisKey);
  }

  convertGeoJsonToRedisFormat(geoJson: any): any {
    const { type, coordinates } = geoJson.location;
    const uuid = geoJson.id;

    if (type === 'Polygon') {
      const polygonString = (coordinates[0] as number[][])
        .map(coord => `${coord[0]} ${coord[1]}`)
        .join(', ');

      return {
        key: `geofence:${uuid}`,
        data: {
          id: uuid,
          vehicleId: geoJson.vehicleId,
          name: geoJson.name,
          location: `POLYGON ((${polygonString}))`,
        },
      };
    } else if (type === 'Point') {
      const [longitude, latitude] = coordinates as number[];
      const radius = geoJson.radius;

      return {
        key: `geofence:${uuid}`,
        data: {
          id: uuid,
          vehicleId: geoJson.vehicleId,
          name: geoJson.name,
          location: `CIRCLE (${longitude} ${latitude}, ${radius})`,
        },
      };
    } else {
      throw new Error('Unsupported geofence type');
    }
  }

  async createIndex() {
    const schema: RediSearchSchema = {
      '$.location': {
        type: SchemaFieldTypes.GEOSHAPE,
        AS: 'location',
      },
      '$.id': {
        type: SchemaFieldTypes.TEXT,
        AS: 'id',
      },
      '$.name': {
        type: SchemaFieldTypes.TEXT,
        AS: 'name',
      },
      '$.vehicleId': {
        type: SchemaFieldTypes.TEXT,
        AS: 'vehicleId',
      },
    };

    await this.redis.ft.info('idx:geofence').catch(async () => {
      await this.redis.ft.create('idx:geofence', schema, { ON: 'JSON', PREFIX: 'geofence' });
    });
  }

  async setVehicleGeofenceState(setVehicleGeofenceStateDto: SetVehicleGeofenceStateDto): Promise<void> {
    const key = `vehicle:${setVehicleGeofenceStateDto.vehicleId}:currentgeofence:${setVehicleGeofenceStateDto.geofenceId}`;

    const value = {
      name: setVehicleGeofenceStateDto.name,
      state: setVehicleGeofenceStateDto.state,
      timestamp: new Date().toISOString(),
    };

    await this.redis.hSet(key, value as any);
  }

}






