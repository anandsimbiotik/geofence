import { Model } from 'mongoose';
import { Geofence, GeofenceDocument } from '../schemas/geofence.schema';
import { UpdateGeofenceDto } from '../dto/update-geofence.dto';
import { CreateGeofenceDto } from '../dto/create-geofence.dto';
export declare class GeofenceRepository {
    private readonly geofenceModel;
    constructor(geofenceModel: Model<GeofenceDocument>);
    create(createGeofenceDto: CreateGeofenceDto): Promise<Geofence>;
    findAll(): Promise<Geofence[]>;
    findById(id: string): Promise<Geofence>;
    update(id: string, updateGeofenceDto: UpdateGeofenceDto): Promise<Geofence>;
    remove(id: string): Promise<void>;
    checkPoint(point: [number, number]): Promise<Geofence[]>;
    circleToPolygon(centerpoint: [number, number], radius: number): [number, number][];
}
