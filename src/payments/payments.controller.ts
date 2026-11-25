import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { QueryPaymentsDto } from './dto/query-payments.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Role } from '../auth/roles.js';
import type { AuthUser } from '../auth/roles.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  // GET /api/v1/payments?reservationId=15
  @Get()
  async findAll(
    @Query() query: QueryPaymentsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.paymentsService.findAll(user, query.reservationId),
    };
  }

  // GET /api/v1/payments/:paymentId
  @Get(':paymentId')
  async findOne(
    @Param('paymentId', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.paymentsService.findOne(id, user),
    };
  }

  // POST /api/v1/payments (staff)
  @Roles(Role.Staff)
  @Post()
  async create(@Body() dto: CreatePaymentDto) {
    return { success: true, data: await this.paymentsService.create(dto) };
  }
}
