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
exports.CreateGeofenceDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class CreateGeofenceDto {
}
exports.CreateGeofenceDto = CreateGeofenceDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'The name of the geofence.',
        example: 'Warehouse Zone A',
    }),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateGeofenceDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'The vehicle ID associated with the geofence.',
        example: 'veh1234',
    }),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateGeofenceDto.prototype, "vehicleId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'The type of the geofence (Polygon or Circle).',
        example: 'Polygon',
    }),
    (0, class_validator_1.IsEnum)(['Circle', 'Polygon']),
    __metadata("design:type", String)
], CreateGeofenceDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'The geofence polygon coordinates (compulsory if type is Polygon). Each inner array represents a coordinate [longitude, latitude]. The first and last coordinates must be the same to close the polygon.',
        example: [
            [
                [70.7719452392734, 22.665616718129655],
                [70.69363829514157, 22.544769192251053],
                [70.80692024002343, 22.446521402345965],
                [71.01488547164377, 22.558769441147476],
                [70.7719452392734, 22.665616718129655],
            ],
        ],
        isArray: true,
    }),
    (0, class_validator_1.ValidateIf)((o) => o.type === 'Polygon'),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Array)
], CreateGeofenceDto.prototype, "geofencePolygon", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'The center point of the geofence (compulsory if type is Circle). Represented as [longitude, latitude].',
        example: [70.255, 22.255],
    }),
    (0, class_validator_1.ValidateIf)((o) => o.type === 'Circle'),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Array)
], CreateGeofenceDto.prototype, "centerpoint", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'The radius of the geofence in kilometers (compulsory if type is Circle).',
        example: 0.5,
    }),
    (0, class_validator_1.ValidateIf)((o) => o.type === 'Circle'),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Number)
], CreateGeofenceDto.prototype, "radius", void 0);
//# sourceMappingURL=create-geofence.dto.js.map