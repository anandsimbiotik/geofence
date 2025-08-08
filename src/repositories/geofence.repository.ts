import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Geofence, GeofenceDocument } from '../schemas/geofence.schema';
import { UpdateGeofenceDto } from '../dto/update-geofence.dto';
import { CreateGeofenceDto } from '../dto/create-geofence.dto';
import circle from '@turf/circle';


@Injectable()
export class GeofenceRepository {
  constructor(
    @InjectModel(Geofence.name) private readonly geofenceModel: Model<GeofenceDocument>,
  ) { }

  // Create a new geofence
  // async create(createGeofenceDto: CreateGeofenceDto): Promise<Geofence> {
  //   console.log("createGeofenceDto", createGeofenceDto)
  //   const newGeofence = new this.geofenceModel({
  //     name: createGeofenceDto.name,
  //     location: {
  //       type: "Polygon"
  //     },
  //     vehicleId: createGeofenceDto.vehicleId
  //   });

  //   if (createGeofenceDto.type === 'Polygon') {
  //     if (!Array.isArray(createGeofenceDto.geofencePolygon) || createGeofenceDto.geofencePolygon.length === 0) {
  //       throw new Error('Invalid coordinates. Coordinates should be an array of arrays.');
  //     }

  //     const firstRing = createGeofenceDto.geofencePolygon[0];

  //     if (firstRing[0][0] !== firstRing[firstRing.length - 1][0] ||
  //       firstRing[0][1] !== firstRing[firstRing.length - 1][1]) {
  //       firstRing.push(firstRing[0]);
  //     }

  //     newGeofence.location.coordinates = createGeofenceDto.geofencePolygon

  //   } else if (createGeofenceDto.type === 'Circle') {
  //     const circleCoordinates = await this.circleToPolygon(createGeofenceDto.centerpoint, createGeofenceDto.radius)
  //     newGeofence.location.coordinates = [circleCoordinates]

  //   } else {
  //     throw new Error('Invalid geofence type'); // Handle unexpected geofence types
  //   }

  //   console.log('Saved Geofence:', newGeofence);
  //   // Save the new geofence to the database
  //   return await newGeofence.save();
  // }




  async create(createGeofenceDto: CreateGeofenceDto): Promise<Geofence> {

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
    } else if (createGeofenceDto.type === 'Circle') {
      const circleCoordinates = this.circleToPolygon(createGeofenceDto.centerpoint, createGeofenceDto.radius);
      newGeofence.location.coordinates = [circleCoordinates];
      newGeofence.location.type = 'Polygon';
    } else {
      throw new Error('Invalid geofence type');
    }

    const savedGeofence = await newGeofence.save();
    return savedGeofence;
  }






  // Find all geofences
  async findAll(): Promise<Geofence[]> {
    return await this.geofenceModel.find().lean().exec();
  }

  // Find a geofence by id
  async findById(id: string): Promise<Geofence> {
    return await this.geofenceModel.findById(id).lean().exec();
  }

  // Update a geofence by id
  // async update(id: string, updateGeofenceDto: UpdateGeofenceDto): Promise<Geofence> {
  //   const geofenceToUpdate = await this.geofenceModel.findById(id).exec();
  //   if (!geofenceToUpdate) {
  //     throw new Error('Invalid id');
  //   }

  //   if (updateGeofenceDto.name) {
  //     geofenceToUpdate.name = updateGeofenceDto.name
  //   }

  //   if (updateGeofenceDto.type && updateGeofenceDto.type === 'Polygon') {
  //     if (updateGeofenceDto.geofencePolygon) {
  //       geofenceToUpdate.location.coordinates = updateGeofenceDto.geofencePolygon
  //       geofenceToUpdate.vehicleId = updateGeofenceDto.vehicleId
  //     }
  //   }
  //   else if (updateGeofenceDto.type && updateGeofenceDto.type === 'Circle') {
  //     if (updateGeofenceDto.centerpoint && updateGeofenceDto.radius) {
  //       const circleCoordinates = await this.circleToPolygon(updateGeofenceDto.centerpoint, updateGeofenceDto.radius)
  //       geofenceToUpdate.location.coordinates = [circleCoordinates]
  //       geofenceToUpdate.vehicleId = updateGeofenceDto.vehicleId

  //     }
  //   }

  //   const updatedGeofence = await geofenceToUpdate.save();

  //   return updatedGeofence;
  // }



  async update(id: string, updateGeofenceDto: UpdateGeofenceDto): Promise<Geofence> {
    const geofenceToUpdate = await this.geofenceModel.findById(id).exec();
    if (!geofenceToUpdate) {
      throw new Error('Invalid id');
    }

    // Update name if provided
    if (updateGeofenceDto.name) {
      geofenceToUpdate.name = updateGeofenceDto.name;
    }

    // Handle Polygon type update
    if (updateGeofenceDto.type && updateGeofenceDto.type === 'Polygon') {
      if (updateGeofenceDto.geofencePolygon) {
        geofenceToUpdate.location.coordinates = updateGeofenceDto.geofencePolygon;
        geofenceToUpdate.location.type = 'Polygon';
        geofenceToUpdate.radius = undefined;
        geofenceToUpdate.vehicleId = updateGeofenceDto.vehicleId ?? geofenceToUpdate.vehicleId;
      }
    } else if (updateGeofenceDto.type && updateGeofenceDto.type === 'Circle') {
      // Handle Circle type update
      if (updateGeofenceDto.centerpoint && updateGeofenceDto.radius !== undefined) {
        const [longitude, latitude] = updateGeofenceDto.centerpoint;
        const polygonCoordinates = this.circleToPolygon([longitude, latitude], updateGeofenceDto.radius);
        geofenceToUpdate.location.type = 'Polygon';
        geofenceToUpdate.location.coordinates = [polygonCoordinates];
        geofenceToUpdate.radius = updateGeofenceDto.radius;
        geofenceToUpdate.vehicleId = updateGeofenceDto.vehicleId ?? geofenceToUpdate.vehicleId;
      }
    }

    // Save the updated geofence
    const updatedGeofence = await geofenceToUpdate.save();
    return updatedGeofence;
  }






  // Delete a geofence by id
  async remove(id: string): Promise<void> {
    await this.geofenceModel.findByIdAndDelete(id).exec();
  }

  async checkPoint(point: [number, number]): Promise<Geofence[]> {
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





  circleToPolygon(centerpoint: [number, number], radius: number) {
    const polygon = circle(centerpoint, radius, { steps: 64, units: 'kilometers' });
    // Return the outer ring (first) of the polygon
    return polygon.geometry.coordinates[0] as [number, number][];
  }
}
