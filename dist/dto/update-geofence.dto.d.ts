export declare class UpdateGeofenceDto {
    name?: string;
    vehicleId?: string;
    type?: 'Circle' | 'Polygon';
    geofencePolygon?: number[][][];
    centerpoint?: [number, number];
    radius?: number;
}
