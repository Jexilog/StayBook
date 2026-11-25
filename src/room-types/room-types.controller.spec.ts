import { Test, TestingModule } from '@nestjs/testing';
import { RoomTypesController } from './room-types.controller.js';
import { RoomTypesService } from './room-types.service.js';

describe('RoomTypesController', () => {
  let controller: RoomTypesController;
  const findAll = vi.fn();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoomTypesController],
      providers: [{ provide: RoomTypesService, useValue: { findAll } }],
    }).compile();

    controller = module.get<RoomTypesController>(RoomTypesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('wraps results in { success, data }', async () => {
    findAll.mockResolvedValue([{ RoomTypeID: 1 }]);
    expect(await controller.findAll()).toEqual({
      success: true,
      data: [{ RoomTypeID: 1 }],
    });
  });
});
