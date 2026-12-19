import { Component, Input } from '@angular/core';
import { ProductDto } from '@api';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-overlay',
  imports: [CommonModule],
  templateUrl: './overlay.component.html',
})
export class OverlayComponent {
  @Input({ required: true }) product!: ProductDto;
  @Input({ required: false }) hidden!: boolean;
  /*
    id: string
  sku: string
  name: string
  alternativeHeadline: string
  description: string
  price: number
  discount: number
  availableCount: number
  isAvailable: boolean
  product_quality: string
  coverUrl?: string | null
  productType: ProductType
   */
}
