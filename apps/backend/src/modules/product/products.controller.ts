import { ApiCreatedResponse, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  DefaultValuePipe,
  UseGuards,
  ParseBoolPipe,
  UseInterceptors,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductDto } from './dto/product.dto';
import {
  CreateProductDtoProductType,
  DEFAULT_TYPE,
  DEFAULT_PAGE,
  DEFAULT_MAX_LIMIT,
} from '@book-store-2026/libs';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../../guards/admin.guard';
import { SanitizeInterceptor } from '../../interceptors/sanitize.interceptor';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiCreatedResponse({ type: ProductDto })
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Get('')
  // Swagger treats every @Query() as required; mark the optional ones explicitly
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    enum: ['price_asc', 'price_desc'],
  })
  findAll(
    @Query('type', new DefaultValuePipe(DEFAULT_TYPE))
    type: CreateProductDtoProductType,
    @Query('page', new DefaultValuePipe(DEFAULT_PAGE), ParseIntPipe)
    page: number,
    @Query('limit', new DefaultValuePipe(DEFAULT_MAX_LIMIT), ParseIntPipe)
    limit: number,
    @Query('isDiscounted', new DefaultValuePipe(false), ParseBoolPipe)
    isDiscounted: boolean,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('sortBy') sortBy?: 'price_asc' | 'price_desc',
  ) {
    return this.productsService.findAll({
      type,
      page,
      limit,
      search,
      category,
      sortBy,
      isDiscounted,
    });
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductDto })
  findOne(
    @Param('id') id: string,
    @Query('type') type: CreateProductDtoProductType,
  ) {
    return this.productsService.findOne(id, type);
  }

  @Post('list')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: [ProductDto] })
  async getProductsByIds(@Body('ids') ids: string[]) {
    // If no IDs are provided, return an empty array immediately
    if (!ids || ids.length === 0) {
      return [];
    }

    return this.productsService.getProductsByIds(ids);
  }

  @Patch(':id')
  @UseInterceptors(SanitizeInterceptor)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOkResponse({ type: ProductDto })
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
