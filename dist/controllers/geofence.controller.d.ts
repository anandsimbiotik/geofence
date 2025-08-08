import { CreateGeofenceDto } from '../dto/create-geofence.dto';
import { UpdateGeofenceDto } from '../dto/update-geofence.dto';
import { Geofence } from '../schemas/geofence.schema';
import { GeofenceService } from '../services/geofence.service';
import { CheckPointDto } from 'src/dto/check-point.dto';
import { SetVehicleGeofenceStateDto } from 'src/dto/state.dto';
export declare class GeofenceController {
    private readonly geofenceService;
    constructor(geofenceService: GeofenceService);
    checkPoint(checkPointDto: CheckPointDto): Promise<Geofence[]>;
    create(createGeofenceDto: CreateGeofenceDto): Promise<Geofence>;
    findAll(): Promise<Geofence[]>;
    findById(id: string): Promise<Geofence>;
    update(id: string, updateGeofenceDto: UpdateGeofenceDto): Promise<Geofence>;
    remove(id: string): Promise<void>;
    setState(setVehicleGeofenceStateDto: SetVehicleGeofenceStateDto): Promise<void>;
}
