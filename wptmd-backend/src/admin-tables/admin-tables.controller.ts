import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AdminTablesService } from './admin-tables.service.js';

const createTableSchema = z.object({
  number: z
    .number({ message: 'Nomor meja harus berupa angka.' })
    .int('Nomor meja harus berupa bilangan bulat.')
    .min(1, 'Nomor meja minimal 1.')
    .max(999, 'Nomor meja maksimal 999.'),
});

const updateTableSchema = z
  .object({
    number: z
      .number({ message: 'Nomor meja harus berupa angka.' })
      .int('Nomor meja harus berupa bilangan bulat.')
      .min(1, 'Nomor meja minimal 1.')
      .max(999, 'Nomor meja maksimal 999.')
      .optional(),
    isActive: z.boolean({ message: 'Status aktif harus boolean.' }).optional(),
    regenerateToken: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.number !== undefined ||
      data.isActive !== undefined ||
      data.regenerateToken === true,
    { message: 'Tidak ada perubahan yang dikirim.' },
  );

type CreateTableDto = z.infer<typeof createTableSchema>;
type UpdateTableDto = z.infer<typeof updateTableSchema>;

@Controller('admin/tables')
@UseGuards(AdminAuthGuard)
export class AdminTablesController {
  constructor(private readonly tablesService: AdminTablesService) {}

  @Get()
  async findAll() {
    const tables = await this.tablesService.findAll();
    return { tables };
  }

  @Post()
  async create(@Body(new ZodValidationPipe(createTableSchema)) body: CreateTableDto) {
    const table = await this.tablesService.create(body.number);
    return { table };
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateTableSchema)) body: UpdateTableDto,
  ) {
    const table = await this.tablesService.update(id, body);
    return { table };
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.tablesService.remove(id);
    return { ok: true };
  }
}
