import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { CreateGeofenceDto } from '../dto/create-geofence.dto';
import { UpdateGeofenceDto } from '../dto/update-geofence.dto';
import { GeofenceRepository } from '../repositories/geofence.repository';
import { Geofence } from '../schemas/geofence.schema';
import { SetVehicleGeofenceStateDto } from 'src/dto/state.dto';
export declare class GeofenceService implements OnModuleInit, OnModuleDestroy {
    private readonly geofenceRepository;
    constructor(geofenceRepository: GeofenceRepository);
    private redis;
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    checkPoint(vehicleId: string, point: [number, number]): Promise<any>;
    create(createGeofenceDto: CreateGeofenceDto): Promise<Geofence>;
    findAll(): Promise<Geofence[]>;
    findById(id: string): Promise<Geofence>;
    update(id: string, updateGeofenceDto: UpdateGeofenceDto): Promise<Geofence>;
    remove(id: string): Promise<void>;
    convertGeoJsonToRedisFormat(geoJson: any): any;
    createIndex(): Promise<void>;
    setVehicleGeofenceState(setVehicleGeofenceStateDto: SetVehicleGeofenceStateDto): Promise<void>;
}
