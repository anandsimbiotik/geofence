export declare class CreateGeofenceDto {
    name: string;
    vehicleId: string;
    type: 'Circle' | 'Polygon';
    geofencePolygon?: number[][][];
    centerpoint?: [number, number];
    radius?: number;
}
