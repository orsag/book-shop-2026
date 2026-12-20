import { ComponentFixture, TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { MockComponent } from 'ng-mocks';
import { ProductDto } from '@api';
import { AppStore } from '@store';
import { PaginationAccumulatorService } from '@service';
import { getTranslocoModule } from '@core';
import { MOCK_PRODUCTS } from '@store/libs';
import { ProductTableTns } from './product-table-tns';
import { AdminPagination } from '../admin-pagination/admin-pagination';
import { AdminFilter } from '../admin-filter/admin-filter';

describe('ProductTableTns', () => {
  let component: ProductTableTns;
  let fixture: ComponentFixture<ProductTableTns>;
  let mockAppStore: any;
  let mockPaginationAccumulatorService: any;

  beforeEach(async () => {
    mockPaginationAccumulatorService = {
      accumulate: vi.fn().mockReturnValue(of(MOCK_PRODUCTS)),
    };

    mockAppStore = {
      products: signal<ProductDto[]>([]),
      productsResource: {},
      filters: signal({ page: 1 }),
      appendMode: signal(false),
      isBook: computed(() => true),
      isGame: computed(() => false),
      isGastro: computed(() => false),
    };

    // Child components are out of scope for a creation test
    TestBed.overrideComponent(ProductTableTns, {
      remove: { imports: [AdminPagination, AdminFilter] },
      add: {
        imports: [MockComponent(AdminPagination), MockComponent(AdminFilter)],
      },
    });

    await TestBed.configureTestingModule({
      imports: [ProductTableTns, getTranslocoModule()],
      providers: [
        provideRouter([]),
        { provide: AppStore, useValue: mockAppStore },
        {
          provide: PaginationAccumulatorService,
          useValue: mockPaginationAccumulatorService,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductTableTns);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
