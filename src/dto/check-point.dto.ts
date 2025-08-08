import { ApiProperty } from '@nestjs/swagger';
import { IsLatitude, IsLongitude, IsNotEmpty, IsNumber } from 'class-validator';

export class CheckPointDto {
  @ApiProperty({ description: 'Vehical id' })
  @IsNotEmpty()
  vehicleId: string;

  @ApiProperty({ description: 'Longitude' })
  @IsNotEmpty()
  @IsNumber()
  @IsLongitude()
  longitude: number;

  @ApiProperty({ description: 'Latitude' })
  @IsNotEmpty()
  @IsNumber()
  @IsLatitude()
  latitude: number;
}
