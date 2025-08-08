import { HydratedDocument } from 'mongoose';
export type GeofenceDocument = HydratedDocument<Geofence>;
export declare class Geofence {
    name: string;
    vehicleId: string;
    location: {
        type: 'Point' | 'Polygon';
        coordinates: number[] | number[][][];
    };
    radius?: number;
}
export declare const GeofenceSchema: import("mongoose").Schema<Geofence, import("mongoose").Model<Geofence, any, any, any, import("mongoose").Document<unknown, any, Geofence> & Geofence & {
    _id: import("mongoose").Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Geofence, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<Geofence>> & import("mongoose").FlatRecord<Geofence> & {
    _id: import("mongoose").Types.ObjectId;
}>;
