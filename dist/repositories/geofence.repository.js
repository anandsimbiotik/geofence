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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeofenceRepository = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const geofence_schema_1 = require("../schemas/geofence.schema");
const circle_1 = require("@turf/circle");
let GeofenceRepository = class GeofenceRepository {
    constructor(geofenceModel) {
        this.geofenceModel = geofenceModel;
    }
    async create(createGeofenceDto) {
        const newGeofence = new this.geofenceModel({
            name: createGeofenceDto.name,
            vehicleId: createGeofenceDto.vehicleId,
            location: {
                type: 'Polygon',
                coordinates: [],
            },
            radius: createGeofenceDto.type === 'Circle' ? createGeofenceDto.radius : undefined,
        });
        if (createGeofenceDto.type === 'Polygon') {
            if (!Array.isArray(createGeofenceDto.geofencePolygon) || createGeofenceDto.geofencePolygon.length === 0) {
                throw new Error('Invalid coordinates. Coordinates should be an array of arrays.');
            }
            const firstRing = createGeofenceDto.geofencePolygon[0];
            if (firstRing[0][0] !== firstRing[firstRing.length - 1][0] ||
                firstRing[0][1] !== firstRing[firstRing.length - 1][1]) {
                firstRing.push(firstRing[0]);
            }
            newGeofence.location.coordinates = createGeofenceDto.geofencePolygon;
        }
        else if (createGeofenceDto.type === 'Circle') {
            const circleCoordinates = this.circleToPolygon(createGeofenceDto.centerpoint, createGeofenceDto.radius);
            newGeofence.location.coordinates = [circleCoordinates];
            newGeofence.location.type = 'Polygon';
        }
        else {
            throw new Error('Invalid geofence type');
        }
        const savedGeofence = await newGeofence.save();
        return savedGeofence;
    }
    async findAll() {
        return await this.geofenceModel.find().lean().exec();
    }
    async findById(id) {
        return await this.geofenceModel.findById(id).lean().exec();
    }
    async update(id, updateGeofenceDto) {
        const geofenceToUpdate = await this.geofenceModel.findById(id).exec();
        if (!geofenceToUpdate) {
            throw new Error('Invalid id');
        }
        if (updateGeofenceDto.name) {
            geofenceToUpdate.name = updateGeofenceDto.name;
        }
        if (updateGeofenceDto.type && updateGeofenceDto.type === 'Polygon') {
            if (updateGeofenceDto.geofencePolygon) {
                geofenceToUpdate.location.coordinates = updateGeofenceDto.geofencePolygon;
                geofenceToUpdate.location.type = 'Polygon';
                geofenceToUpdate.radius = undefined;
                geofenceToUpdate.vehicleId = updateGeofenceDto.vehicleId ?? geofenceToUpdate.vehicleId;
            }
        }
        else if (updateGeofenceDto.type && updateGeofenceDto.type === 'Circle') {
            if (updateGeofenceDto.centerpoint && updateGeofenceDto.radius !== undefined) {
                const [longitude, latitude] = updateGeofenceDto.centerpoint;
                const polygonCoordinates = this.circleToPolygon([longitude, latitude], updateGeofenceDto.radius);
                geofenceToUpdate.location.type = 'Polygon';
                geofenceToUpdate.location.coordinates = [polygonCoordinates];
                geofenceToUpdate.radius = updateGeofenceDto.radius;
                geofenceToUpdate.vehicleId = updateGeofenceDto.vehicleId ?? geofenceToUpdate.vehicleId;
            }
        }
        const updatedGeofence = await geofenceToUpdate.save();
        return updatedGeofence;
    }
    async remove(id) {
        await this.geofenceModel.findByIdAndDelete(id).exec();
    }
    async checkPoint(point) {
        return await this.geofenceModel.find({
            location: {
                $geoIntersects: {
                    $geometry: {
                        type: 'Point',
                        coordinates: point,
                    },
                },
            },
        }).lean().exec();
    }
    circleToPolygon(centerpoint, radius) {
        const polygon = (0, circle_1.default)(centerpoint, radius, { steps: 64, units: 'kilometers' });
        return polygon.geometry.coordinates[0];
    }
};
exports.GeofenceRepository = GeofenceRepository;
exports.GeofenceRepository = GeofenceRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(geofence_schema_1.Geofence.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], GeofenceRepository);
//# sourceMappingURL=geofence.repository.js.map