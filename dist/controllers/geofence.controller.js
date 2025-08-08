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
exports.GeofenceController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const create_geofence_dto_1 = require("../dto/create-geofence.dto");
const update_geofence_dto_1 = require("../dto/update-geofence.dto");
const geofence_service_1 = require("../services/geofence.service");
const check_point_dto_1 = require("../dto/check-point.dto");
const state_dto_1 = require("../dto/state.dto");
let GeofenceController = class GeofenceController {
    constructor(geofenceService) {
        this.geofenceService = geofenceService;
    }
    async checkPoint(checkPointDto) {
        return this.geofenceService.checkPoint(checkPointDto.vehicleId, [checkPointDto.longitude, checkPointDto.latitude]);
    }
    async create(createGeofenceDto) {
        return this.geofenceService.create(createGeofenceDto);
    }
    async findAll() {
        return this.geofenceService.findAll();
    }
    async findById(id) {
        return this.geofenceService.findById(id);
    }
    async update(id, updateGeofenceDto) {
        return this.geofenceService.update(id, updateGeofenceDto);
    }
    async remove(id) {
        return this.geofenceService.remove(id);
    }
    async setState(setVehicleGeofenceStateDto) {
        return this.geofenceService.setVehicleGeofenceState(setVehicleGeofenceStateDto);
    }
};
exports.GeofenceController = GeofenceController;
__decorate([
    (0, common_1.Post)('check'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [check_point_dto_1.CheckPointDto]),
    __metadata("design:returntype", Promise)
], GeofenceController.prototype, "checkPoint", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_geofence_dto_1.CreateGeofenceDto]),
    __metadata("design:returntype", Promise)
], GeofenceController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], GeofenceController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], GeofenceController.prototype, "findById", null);
__decorate([
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_geofence_dto_1.UpdateGeofenceDto]),
    __metadata("design:returntype", Promise)
], GeofenceController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], GeofenceController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)('state'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [state_dto_1.SetVehicleGeofenceStateDto]),
    __metadata("design:returntype", Promise)
], GeofenceController.prototype, "setState", null);
exports.GeofenceController = GeofenceController = __decorate([
    (0, swagger_1.ApiTags)('geofences'),
    (0, common_1.Controller)('geofences'),
    __metadata("design:paramtypes", [geofence_service_1.GeofenceService])
], GeofenceController);
//# sourceMappingURL=geofence.controller.js.map