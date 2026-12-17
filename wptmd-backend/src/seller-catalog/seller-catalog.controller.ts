import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_IMAGE_BYTES } from '../common/upload.utils.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { SellerAuthGuard } from '../seller-auth/seller-auth.guard.js';
import {
  createCategorySchema,
  createMenuSchema,
  createToppingSchema,
  updateCategorySchema,
  updateMenuSchema,
  updateToppingSchema,
  type CreateCategoryDto,
  type CreateMenuDto,
  type CreateToppingDto,
  type UpdateCategoryDto,
  type UpdateMenuDto,
  type UpdateToppingDto,
} from './seller-catalog.dto.js';
import {
  SellerCatalogService,
  type UploadedMenuPhoto,
} from './seller-catalog.service.js';

@Controller()
@UseGuards(SellerAuthGuard)
export class SellerCatalogController {
  constructor(private readonly catalogService: SellerCatalogService) {}

  @Get('categories')
  async findCategories() {
    const categories = await this.catalogService.findCategories();
    return { categories };
  }

  @Post('categories')
  async createCategory(
    @Body(new ZodValidationPipe(createCategorySchema)) body: CreateCategoryDto,
  ) {
    const category = await this.catalogService.createCategory(body);
    return { category };
  }

  @Patch('categories/:id')
  async updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateCategorySchema)) body: UpdateCategoryDto,
  ) {
    const category = await this.catalogService.updateCategory(id, body);
    return { category };
  }

  @Get('toppings')
  async findToppings() {
    const toppings = await this.catalogService.findToppings();
    return { toppings };
  }

  @Post('toppings')
  async createTopping(
    @Body(new ZodValidationPipe(createToppingSchema)) body: CreateToppingDto,
  ) {
    const topping = await this.catalogService.createTopping(body);
    return { topping };
  }

  @Patch('toppings/:id')
  async updateTopping(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateToppingSchema)) body: UpdateToppingDto,
  ) {
    const topping = await this.catalogService.updateTopping(id, body);
    return { topping };
  }

  @Get('menus')
  async findMenus() {
    const menus = await this.catalogService.findMenus();
    return { menus };
  }

  @Post('menus')
  @UseInterceptors(
    FileInterceptor('photo', {
      limits: { fileSize: MAX_IMAGE_BYTES },
    }),
  )
  async createMenu(
    @Body(new ZodValidationPipe(createMenuSchema)) body: CreateMenuDto,
    @UploadedFile() photo?: UploadedMenuPhoto,
  ) {
    const menu = await this.catalogService.createMenu(body, photo);
    return { menu };
  }

  @Patch('menus/:id')
  @UseInterceptors(
    FileInterceptor('photo', {
      limits: { fileSize: MAX_IMAGE_BYTES },
    }),
  )
  async updateMenu(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateMenuSchema)) body: UpdateMenuDto,
    @UploadedFile() photo?: UploadedMenuPhoto,
  ) {
    const menu = await this.catalogService.updateMenu(id, body, photo);
    return { menu };
  }
}
