"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeofenceService = void 0;
const common_1 = require("@nestjs/common");
const redis_1 = require("redis");
const geofence_repository_1 = require("../repositories/geofence.repository");
let GeofenceService = class GeofenceService {
    constructor(geofenceRepository) {
        this.geofenceRepository = geofenceRepository;
    }
    async onModuleInit() {
        this.redis = (0, redis_1.createClient)({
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
        try {
            await this.redis.quit();
        }
        catch { }
    }
    async checkPoint(vehicleId, point) {
        const location = `POINT(${point[0]} ${point[1]})`;
        const result = await this.redis.ft.search('idx:geofence', `@location:[CONTAINS $pt] @vehicleId:${vehicleId}`, { PARAMS: { pt: location }, DIALECT: 3 });
        const redisKey = `vehicle:${vehicleId}:currentgeofences`;
        const existingGeofences = await this.redis.hGetAll(redisKey);
        const resultGeofences = result.documents.map((doc) => ({
            id: doc.id,
            name: doc.value?.name || 'undefined',
            geofenceData: doc.id,
            timestamp: new Date().toISOString(),
        }));
        for (const [key] of Object.entries(existingGeofences)) {
            if (!resultGeofences.some(geofence => geofence.id === key)) {
                await this.redis.hDel(redisKey, key);
            }
        }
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
    async create(createGeofenceDto) {
        const geofence = await this.geofenceRepository.create(createGeofenceDto);
        const redisData = this.convertGeoJsonToRedisFormat(geofence);
        await this.redis.json.set(redisData.key, '$', redisData.data);
        return geofence;
    }
    async findAll() {
        const geofences = await this.geofenceRepository.findAll();
        return geofences;
    }
    async findById(id) {
        const geofence = await this.geofenceRepository.findById(id);
        if (!geofence) {
            throw new common_1.NotFoundException(`Geofence with ID ${id} not found`);
        }
        return geofence;
    }
    async update(id, updateGeofenceDto) {
        const updatedGeofence = await this.geofenceRepository.update(id, updateGeofenceDto);
        const redisData = this.convertGeoJsonToRedisFormat(updatedGeofence);
        await this.redis.json.set(redisData.key, '$', redisData.data);
        if (!updatedGeofence) {
            throw new common_1.NotFoundException(`Geofence with ID ${id} not found`);
        }
        return updatedGeofence;
    }
    async remove(id) {
        await this.geofenceRepository.remove(id);
        const redisKey = `geofence:${id}`;
        await this.redis.json.del(redisKey);
    }
    convertGeoJsonToRedisFormat(geoJson) {
        const { type, coordinates } = geoJson.location;
        const uuid = geoJson.id;
        if (type === 'Polygon') {
            const polygonString = coordinates[0]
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
        }
        else if (type === 'Point') {
            const [longitude, latitude] = coordinates;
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
        }
        else {
            throw new Error('Unsupported geofence type');
        }
    }
    async createIndex() {
        const schema = {
            '$.location': {
                type: redis_1.SchemaFieldTypes.GEOSHAPE,
                AS: 'location',
            },
            '$.id': {
                type: redis_1.SchemaFieldTypes.TEXT,
                AS: 'id',
            },
            '$.name': {
                type: redis_1.SchemaFieldTypes.TEXT,
                AS: 'name',
            },
            '$.vehicleId': {
                type: redis_1.SchemaFieldTypes.TEXT,
                AS: 'vehicleId',
            },
        };
        await this.redis.ft.info('idx:geofence').catch(async () => {
            await this.redis.ft.create('idx:geofence', schema, { ON: 'JSON', PREFIX: 'geofence' });
        });
    }
    async setVehicleGeofenceState(setVehicleGeofenceStateDto) {
        const key = `vehicle:${setVehicleGeofenceStateDto.vehicleId}:currentgeofence:${setVehicleGeofenceStateDto.geofenceId}`;
        const value = {
            name: setVehicleGeofenceStateDto.name,
            state: setVehicleGeofenceStateDto.state,
            timestamp: new Date().toISOString(),
        };
        await this.redis.hSet(key, value);
    }
};
exports.GeofenceService = GeofenceService;
exports.GeofenceService = GeofenceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [geofence_repository_1.GeofenceRepository])
], GeofenceService);
//# sourceMappingURL=geofence.service.js.map