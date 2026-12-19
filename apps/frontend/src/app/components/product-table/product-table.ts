import { Component, computed, inject, output } from '@angular/core';
import { ProductDto } from '@api';
import { RouterLink } from '@angular/router';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { AppStore } from '@store';
import { TranslocoDirective } from '@jsverse/transloco';
import {
  LucideTrash,
  LucidePencil,
  LucideImagePlus,
  LucideChevronsRight,
} from '@lucide/angular';
import { SinglePricePipe } from '@core';
import { PaginationAccumulatorService } from '@service';
import { ScrollingModule } from '@angular/cdk/scrolling';

@Component({
  selector: 'app-product-table-old',
  imports: [
    CommonModule,
    ScrollingModule,
    RouterLink,
    CurrencyPipe,
    DatePipe,
    TranslocoDirective,
    LucideTrash,
    LucidePencil,
    LucideImagePlus,
    LucideChevronsRight,
    SinglePricePipe,
  ],
  templateUrl: './product-table.html',
  styleUrl: './product-table.css',
})
export class ProductTable {
  appStore = inject(AppStore);
  edit = output<ProductDto>();
  remove = output<ProductDto>();
  editCover = output<ProductDto>();

  private accumulator = inject(PaginationAccumulatorService);

  // 🚀 Single line declaration for accumulated products!
  accumulatedProducts$ = this.accumulator.accumulate(
    this.appStore.productsResource,
    computed(() => ({
      page: this.appStore.filters().page,
      append: this.appStore.appendMode(),
    })),
    (res) => res?.data ?? [],
  );

  trackByProductId(index: number, product: ProductDto): string | number {
    return product.id; // Assuming each product has a unique identifier
  }

  dynamicColumns = computed(() => {
    if (this.appStore.isBook()) {
      return {
        columnOne: 'book_table.publisher',
        columnTwo: 'book_table.isbn',
      };
    } else {
      return {
        columnOne: 'book_table.brand',
        columnTwo: 'book_table.category',
      };
    }
  });

  handleEdit(book: ProductDto) {
    this.edit.emit(book);
  }

  handleEditCover(book: ProductDto) {
    this.editCover.emit(book);
  }

  handleDelete(book: ProductDto) {
    this.remove.emit(book);
  }
}
